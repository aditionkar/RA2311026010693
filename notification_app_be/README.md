# Campus Notification System — Part 2

**Student:** Aditi Onkar  
**Roll No:** RA2311026010693  
**Date:** May 2026

## Overview

A comprehensive Campus Notification System demonstrating REST API design, database architecture, optimization strategies, system redesign with queue-based delivery, and a coding task using MinHeap Priority Queue.

## Project Structure

```
campus-notifications/
├── main.js                    # Entry point — runs all demos
├── priorityQueue.js           # MinHeap implementation
├── notificationService.js     # Core: Fetch API + Sort + Top 10
├── notificationController.js  # REST API endpoints
├── notificationCache.js       # Redis-like caching layer
├── notificationQueue.js       # Queue-based async delivery
├── schema.sql                 # PostgreSQL DDL schema
├── API_DESIGN.md              # REST API specification
├── DATABASE_DESIGN.md         # Database schema & scaling
├── OPTIMIZATION.md            # Indexing, caching, pagination
├── SYSTEM_REDESIGN.md         # Queue architecture design
└── README.md                  # This file
```

## Quick Start

```bash
# Run the complete demo
node campus-notifications/main.js
```

This will:
1. **Fetch** notifications from the evaluation service API
2. **Sort** using MinHeap Priority Queue (Placement > Result > Event)
3. **Display** top 10 notifications
4. **Demo** REST API endpoints with logging
5. **Demo** caching layer with hit/miss tracking
6. **Demo** queue-based delivery with retries

## Stages

| Stage | Topic | Files |
|-------|-------|-------|
| 1 | REST API Design | `API_DESIGN.md`, `notificationController.js` |
| 2 | Database Design | `DATABASE_DESIGN.md`, `schema.sql` |
| 3 | Optimization | `OPTIMIZATION.md` |
| 4 | Performance | `notificationCache.js`, `OPTIMIZATION.md` |
| 5 | System Redesign | `SYSTEM_REDESIGN.md`, `notificationQueue.js` |
| 6 | Coding Task | `notificationService.js`, `priorityQueue.js`, `main.js` |

## Priority Queue Algorithm

Notifications are sorted using a **MinHeap Priority Queue**:

- **Priority Order:** Placement (1) > Result (2) > Event (3)
- **Secondary Sort:** Most recent first (within same priority)
- **Complexity:** O(n + k log n) for top-k extraction

## Logging Middleware

All operations use the reusable `Log()` middleware that posts to the evaluation service logging API with structured fields: stack, level, package, message.

## API Used

```
GET http://20.207.122.201/evaluation-service/notifications
Authorization: Bearer <token>
```
