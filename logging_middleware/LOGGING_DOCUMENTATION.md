# Vehicle Maintenance Scheduler - Logging Middleware Documentation

## Overview

The Logging Middleware is a reusable, centralized logging system that makes API calls to a test server for every log event. It provides structured, contextual logging throughout the Vehicle Maintenance Scheduler application.

## Core Components

### 1. **Logger Module** (`logger.js`)

The main logging utility that provides a reusable `Log()` function.

#### Function Signature
```javascript
Log(stack, level, package, message)
```

#### Parameters
- **stack**: `"backend"` or `"frontend"`
- **level**: `"debug"` | `"info"` | `"warn"` | `"error"` | `"fatal"`
- **package**: Context-specific package name (see Valid Packages below)
- **message**: Descriptive log message

#### Valid Packages by Stack

**Backend Packages:**
- `cache` - Cache operations
- `controller` - API controller actions
- `cron_job` - Scheduled job management
- `db` - Database operations
- `domain` - Core business logic
- `auth`, `config`, `middleware`, `utils` - Shared packages

**Frontend Packages:**
- `api` - API communication
- `component` - React/UI components
- `hook` - React hooks
- `page` - Page components
- `state` - State management
- `style` - Styling
- `auth`, `config`, `middleware`, `utils` - Shared packages

#### Features
- **Input Validation**: Validates all parameters against constraints
- **API Integration**: Makes POST requests to `http://20.207.122.201/evaluation-service/logs`
- **Error Handling**: Gracefully handles network failures and validation errors
- **Console Logging**: Also logs to browser/console for debugging

#### Example Usage
```javascript
const { Log } = require("./logger");

// Log an info message
await Log("backend", "info", "controller", "Successfully created maintenance schedule");

// Log an error
await Log("backend", "error", "db", "Failed to connect to database");

// Log debug information
await Log("backend", "debug", "cache", "Cache hit for key: schedule_123");
```

#### API Request Format
```json
{
  "stack": "backend",
  "level": "info",
  "package": "controller",
  "message": "Successfully created maintenance schedule"
}
```

#### API Response Format
```json
{
  "logID": "550e8400-e29b-41d4-a716-446655440000",
  "message": "log created successfully"
}
```

---

## Integration Across the Application

### 2. **Controllers** (`controllers/maintenanceController.js`)

Controllers handle API business logic and are instrumented with logging at critical points:

**Logging Strategy:**
- **Info Logs**: Major operations (create, update, delete)
- **Debug Logs**: Detailed operation steps
- **Error Logs**: Exceptions and validation failures
- **Warn Logs**: Suspicious but recoverable conditions

```javascript
static async createMaintenanceSchedule(data) {
  try {
    // Log incoming request
    await Log("backend", "info", "controller", 
      `Creating schedule for vehicle: ${data.vehicleId}`);
    
    // Validation
    if (!data.vehicleId) {
      await Log("backend", "error", "controller", 
        `Invalid data: missing vehicleId`);
      throw new Error("Vehicle ID required");
    }
    
    // Success
    await Log("backend", "info", "controller", 
      `Schedule created with ID: ${schedule.id}`);
    
    return schedule;
  } catch (error) {
    // Error handling
    await Log("backend", "error", "controller", 
      `Create failed: ${error.message}`);
    throw error;
  }
}
```

### 3. **Database Service** (`services/databaseService.js`)

All database operations are logged for auditing and debugging:

**Logging Points:**
- Connection establishment/failure
- Query execution with parameter count
- Transaction results (insert, update, delete)
- Performance metrics (row counts)

```javascript
async insert(table, data) {
  await Log("backend", "info", "db", 
    `Inserting into ${table} with ${Object.keys(data).length} fields`);
  
  const record = { id: generateId(), ...data };
  
  await Log("backend", "info", "db", 
    `Record inserted with ID: ${record.id}`);
  
  return record;
}
```

### 4. **Cache Service** (`services/cacheService.js`)

Cache operations are logged to track cache hits/misses and performance:

**Logging Points:**
- Cache set operations
- Cache hits vs misses
- Expiration events
- Cache statistics

```javascript
async get(key) {
  const entry = this.cache.get(key);
  
  if (!entry) {
    await Log("backend", "debug", "cache", 
      `Cache miss for key: ${key}`);
    return null;
  }
  
  await Log("backend", "debug", "cache", 
    `Cache hit for key: ${key}`);
  
  return entry.value;
}
```

### 5. **Authentication Middleware** (`middleware/authMiddleware.js`)

All auth operations are logged for security and compliance:

**Logging Points:**
- Login attempts (success/failure)
- Authorization checks
- Token verification
- User registration

```javascript
static async login(email, password) {
  await Log("backend", "info", "auth", 
    `Login attempt for: ${email}`);
  
  // Validation and authentication logic
  
  if (success) {
    await Log("backend", "info", "auth", 
      `User ${email} logged in successfully`);
  } else {
    await Log("backend", "warn", "auth", 
      `Login failed for ${email}`);
  }
}
```

### 6. **Cron Job Service** (`services/cronJobService.js`)

Scheduled tasks are logged for monitoring and debugging:

**Logging Points:**
- Job scheduling
- Job execution (success/failure)
- Execution duration
- Job removal

```javascript
async executeJob(jobName) {
  await Log("backend", "info", "cron_job", 
    `Executing cron job: ${jobName}`);
  
  const startTime = Date.now();
  const result = await job.task();
  const duration = Date.now() - startTime;
  
  await Log("backend", "info", "cron_job", 
    `Job '${jobName}' executed in ${duration}ms`);
}
```

### 7. **Configuration Module** (`config/config.js`)

Configuration loading and management is logged:

**Logging Points:**
- Configuration load
- Configuration retrieval
- Configuration updates
- Validation results

```javascript
async loadConfig() {
  await Log("backend", "info", "config", 
    "Loading configuration");
  
  // Load config
  
  await Log("backend", "info", "config", 
    `API configured for ${host}:${port}`);
}
```

### 8. **Utility Functions** (`utils/utils.js`)

Common utilities log their operations:

**Logging Points:**
- Validation operations
- ID generation
- Retry attempts
- Performance measurements
- Data transformation

```javascript
static async validateEmail(email) {
  await Log("backend", "debug", "utils", 
    `Validating email: ${email}`);
  
  const isValid = emailRegex.test(email);
  
  if (!isValid) {
    await Log("backend", "warn", "utils", 
      `Invalid email format: ${email}`);
  }
  
  return isValid;
}
```

---

## Application Flow (`app.js`)

The main application demonstrates the complete integration:

### Initialization
```javascript
async initialize() {
  await Log("backend", "info", "domain", 
    "Application starting");
  
  // Each component logs during initialization
  await Config.loadConfig();        // config logs
  await this.db.connect();          // db logs
  this.cache = new CacheService();  // cache logs
  await this.cron.initialize();     // cron_job logs
}
```

### Workflow Example
```javascript
async demonstrateWorkflow() {
  // 1. Auth logs
  const result = await AuthMiddleware.login(...);  // auth logs
  
  // 2. Controller logs
  const schedule = await MaintenanceController.createMaintenanceSchedule(...);
  
  // 3. Cache logs
  await this.cache.set(key, schedule);
  
  // 4. Database logs
  const record = await this.db.insert("table", data);
  
  // 5. Utility logs
  const id = await Utils.generateId(...);
}
```

---

## Best Practices

### 1. **Contextual Messages**
```javascript
// ✅ Good - Specific context
await Log("backend", "error", "db", 
  `Failed to insert user: ${email}. Error: ${error.message}`);

// ❌ Bad - Too vague
await Log("backend", "error", "db", "Error");
```

### 2. **Appropriate Log Levels**
```javascript
// Debug: Detailed diagnostic information
await Log("backend", "debug", "cache", `Cache key: ${key}`);

// Info: Important events
await Log("backend", "info", "controller", "Record created");

// Warn: Potentially problematic conditions
await Log("backend", "warn", "auth", "Invalid password attempt");

// Error: Error conditions
await Log("backend", "error", "db", `Connection failed: ${error}`);

// Fatal: System cannot continue
await Log("backend", "fatal", "domain", "Critical configuration missing");
```

### 3. **Include Relevant Data**
```javascript

await Log("backend", "info", "controller", 
  `Processed ${count} schedules, ${successCount} succeeded, ${failCount} failed`);
```

### 4. **Error Messages**
```javascript

await Log("backend", "error", "db", 
  `Insert failed for user ${id}: ${error.message}`);
```

---

## Testing the Logger

Run the application to test the logging:

```bash
node app.js
```

This will:
1. Initialize all services (each logs its startup)
2. Run the demonstration workflow (logs each step)
3. Display application status
4. Gracefully shutdown (logs shutdown events)

Each log event will:
- Be sent to the test server at `http://20.207.122.201/evaluation-service/logs`
- Appear in the console output
- Return a unique `logID` from the server

---

## Response Handling

The `Log()` function returns a promise with the following structure:

**On Success:**
```javascript
{
  success: true,
  logID: "uuid",
  message: "log created successfully",
  error: null
}
```

**On Failure:**
```javascript
{
  success: false,
  logID: null,
  error: "error description"
}
```

Use this for critical operations:

```javascript
const logResult = await Log("backend", "error", "db", "Connection failed");
if (!logResult.success) {
  console.error("Failed to log error:", logResult.error);
}
```

---

## File Structure

```
RA2311026010693/
├── logger.js                    # Core logging module
├── app.js                       # Main application
├── controllers/
│   └── maintenanceController.js
├── services/
│   ├── databaseService.js
│   ├── cacheService.js
│   └── cronJobService.js
├── middleware/
│   └── authMiddleware.js
├── config/
│   └── config.js
└── utils/
    └── utils.js
```

---

## Summary

The Logging Middleware provides:
- ✅ Reusable `Log()` function across the application
- ✅ Structured logging with validation
- ✅ Centralized API endpoint for all logs
- ✅ Comprehensive integration in controllers, services, and utilities
- ✅ Debug-friendly console output
- ✅ Production-ready error handling
- ✅ Performance monitoring capabilities
