-- Campus Notification System — PostgreSQL Schema
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE notification_type AS ENUM ('Placement', 'Result', 'Event');

CREATE TABLE students (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(255) NOT NULL,
    email           VARCHAR(255) UNIQUE NOT NULL,
    department      VARCHAR(100),
    enrollment_year INTEGER,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id  INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    type        notification_type NOT NULL,
    message     TEXT NOT NULL,
    priority    INTEGER NOT NULL DEFAULT 3,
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

-- Selective Indexes
CREATE INDEX idx_notifications_student_created ON notifications(student_id, created_at DESC);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_unread ON notifications(student_id, created_at DESC) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_priority_created ON notifications(priority ASC, created_at DESC);
CREATE INDEX idx_reads_notification ON notification_reads(notification_id);
CREATE INDEX idx_students_email ON students(email);

-- Auto-update trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Seed Data
INSERT INTO students (name, email, department, enrollment_year) VALUES
    ('Aditi Onkar', 'ao4909@srmist.edu.in', 'Computer Science', 2023),
    ('John Doe', 'jd1234@srmist.edu.in', 'Electronics', 2023);

INSERT INTO notifications (student_id, type, message, priority) VALUES
    (1, 'Placement', 'Microsoft Corporation hiring', 1),
    (1, 'Result', 'Mid-sem results published', 2),
    (1, 'Event', 'Tech Fest 2026', 3);
