# Campus Notification System — Optimization & Performance

## Stage 3: Query Optimization

### Problem: Slow Query

```sql
-- SLOW: Full table scan, no index usage
SELECT * FROM notifications
WHERE student_id = 123 AND type = 'Placement'
ORDER BY created_at DESC;
-- Execution time: ~2500ms on 1M rows
```

### Fix: Targeted Indexing

```sql
-- Composite index for student + chronological queries
CREATE INDEX idx_notifications_student_created
    ON notifications(student_id, created_at DESC);

-- After indexing:
-- Execution time: ~5ms on 1M rows (500x improvement)
```

### Why NOT Index All Columns

| Issue                    | Impact                                           |
|--------------------------|--------------------------------------------------|
| Write amplification      | Every INSERT/UPDATE must update ALL indexes       |
| Storage bloat            | Indexes can use 2-3x table storage               |
| VACUUM overhead          | More indexes = slower maintenance                |
| Planner confusion        | Too many indexes → suboptimal query plans        |
| Low-cardinality waste    | Boolean `is_read` alone is useless as B-tree     |

**Best practice:** Index only columns in frequent WHERE, JOIN, ORDER BY clauses.

### Recommended Indexes

| Index | Purpose | Columns |
|-------|---------|---------|
| Student lookup | GET notifications | `(student_id, created_at DESC)` |
| Unread filter | Partial index | `(student_id, created_at DESC) WHERE is_read=FALSE` |
| Priority sort | Top-N queries | `(priority ASC, created_at DESC)` |
| Type filter | Filter by category | `(type)` |

---

## Stage 4: Performance

### 1. Redis Caching

```
Client → API Server → Check Redis Cache
                         ├── HIT → Return cached data (< 1ms)
                         └── MISS → Query PostgreSQL → Store in Redis → Return
```

**Cache Strategy:**
- **Key format:** `notifications:{studentId}:page:{page}`
- **TTL:** 60 seconds (notifications change frequently)
- **Invalidation:** On new notification or mark-as-read, delete student's cache keys

```javascript
// Pseudo-code
async function getNotifications(studentId, page) {
  const cacheKey = `notifications:${studentId}:page:${page}`;
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const data = await db.query('SELECT ... LIMIT 20 OFFSET ...', [studentId]);
  await redis.setex(cacheKey, 60, JSON.stringify(data));
  return data;
}
```

### 2. Cursor-Based Pagination

Offset-based pagination degrades on large datasets. Use cursor-based:

```sql
-- Instead of: OFFSET 10000 (scans 10000 rows then discards)
-- Use cursor:
SELECT id, type, message, created_at
FROM notifications
WHERE student_id = $1 AND created_at < $2  -- cursor = last seen timestamp
ORDER BY created_at DESC
LIMIT 20;
```

**Benefits:** O(1) regardless of page depth, vs O(N) for OFFSET.

### 3. Push-Based Updates (SSE)

Instead of polling every 5 seconds:

```
POLLING:     Client ──GET──> Server  (every 5s, mostly empty responses)
PUSH (SSE):  Client <──EVENT── Server (only when new data exists)
```

**Resource savings:**
- Polling: ~17,280 requests/day per client
- SSE: ~50 events/day per client (only real notifications)
- **99.7% reduction** in unnecessary requests
