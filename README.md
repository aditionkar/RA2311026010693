# Quick Start Guide

## Overview

This is the Vehicle Maintenance Scheduler system with a reusable Logging Middleware. The logging system makes API calls to a centralized test server logged every application event.

## Project Structure

```
RA2311026010693/
├── logger.js                     # Core reusable logging function
├── app.js                        # Main application entry point
├── package.json                  # Project dependencies
│
├── controllers/                  # API request handlers
│   └── maintenanceController.js
│
├── services/                     # Business logic services
│   ├── databaseService.js        # Database operations
│   ├── cacheService.js           # Caching layer
│   └── cronJobService.js         # Scheduled tasks
│
├── middleware/                   # Express/app middleware
│   └── authMiddleware.js         # Authentication & authorization
│
├── config/                       # Configuration management
│   └── config.js
│
├── utils/                        # Utility functions
│   └── utils.js
│
├── LOGGING_DOCUMENTATION.md      # Comprehensive logging guide
└── README.md                     # This file
```

## Core Logging Function

### Usage

```javascript
const { Log } = require("./logger");

// Log function signature
await Log(stack, level, package, message);
```

### Parameters

- **stack**: `"backend"` or `"frontend"`
- **level**: `"debug" | "info" | "warn" | "error" | "fatal"`
- **package**: Package/module name (validated per stack)
- **message**: Descriptive log message

### Example

```javascript
// Log successful operation
await Log("backend", "info", "controller", "Maintenance schedule created successfully");

// Log error
await Log("backend", "error", "db", "Database connection failed: connection timeout");

// Log debug information
await Log("backend", "debug", "cache", "Cache hit for key: schedule_456");
```

## API Endpoint

**URL:** `http://20.207.122.201/evaluation-service/logs`

**Method:** POST

**Request Body:**
```json
{
  "stack": "backend",
  "level": "info",
  "package": "controller",
  "message": "Maintenance schedule created with ID: sched_1234567890"
}
```

**Response:**
```json
{
  "logID": "550e8400-e29b-41d4-a716-446655440000",
  "message": "log created successfully"
}
```

## Getting Started

### 1. Installation

No external dependencies required for basic functionality. The system uses native Node.js modules.

```bash
cd RA2311026010693
```

### 2. Run the Application

```bash
node app.js
```

This will:
- Initialize all services
- Run a demonstration workflow
- Create logs for each operation
- Display application status
- Gracefully shutdown

### 3. View Logs

Each operation logs to:
1. **Test Server**: `http://20.207.122.201/evaluation-service/logs`
2. **Console Output**: Real-time logging to terminal

## Integration Examples

### In Controllers

```javascript
static async createMaintenanceSchedule(data) {
  try {
    await Log("backend", "info", "controller", 
      `Creating maintenance for vehicle: ${data.vehicleId}`);
    
    const schedule = { /* ... */ };
    
    await Log("backend", "info", "controller", 
      `Schedule created: ${schedule.id}`);
    
    return schedule;
  } catch (error) {
    await Log("backend", "error", "controller", 
      `Creation failed: ${error.message}`);
    throw error;
  }
}
```

### In Services

```javascript
async insert(table, data) {
  try {
    await Log("backend", "info", "db", 
      `Inserting into ${table}`);
    
    const record = { /* ... */ };
    
    await Log("backend", "info", "db", 
      `Record inserted: ${record.id}`);
    
    return record;
  } catch (error) {
    await Log("backend", "error", "db", 
      `Insert failed: ${error.message}`);
    throw error;
  }
}
```

### In Middleware

```javascript
static async login(email, password) {
  try {
    await Log("backend", "info", "auth", 
      `Login attempt: ${email}`);
    
    // Auth logic
    
    await Log("backend", "info", "auth", 
      `Login successful: ${email}`);
    
    return result;
  } catch (error) {
    await Log("backend", "error", "auth", 
      `Login failed: ${error.message}`);
    throw error;
  }
}
```

## Logging Levels

- **debug**: Detailed diagnostic information (verbose)
- **info**: Important events, confirmations
- **warn**: Potentially problematic conditions
- **error**: Error conditions, exceptions
- **fatal**: System cannot continue

## Valid Packages

### Backend Packages
- `cache` - Cache service operations
- `controller` - API controllers
- `cron_job` - Scheduled jobs
- `db` - Database operations
- `domain` - Core business logic
- `auth` - Authentication
- `config` - Configuration
- `middleware` - Middleware
- `utils` - Utilities

### Frontend Packages
- `api` - API calls
- `component` - React components
- `hook` - React hooks
- `page` - Page components
- `state` - State management
- `style` - Styling
- `auth` - Authentication
- `config` - Configuration
- `middleware` - Middleware
- `utils` - Utilities

## Application Components

### MaintenanceController
Handles vehicle maintenance scheduling operations with full logging:
- Create schedules
- Retrieve schedules
- Update status
- Delete schedules

### DatabaseService
Manages database connections and operations:
- Connection management
- Query execution
- Insert/Update/Delete operations
- Performance tracking

### CacheService
Provides in-memory caching with TTL:
- Set/Get cached values
- Expiration handling
- Cache statistics
- Cleanup operations

### AuthMiddleware
Handles authentication and authorization:
- User login
- Token verification
- Authorization checks
- User registration

### CronJobService
Manages scheduled background tasks:
- Job scheduling
- Execution management
- Status tracking
- Error handling

### Config
Centralized configuration management:
- Load configuration
- Validate settings
- Get/Set values
- Sensitive data masking

### Utils
Shared utility functions:
- Email validation
- JSON parsing
- ID generation
- Retry logic
- Performance measurement
- Data masking

## Testing the Logger

Run the application and observe:

1. **Startup logs** - All services initialize and log startup events
2. **Workflow logs** - Each step of the demonstration workflow is logged
3. **Operation logs** - Database, cache, and auth operations are logged
4. **Status logs** - Application status is retrieved and logged
5. **Shutdown logs** - Graceful shutdown is logged

Each log event will receive a unique `logID` from the test server.

## Error Handling

The logger includes built-in error handling:
- Parameter validation
- Network error handling
- Graceful fallback on API failure
- Console logging for all events

```javascript
const result = await Log("backend", "error", "db", "Connection failed");

if (!result.success) {
  console.error("Logger error:", result.error);
  // Application continues even if logging fails
}
```

## Performance Considerations

- Logging is asynchronous (non-blocking)
- Each log event makes an HTTP request
- Use appropriate log levels to control volume
- Use `debug` level sparingly in production
- Cache service improves performance

## Next Steps

1. **Review** [LOGGING_DOCUMENTATION.md](LOGGING_DOCUMENTATION.md) for comprehensive details
2. **Explore** individual modules to understand integration patterns
3. **Extend** the system with additional services as needed
4. **Deploy** with confidence knowing all operations are logged

## Support

For issues or questions, refer to:
- [LOGGING_DOCUMENTATION.md](LOGGING_DOCUMENTATION.md) - Detailed logging guide
- Individual service files - Implementation details
- [app.js](app.js) - Complete integration example
