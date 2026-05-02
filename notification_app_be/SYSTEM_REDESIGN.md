# Campus Notification System — System Redesign

## Problem: Loop-Based Notification Delivery

The naive approach uses a synchronous loop to send notifications:

```javascript
// ❌ BAD: Synchronous loop
async function sendToAllStudents(message) {
  const students = await db.query('SELECT id FROM students');
  for (const student of students) {
    await sendNotification(student.id, message); // blocks on each
  }
  // 10,000 students × 100ms each = 16+ minutes!
}
```

**Problems:**
- Blocks the API thread for minutes
- Single failure stops all remaining deliveries
- No retry mechanism
- No backpressure control
- Memory grows linearly with student count

---

## Solution: Queue-Based Architecture

```
┌──────────┐     ┌───────────────┐     ┌───────────────┐     ┌──────────┐
│ API      │────>│  Redis Queue  │────>│ Async Workers │────>│ Database │
│ Server   │     │  (BullMQ)     │     │ (3 workers)   │     │          │
└──────────┘     └───────────────┘     └───────┬───────┘     └──────────┘
                                               │
                                        ┌──────┴──────┐
                                        │  Dead Letter │
                                        │    Queue     │
                                        └─────────────┘
```

### How It Works

1. **API receives request** → Enqueues a job → Returns 202 Accepted immediately
2. **Workers pick up jobs** from the queue independently
3. **Each job processes one notification** (send, persist, cache)
4. **Failed jobs** retry with exponential backoff
5. **Permanently failed jobs** go to the Dead Letter Queue for manual review

---

## Implementation Components

### 1. Job Producer (API Side)

```javascript
async function sendNotification(studentId, type, message) {
  // Enqueue — returns immediately (< 5ms)
  await notificationQueue.add('send-notification', {
    studentId,
    type,
    message,
    createdAt: new Date().toISOString(),
  }, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: true,
    removeOnFail: false, // keep for DLQ inspection
  });

  return { status: 'queued' };
}
```

### 2. Job Consumer (Worker Side)

```javascript
const worker = new Worker('notification-queue', async (job) => {
  const { studentId, type, message } = job.data;

  // 1. Persist to database
  await db.insert('notifications', { studentId, type, message });

  // 2. Push via SSE to connected client
  await sseManager.push(studentId, { type, message });

  // 3. Invalidate cache
  await cache.delete(`notifications:${studentId}:*`);

  return { delivered: true };
}, {
  concurrency: 5,  // process 5 jobs simultaneously
  limiter: { max: 100, duration: 1000 }, // rate limit: 100/sec
});
```

### 3. Failure Handling & Retries

```
Attempt 1: Failed → Wait 1s
Attempt 2: Failed → Wait 2s
Attempt 3: Failed → Wait 4s (exponential backoff)
All failed → Move to Dead Letter Queue
```

```javascript
worker.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed: ${err.message}`);
  if (job.attemptsMade >= job.opts.attempts) {
    // Move to DLQ for manual inspection
    deadLetterQueue.add('failed-notification', {
      originalJob: job.data,
      error: err.message,
      failedAt: new Date().toISOString(),
    });
  }
});
```

### 4. Dead Letter Queue (DLQ) Monitoring

```javascript
// Admin endpoint to inspect failed jobs
app.get('/admin/dlq', async (req, res) => {
  const failedJobs = await deadLetterQueue.getJobs(['waiting', 'active']);
  res.json({ failedJobs: failedJobs.map(j => j.data) });
});

// Retry a failed job
app.post('/admin/dlq/:jobId/retry', async (req, res) => {
  await notificationQueue.add('send-notification', failedJob.data);
  res.json({ message: 'Job re-queued' });
});
```

---

## Performance Comparison

| Metric                    | Loop-Based      | Queue-Based         |
|---------------------------|-----------------|---------------------|
| API response time         | 16+ minutes     | < 50ms              |
| Throughput                | 10 notif/sec    | 500+ notif/sec      |
| Failure handling          | Stops all       | Retries individual   |
| Scalability               | Single thread   | N workers           |
| Backpressure              | None            | Rate limiting        |
| Observability             | Console logs    | Job dashboard        |

---

## Scaling the Queue

```
                    ┌──────────┐
                    │ Worker 1 │ (Server A)
┌───────────┐      ├──────────┤
│   Redis   │─────>│ Worker 2 │ (Server B)
│   Queue   │      ├──────────┤
└───────────┘      │ Worker 3 │ (Server C)
                    └──────────┘
```

- Workers can run on **separate servers**
- Add more workers to increase throughput
- Redis handles job distribution and locking automatically
