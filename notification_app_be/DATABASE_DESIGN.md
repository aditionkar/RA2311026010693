# Campus Notification System — Database Design

## Database Choice: PostgreSQL

### Why PostgreSQL?

| Criteria              | PostgreSQL                              | MongoDB                             |
|-----------------------|-----------------------------------------|--------------------------------------|
| Data relationships    | ✅ Strong FK constraints                | ❌ No native joins                   |
| ACID compliance       | ✅ Full ACID                            | ⚠️ Limited transactions             |
| Query flexibility     | ✅ Complex joins, CTEs, window functions | ⚠️ Aggregation pipeline            |
| Indexing              | ✅ B-tree, GIN, partial, expression     | ✅ Good indexing                    |
| Scalability           | ✅ Partitioning, read replicas          | ✅ Native sharding                  |
| Notification system   | ✅ LISTEN/NOTIFY for real-time          | ⚠️ Change streams (more complex)   |

**Decision:** PostgreSQL — our notification system has clear relational data (students → notifications → read status) and benefits from ACID transactions, LISTEN/NOTIFY for real-time, and rich indexing.

---

## Schema Design

### Entity Relationship Diagram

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
                       │ updated_at           │
                       └──────────────────────┘
```

### Table Definitions

#### 1. `students` Table

```sql
CREATE TABLE students (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    department      VARCHAR(100),
    enrollment_year INTEGER,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 2. `notifications` Table

```sql
CREATE TYPE notification_type AS ENUM ('Placement', 'Result', 'Event');

CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    type        notification_type NOT NULL,
    message     TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 500),
    priority    INTEGER NOT NULL DEFAULT 3,  -- 1=Placement, 2=Result, 3=Event
    is_read     BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 3. `notification_reads` Table (Audit Trail)

```sql
CREATE TABLE notification_reads (
    id              SERIAL PRIMARY KEY,
    notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    student_id      INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    read_at         TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(notification_id, student_id)
);
```

---

## Indexing Strategy

### Selected Indexes

```sql
-- Fast lookup by student + chronological order (most common query)
CREATE INDEX idx_notifications_student_created 
    ON notifications(student_id, created_at DESC);

-- Filter by type (Placement/Result/Event)
CREATE INDEX idx_notifications_type 
    ON notifications(type);

-- Unread notifications only (partial index — very efficient)
CREATE INDEX idx_notifications_unread 
    ON notifications(student_id, created_at DESC) 
    WHERE is_read = FALSE;

-- Priority-based sorting
CREATE INDEX idx_notifications_priority_created 
    ON notifications(priority ASC, created_at DESC);

-- Read audit lookup
CREATE INDEX idx_reads_notification 
    ON notification_reads(notification_id);
```

### Why NOT Index Every Column

| Problem                  | Explanation                                              |
|--------------------------|----------------------------------------------------------|
| **Write amplification**  | Each INSERT/UPDATE must update ALL indexes               |
| **Storage overhead**     | Indexes can consume 2-3x the table storage               |
| **Maintenance cost**     | VACUUM and REINDEX operations become slower               |
| **Query planner confusion** | Too many indexes can cause the planner to choose poorly |
| **Diminishing returns**  | Low-cardinality columns (e.g., `is_read`) alone are useless as B-tree indexes |

**Rule of thumb:** Index columns that appear in `WHERE`, `JOIN`, and `ORDER BY` clauses of frequent queries.

---

## Sample Queries

### 1. Get Notifications for a Student (Paginated)

```sql
SELECT id, type, message, is_read, created_at
FROM notifications
WHERE student_id = $1
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;

-- Uses: idx_notifications_student_created
```

### 2. Get Unread Notifications

```sql
SELECT id, type, message, created_at
FROM notifications
WHERE student_id = $1 AND is_read = FALSE
ORDER BY created_at DESC;

-- Uses: idx_notifications_unread (partial index, very fast)
```

### 3. Get Top 10 by Priority + Recency

```sql
SELECT id, type, message, priority, created_at
FROM notifications
WHERE student_id = $1
ORDER BY priority ASC, created_at DESC
LIMIT 10;

-- Uses: idx_notifications_priority_created
```

### 4. Mark as Read

```sql
BEGIN;

UPDATE notifications 
SET is_read = TRUE, updated_at = NOW()
WHERE id = $1 AND student_id = $2;

INSERT INTO notification_reads (notification_id, student_id)
VALUES ($1, $2)
ON CONFLICT (notification_id, student_id) DO NOTHING;

COMMIT;
```

### 5. Send Notification

```sql
INSERT INTO notifications (student_id, type, message, priority)
VALUES ($1, $2, $3, 
    CASE $2 
        WHEN 'Placement' THEN 1 
        WHEN 'Result' THEN 2 
        WHEN 'Event' THEN 3 
    END
)
RETURNING id, type, message, is_read, created_at;
```

### 6. Count Unread by Type

```sql
SELECT type, COUNT(*) as unread_count
FROM notifications
WHERE student_id = $1 AND is_read = FALSE
GROUP BY type;
```

---

## Scaling Discussion

### Problem: High Notification Volume

As the campus grows, we'll face:
- **Millions of notifications** across thousands of students
- **Read-heavy workload** (students checking notifications constantly)
- **Bursty writes** (placement season, exam results)

### Solutions

#### 1. Table Partitioning (by date range)

```sql
CREATE TABLE notifications (
    id          UUID DEFAULT gen_random_uuid(),
    student_id  INTEGER NOT NULL,
    type        notification_type NOT NULL,
    message     TEXT NOT NULL,
    priority    INTEGER NOT NULL DEFAULT 3,
    is_read     BOOLEAN DEFAULT FALSE,
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);

-- Monthly partitions
CREATE TABLE notifications_2026_05 PARTITION OF notifications
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE notifications_2026_06 PARTITION OF notifications
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
```

**Benefits:** Queries on recent notifications only scan the latest partition. Old partitions can be archived/dropped.

#### 2. Read Replicas

```
┌──────────┐     ┌──────────────┐
│  Writes  │────>│   Primary    │
└──────────┘     │  (PostgreSQL)│
                 └──────┬───────┘
                        │ Streaming Replication
                 ┌──────┴───────┐
                 │   Replica 1  │  <── GET /notifications
                 │   Replica 2  │  <── GET /notifications
                 └──────────────┘
```

#### 3. Connection Pooling (PgBouncer)

```
App Servers ──> PgBouncer (connection pool) ──> PostgreSQL
                  Max 100 connections              Max 20 connections
```

Reduces connection overhead from hundreds of app connections to a manageable pool.

#### 4. Archival Strategy

- Notifications older than 90 days → move to cold storage (S3/Glacier)
- Keep only last 30 days in hot tables
- Use pg_cron for automated archival jobs
