# Campus Notification System — System Design

**Student:** Aditi Onkar | **Roll No:** RA2311026010693

---

## Table of Contents

1. [REST API Design](#1-rest-api-design)
2. [Real-Time System](#2-real-time-system)
3. [Database Design](#3-database-design)
4. [Query Optimization](#4-query-optimization)
5. [Performance](#5-performance)
6. [System Redesign](#6-system-redesign)
7. [Coding Task](#7-coding-task)

---

## 1. REST API Design

**Base URL:** `http://localhost:3000/api/v1`

### 1.1 Get Notifications

```
GET /notifications
```

| Parameter | Type    | Required | Default | Description                              |
|-----------|---------|----------|---------|------------------------------------------|
| `page`    | integer | No       | 1       | Page number                              |
| `limit`   | integer | No       | 20      | Results per page (max 100)               |
| `type`    | string  | No       | all     | Filter: `Placement`, `Result`, `Event`   |
| `unread`  | boolean | No       | false   | If true, return only unread              |

**Response — 200 OK:**

```json
{
  "notifications": [
    {
      "id": "uuid",
      "type": "Placement",
      "message": "Amazon hiring",
      "isRead": false,
      "createdAt": "timestamp"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalCount": 95,
    "limit": 20,
    "hasNext": true,
    "hasPrev": false
  }
}
```

### 1.2 Mark as Read

```
POST /notifications/read
```

**Request:**
```json
{
  "notificationID": "uuid"
}
```

**Response — 200 OK:**
```json
{
  "message": "Marked as read",
  "notificationID": "uuid",
  "readAt": "timestamp"
}
```

### 1.3 Send Notification

```
POST /notifications
```

**Request:**
```json
{
  "studentID": 123,
  "type": "Placement",
  "message": "New job opening"
}
```

**Response — 201 Created:**
```json
{
  "id": "uuid",
  "studentID": 123,
  "type": "Placement",
  "message": "New job opening",
  "isRead": false,
  "createdAt": "timestamp"
}
```

### Error Response Format

```json
{
  "error": {
    "code": "NOTIFICATION_NOT_FOUND",
    "message": "The requested notification does not exist",
    "status": 404
  }
}
```

### Rate Limiting

| Endpoint                     | Rate Limit   |
|------------------------------|--------------|
| `GET /notifications`         | 100 req/min  |
| `POST /notifications`        | 30 req/min   |
| `POST /notifications/read`   | 60 req/min   |
| `GET /notifications/stream`  | 5 connections|

### Authentication

All endpoints require JWT Bearer token: `Authorization: Bearer <token>`

---

## 2. Real-Time System

### Approach: Server-Sent Events (SSE)

| Feature         | SSE                       | WebSocket                 |
|-----------------|---------------------------|---------------------------|
| Direction       | Server → Client (one-way) | Bidirectional             |
| Complexity      | Simple HTTP               | Custom protocol           |
| Auto-reconnect  | Built-in                  | Manual                    |
| Load balancers  | Standard HTTP             | Requires WS support       |
| Use case fit    | ✅ Push notifications     | Chat, gaming              |

**Decision:** SSE — notifications are one-way push from server to client.

**SSE Endpoint:**
```
GET /notifications/stream
Content-Type: text/event-stream
```

**Event Format:**
```
event: notification
data: {"id":"uuid","type":"Placement","message":"Amazon hiring"}

event: heartbeat
data: {"timestamp":"2026-05-02T06:00:00.000Z"}
```

**Client Usage:**
```javascript
const eventSource = new EventSource('/api/v1/notifications/stream');
eventSource.addEventListener('notification', (event) => {
  const notification = JSON.parse(event.data);
  console.log('New notification:', notification);
});
```

---

## 3. Database Design

### Database Choice: PostgreSQL

**Why PostgreSQL over MongoDB?**
- Strong FK constraints for relational data (students → notifications → reads)
- Full ACID compliance for transactional consistency
- LISTEN/NOTIFY for real-time push
- Rich indexing: B-tree, GIN, partial indexes, expression indexes

### Schema

```
┌──────────────┐       ┌──────────────────────┐       ┌──────────────────────┐
│   students   │       │    notifications      │       │  notification_reads  │
├──────────────┤       ├──────────────────────┤       ├──────────────────────┤
│ id (PK)      │──┐    │ id (PK, UUID)        │──┐    │ id (PK)              │
│ name         │  │    │ student_id (FK)      │  │    │ notification_id (FK) │
│ email        │  └───>│ type (ENUM)          │  └───>│ student_id (FK)      │
│ department   │       │ message (TEXT)       │       │ read_at (TIMESTAMP)  │
│ created_at   │       │ priority (INT)       │       │ created_at           │
└──────────────┘       │ is_read (BOOLEAN)    │       └──────────────────────┘
                       │ created_at           │
                       └──────────────────────┘
```

### SQL DDL

```sql
CREATE TYPE notification_type AS ENUM ('Placement', 'Result', 'Event');

CREATE TABLE students (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    department      VARCHAR(100),
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    type        notification_type NOT NULL,
    message     TEXT NOT NULL,
    priority    INTEGER NOT NULL DEFAULT 3, -- 1=Placement, 2=Result, 3=Event
    is_read     BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE notification_reads (
    id              SERIAL PRIMARY KEY,
    notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    student_id      INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    read_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(notification_id, student_id)
);
```

### Sample Queries

```sql
-- Get notifications (paginated)
SELECT id, type, message, is_read, created_at
FROM notifications WHERE student_id = $1
ORDER BY created_at DESC LIMIT $2 OFFSET $3;

-- Get top 10 by priority + recency
SELECT id, type, message, priority, created_at
FROM notifications WHERE student_id = $1
ORDER BY priority ASC, created_at DESC LIMIT 10;

-- Mark as read
UPDATE notifications SET is_read = TRUE WHERE id = $1;
INSERT INTO notification_reads (notification_id, student_id) VALUES ($1, $2)
ON CONFLICT DO NOTHING;

-- Send notification
INSERT INTO notifications (student_id, type, message, priority)
VALUES ($1, $2, $3, CASE $2 WHEN 'Placement' THEN 1 WHEN 'Result' THEN 2 ELSE 3 END)
RETURNING id, type, message, created_at;
```

### Scaling Solutions

1. **Table Partitioning** — partition by `created_at` (monthly), so queries on recent data only scan the latest partition
2. **Read Replicas** — route GET queries to replicas, writes to primary
3. **Connection Pooling** — use PgBouncer to manage connection overhead
4. **Archival** — move notifications older than 90 days to cold storage

---

## 4. Query Optimization

### Problem: Slow Query

```sql
-- SLOW: Full table scan on 1M rows (~2500ms)
SELECT * FROM notifications
WHERE student_id = 123 AND type = 'Placement'
ORDER BY created_at DESC;
```

### Fix: Targeted Indexing

```sql
CREATE INDEX idx_notifications_student_created
    ON notifications(student_id, created_at DESC);

-- After: ~5ms (500x improvement)
```

### Selective Index Strategy

| Index | Purpose | Columns |
|-------|---------|---------|
| Student lookup | GET notifications | `(student_id, created_at DESC)` |
| Unread filter | Partial index | `(student_id, created_at DESC) WHERE is_read=FALSE` |
| Priority sort | Top-N queries | `(priority ASC, created_at DESC)` |
| Type filter | Filter by category | `(type)` |

### Why NOT Index Every Column

| Issue | Impact |
|-------|--------|
| Write amplification | Every INSERT/UPDATE must update ALL indexes |
| Storage bloat | Indexes can use 2-3x table storage |
| VACUUM overhead | More indexes = slower maintenance |
| Planner confusion | Too many indexes → suboptimal query plans |
| Low-cardinality waste | Boolean `is_read` alone is useless as B-tree |

---

## 5. Performance

### Redis Caching

```
Client → API → Redis Cache
                 ├── HIT → Return (< 1ms)
                 └── MISS → PostgreSQL → Cache → Return
```

- **Key:** `notifications:{studentId}:page:{page}`
- **TTL:** 60 seconds
- **Invalidation:** On new notification or mark-as-read

### Cursor-Based Pagination

```sql
-- Instead of OFFSET (O(N)):
SELECT id, type, message FROM notifications
WHERE student_id = $1 AND created_at < $2  -- cursor
ORDER BY created_at DESC LIMIT 20;
-- O(1) regardless of page depth
```

### Push-Based Updates (SSE)

- Polling: ~17,280 requests/day per client
- SSE: ~50 events/day per client
- **99.7% reduction** in unnecessary requests

---

## 6. System Redesign

### Problem: Loop-Based Delivery

```javascript
// ❌ BAD: 10,000 students × 100ms = 16+ minutes
for (const student of students) {
  await sendNotification(student.id, message);
}
```

### Solution: Queue-Based Architecture

```
API Server → Redis Queue (BullMQ) → Async Workers (3) → Database
                                          ↓
                                   Dead Letter Queue
```

**How it works:**
1. API enqueues job → returns 202 Accepted immediately (< 5ms)
2. Workers process jobs independently with concurrency
3. Failed jobs retry with exponential backoff (1s → 2s → 4s)
4. Permanently failed jobs → Dead Letter Queue for inspection

### Performance Comparison

| Metric           | Loop-Based   | Queue-Based      |
|------------------|--------------|------------------|
| API response     | 16+ minutes  | < 50ms           |
| Throughput       | 10/sec       | 500+/sec         |
| Failure handling | Stops all    | Retries individual|
| Scalability      | Single thread| N workers        |

---

## 7. Coding Task

### Objective

Fetch notifications from the evaluation service API, sort by priority using a **MinHeap Priority Queue**, and return the top 10.

### API Used

```
GET http://20.207.122.201/evaluation-service/notifications
Authorization: Bearer <token>
```

### Priority Order

| Type      | Priority | Level  |
|-----------|----------|--------|
| Placement | 1        | HIGH   |
| Result    | 2        | MEDIUM |
| Event     | 3        | LOW    |

Within same priority: **most recent first**.

### Algorithm: MinHeap Priority Queue

- **Build heap** from notifications array — O(n)
- **Extract top 10** — O(k log n)
- **Total:** O(n + k log n) — optimal for k << n

### Implementation Files

| File | Purpose |
|------|---------|
| `notification_app_be/priorityQueue.js` | MinHeap implementation |
| `notification_app_be/notificationService.js` | Fetch API + sort + top 10 |
| `notification_app_be/notificationController.js` | REST API endpoints |
| `notification_app_be/notificationCache.js` | Redis-like caching layer |
| `notification_app_be/notificationQueue.js` | Queue-based delivery |
| `notification_app_be/main.js` | Entry point |

### Run

```bash
node notification_app_be/main.js
```

### Logging Middleware

All operations use the reusable `Log()` middleware (from `logging_middleware/logger.js`) that POSTs structured logs to the evaluation service.
