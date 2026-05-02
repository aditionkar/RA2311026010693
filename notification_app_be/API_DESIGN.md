# Campus Notification System — REST API Design

## Overview

This document defines the RESTful API specification for the Campus Notification System. The system enables students to receive, view, and manage campus notifications across categories like Placements, Results, and Events.

**Base URL:** `http://localhost:3000/api/v1`

---

## 1. Get Notifications

Retrieve all notifications for a student, with optional filtering and pagination.

### Endpoint

```
GET /notifications
```

### Query Parameters

| Parameter  | Type    | Required | Default | Description                                  |
|------------|---------|----------|---------|----------------------------------------------|
| `page`     | integer | No       | 1       | Page number for pagination                   |
| `limit`    | integer | No       | 20      | Number of notifications per page (max 100)   |
| `type`     | string  | No       | all     | Filter by type: `Placement`, `Result`, `Event` |
| `unread`   | boolean | No       | false   | If true, return only unread notifications    |

### Response — `200 OK`

```json
{
  "notifications": [
    {
      "id": "402cc605-f999-4496-9c96-fa5f038ec60c",
      "type": "Placement",
      "message": "Amazon hiring",
      "isRead": false,
      "createdAt": "2026-05-02T04:00:39.000Z"
    },
    {
      "id": "9be1189d-37af-4f3e-b169-4468fa0cc5d6",
      "type": "Placement",
      "message": "Advanced Micro Devices Inc. hiring",
      "isRead": true,
      "createdAt": "2026-05-01T21:30:27.000Z"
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

### Error Responses

| Status | Description              |
|--------|--------------------------|
| 400    | Invalid query parameters |
| 401    | Unauthorized             |
| 500    | Internal server error    |

---

## 2. Mark Notification as Read

Mark a specific notification as read for a student.

### Endpoint

```
POST /notifications/read
```

### Request Body

```json
{
  "notificationID": "402cc605-f999-4496-9c96-fa5f038ec60c"
}
```

### Response — `200 OK`

```json
{
  "message": "Marked as read",
  "notificationID": "402cc605-f999-4496-9c96-fa5f038ec60c",
  "readAt": "2026-05-02T06:00:00.000Z"
}
```

### Error Responses

| Status | Description                  |
|--------|------------------------------|
| 400    | Missing or invalid notificationID |
| 404    | Notification not found       |
| 409    | Already marked as read       |
| 500    | Internal server error        |

---

## 3. Send Notification

Create and dispatch a new notification to a student.

### Endpoint

```
POST /notifications
```

### Request Body

```json
{
  "studentID": 123,
  "type": "Placement",
  "message": "New job opening at Google"
}
```

### Validation Rules

| Field       | Type    | Required | Constraints                           |
|-------------|---------|----------|---------------------------------------|
| `studentID` | integer | Yes      | Must be a valid student ID            |
| `type`      | string  | Yes      | One of: `Placement`, `Result`, `Event` |
| `message`   | string  | Yes      | 1–500 characters                      |

### Response — `201 Created`

```json
{
  "id": "f32910e6-06aa-4631-a207-5f84f1171960",
  "studentID": 123,
  "type": "Placement",
  "message": "New job opening at Google",
  "isRead": false,
  "createdAt": "2026-05-02T06:00:00.000Z"
}
```

### Error Responses

| Status | Description                |
|--------|----------------------------|
| 400    | Validation error           |
| 404    | Student not found          |
| 429    | Rate limit exceeded        |
| 500    | Internal server error      |

---

## 4. Real-Time Notification System

### Approach: Server-Sent Events (SSE)

We use **Server-Sent Events (SSE)** over WebSockets for the following reasons:

| Feature         | SSE                          | WebSocket                      |
|-----------------|------------------------------|--------------------------------|
| Direction       | Server → Client (one-way)    | Bidirectional                  |
| Complexity      | Simple HTTP                  | Custom protocol                |
| Auto-reconnect  | Built-in                     | Manual                         |
| Load balancers  | Works with standard HTTP     | Requires WebSocket support     |
| Use case fit    | ✅ Push notifications        | Chat, gaming, collaborative    |

Since notifications are a **one-way push** from server to client, SSE is the ideal choice.

### SSE Endpoint

```
GET /notifications/stream
```

### Headers

```
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

### Event Format

```
event: notification
data: {"id":"uuid","type":"Placement","message":"Amazon hiring","createdAt":"2026-05-02T04:00:39.000Z"}

event: heartbeat
data: {"timestamp":"2026-05-02T06:00:00.000Z"}
```

### Client-Side Usage

```javascript
const eventSource = new EventSource('/api/v1/notifications/stream');

eventSource.addEventListener('notification', (event) => {
  const notification = JSON.parse(event.data);
  console.log('New notification:', notification);
  // Update UI
});

eventSource.addEventListener('heartbeat', (event) => {
  console.log('Connection alive');
});

eventSource.onerror = (error) => {
  console.error('SSE connection error:', error);
  // Auto-reconnect is handled by the browser
};
```

---

## 5. Common Error Response Format

All error responses follow this standard format:

```json
{
  "error": {
    "code": "NOTIFICATION_NOT_FOUND",
    "message": "The requested notification does not exist",
    "status": 404,
    "timestamp": "2026-05-02T06:00:00.000Z"
  }
}
```

---

## 6. Rate Limiting

| Endpoint               | Rate Limit       |
|------------------------|------------------|
| `GET /notifications`   | 100 req/min      |
| `POST /notifications`  | 30 req/min       |
| `POST /notifications/read` | 60 req/min  |
| `GET /notifications/stream` | 5 connections |

---

## 7. Authentication

All endpoints require a valid JWT Bearer token in the `Authorization` header:

```
Authorization: Bearer <jwt_token>
```

Token validation checks:
- Token signature
- Token expiration (`exp` claim)
- User permissions for the requested resource
