# Vehicle Maintenance Scheduler - Complete Guide

## Overview

This is a backend service that:
- ✅ Fetches vehicle and depot data from the test server APIs
- ✅ Solves a 0/1 Knapsack optimization problem
- ✅ Selects optimal vehicles for maintenance at each depot
- ✅ Maximizes total Operational Impact Score
- ✅ Ensures total service duration ≤ mechanic hours available
- ✅ Logs every operation using the authenticated logging middleware

---

## Architecture

### Components

```
scheduler.js                    (Main Application)
    ├── SchedulerController     (Handles HTTP endpoints)
    │   └── /schedule
    │   └── /schedule/stats
    │   └── /schedule/optimize
    │   └── /schedule/health
    │
    └── SchedulerService        (Orchestrates scheduling)
        ├── DepotService        (Fetches depot data)
        ├── VehicleService      (Fetches vehicle data)
        └── KnapsackSolver      (0/1 Knapsack algorithm)
```

### Logging

Every operation is logged using the custom `Log()` function:
- ✅ API calls to test server
- ✅ Data fetching (depots, vehicles)
- ✅ Algorithm steps (DP table, backtracking)
- ✅ Results and statistics
- ✅ Error handling

---

## Quick Start

### Run the Scheduler

```bash
cd /Users/user37/Desktop/RA2311026010693
node scheduler.js
```

This will:
1. Initialize the application
2. Fetch depots from API
3. Fetch vehicles from API
4. Solve scheduling problem using 0/1 Knapsack
5. Display results with comprehensive logging
6. Shutdown gracefully

### Expected Output

```
[2026-05-02T10:30:45.123Z] [INFO] [domain] === Vehicle Maintenance Scheduler Starting ===
[2026-05-02T10:30:45.234Z] [INFO] [config] Initializing scheduler application
[2026-05-02T10:30:45.345Z] [INFO] [controller] Processing schedule request
[2026-05-02T10:30:45.456Z] [INFO] [domain] Step 1: Fetching depot data...
[2026-05-02T10:30:45.567Z] [INFO] [domain] Successfully fetched 3 depots from API
[2026-05-02T10:30:45.678Z] [DEBUG] [domain] Depot loaded: ID=1, MechanicHours=60
...
[2026-05-02T10:30:46.789Z] [INFO] [utils] Starting 0/1 Knapsack solver
[2026-05-02T10:30:46.890Z] [INFO] [utils] Knapsack solution found
...
[2026-05-02T10:30:47.901Z] [INFO] [controller] Returning schedule response
```

---

## Endpoints

### 1. Run Scheduler (Main Endpoint)
```
GET /schedule
```

**Response:**
```json
{
  "success": true,
  "data": {
    "scheduleResults": [
      {
        "depotID": 1,
        "selectedTasks": ["task-uuid-1", "task-uuid-2"],
        "totalImpactScore": 145,
        "totalHoursUsed": 30,
        "availableHours": 60,
        "hoursRemaining": 30,
        "utilizationRate": 50.00,
        "vehicleCount": 2
      }
    ],
    "summary": {
      "totalVehiclesSelected": 5,
      "totalVehiclesAvailable": 12,
      "selectionRate": 41.67,
      "totalImpactScore": 320,
      "totalHoursUsed": 48,
      "overallUtilization": 80.00,
      "depotsProcessed": 3
    }
  }
}
```

### 2. Get Statistics
```
GET /schedule/stats
```

Returns detailed statistics about the last computed schedule.

### 3. Optimize (Fresh Run)
```
GET /schedule/optimize
```

Clears caches and runs a fresh optimization.

### 4. Health Check
```
GET /schedule/health
```

Returns health status of the scheduler service.

---

## API Constants

### Test Server Endpoints

1. **Get Depots**
   ```
   GET http://20.207.122.201/evaluation-service/depots
   ```

2. **Get Vehicles**
   ```
   GET http://20.207.122.201/evaluation-service/vehicles
   ```

3. **Logging Endpoint**
   ```
   POST http://20.207.122.201/evaluation-service/logs
   ```

---

## Algorithm Explanation

### 0/1 Knapsack Problem

**Problem Definition:**
- **Capacity**: MechanicHours available at each depot
- **Weight**: ServiceDurationHours for each vehicle
- **Value**: OperationalImpactScore for each vehicle
- **Goal**: Maximize total value without exceeding capacity

**Why This Problem?**
Vehicle maintenance scheduling is NP-Hard. We want to:
- Select vehicles that maximize operational impact
- Complete all selected vehicles within available mechanic hours
- Solve independently for each depot

### Dynamic Programming Solution

**Time Complexity**: O(n × capacity)
**Space Complexity**: O(n × capacity)

**Steps:**
1. Create DP table (n+1) × (capacity+1)
2. Fill table using recurrence relation
3. Backtrack to reconstruct selected items
4. Calculate efficiency metrics

**Logged During Execution:**
```
[INFO] Starting 0/1 Knapsack solver: 12 items, capacity=60h
[DEBUG] Processing item 1: task-id-1, weight=18h, value=78
[DEBUG] DP table computation completed
[DEBUG] Selected item: task-id-2, impact=92, duration=15h
[INFO] Knapsack solution found: 4 items, totalValue=320, totalWeight=48h, efficiency=666.67%
```

---

## File Structure

```
RA2311026010693/
├── scheduler.js                        # Main app entry point
├── logger.js                           # Authenticated logging
├── config/credentials.js               # API credentials
│
├── controllers/
│   └── schedulerController.js          # Endpoint handlers
│
├── services/
│   ├── depotService.js                 # Depot API integration
│   ├── vehicleService.js               # Vehicle API integration
│   └── schedulerService.js             # Orchestration logic
│
└── utils/
    └── knapsackSolver.js               # 0/1 Knapsack solver
```

---

## Logging Coverage

### Services
- ✅ API calls with authentication
- ✅ Data fetching and validation
- ✅ Cache operations
- ✅ Parsing and transformation

### Algorithm
- ✅ Input validation
- ✅ DP table initialization and filling
- ✅ Item selection during backtracking
- ✅ Solution statistics

### Controller
- ✅ Request reception
- ✅ Response formatting
- ✅ Error handling
- ✅ Endpoint execution time

---

## Example Logging Output

```
[INFO] [domain] === Vehicle Maintenance Scheduler Starting ===
[INFO] [domain] Step 1: Fetching depot data...
[INFO] [domain] Successfully fetched 3 depots from API
[DEBUG] [domain] Depot loaded: ID=1, MechanicHours=60
[DEBUG] [domain] Depot loaded: ID=2, MechanicHours=80
[DEBUG] [domain] Depot loaded: ID=3, MechanicHours=50

[INFO] [domain] Step 2: Fetching vehicle data...
[INFO] [domain] Successfully fetched 15 vehicles from API
[DEBUG] [domain] Vehicle loaded: TaskID=abc123, DepotID=1, ImpactScore=78, Duration=18h
[DEBUG] [domain] Vehicle loaded: TaskID=def456, DepotID=1, ImpactScore=92, Duration=15h

[INFO] [domain] Step 3: Analyzing vehicle statistics...
[INFO] [domain] Vehicle statistics: 15 total vehicles across 3 depots

[INFO] [domain] Step 5: Validating scheduling inputs...
[DEBUG] [utils] Knapsack validation passed

[INFO] [domain] Step 6: Solving vehicle maintenance optimization problem...
[INFO] [utils] Solving multi-depot knapsack: 15 items, 3 depots
[INFO] [utils] Solving knapsack for depot 1 (capacity=60h)
[DEBUG] [utils] Depot 1 has 5 items
[INFO] [utils] Starting 0/1 Knapsack solver: 5 items, capacity=60h
[DEBUG] [utils] Processing item 1: abc123, weight=18h, value=78
[INFO] [utils] DP table computation completed
[DEBUG] [utils] Selected item: abc123, impact=78, duration=18h
[INFO] [utils] Knapsack solution found: 3 items, totalValue=245, totalWeight=45h, efficiency=544.44%
[INFO] [utils] Depot 1 solution: 3/5 items selected, score=245, hours=45/60

[INFO] [domain] Step 7: Building final schedule...
[INFO] [controller] Depot 1 scheduled: 3 vehicles, impact=245, hours=45/60, utilization=75.00%
[INFO] [controller] Schedule summary: 9/15 vehicles selected (60.00%), total impact=645, utilization=80.00%

[INFO] [domain] === SCHEDULER COMPLETED in 523ms ===
```

---

## Key Features

### ✅ Authenticated API Integration
- Bearer token from credentials
- Proper headers for authentication
- Error handling for API failures

### ✅ Comprehensive Logging
- Every API call logged
- Algorithm steps documented
- Performance metrics tracked
- Error context included

### ✅ Robust Error Handling
- Input validation
- API failure recovery
- Fallback to console logging if needed
- Graceful error messages

### ✅ Performance Optimization
- Efficient knapsack implementation
- Caching of API responses
- Utilization rate calculations
- Efficiency metrics

---

## Testing Commands

### Run the Full Scheduler
```bash
node scheduler.js
```

### Run in Development Mode
```bash
LOG_DEV_MODE=true node scheduler.js
```

### Run with Debug Output
```bash
DEBUG=* node scheduler.js
```

### Run with Verbose Logging
```bash
LOG_DEBUG=true node scheduler.js
```

---

## Performance Metrics

The scheduler logs these metrics:

1. **Execution Time**: Total time to run algorithm
2. **Utilization Rate**: Hours used / Hours available (per depot)
3. **Selection Rate**: Vehicles selected / Total vehicles
4. **Efficiency**: Impact score per hour
5. **Depot Breakdown**: Per-depot statistics

---

## Troubleshooting

### Issue: "No depots available"
**Solution**: Check that the test server API is accessible and has depot data

### Issue: "Invalid vehicle response format"
**Solution**: Verify API response includes `vehicles` array

### Issue: "Knapsack validation failed"
**Solution**: Check that vehicles have valid `ServiceDurationHours` and `OperationalImpactScore`

### Issue: "Token expired"
**Solution**: Update token in `config/credentials.js`

---

## Next Steps

1. ✅ Run: `node scheduler.js`
2. ✅ Review logs to understand the algorithm
3. ✅ Check the response format
4. ✅ Integrate into your API framework (Express, Fastify, etc.)
5. ✅ Monitor logs on test server dashboard

---

## Summary

This Vehicle Maintenance Scheduler:
- ✅ Fetches real depot and vehicle data
- ✅ Solves optimal selection using 0/1 Knapsack
- ✅ Maximizes operational impact
- ✅ Respects mechanic hour constraints
- ✅ Logs every operation with authentication
- ✅ Returns detailed scheduling results

**Ready to use! Run: `node scheduler.js`**
