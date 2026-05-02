# Running with Authenticated API Access - Quick Guide

## ✅ Your Credentials Are Now Configured!

Your authorization token has been stored securely in `config/credentials.js` and the logger is now configured to make authenticated API calls to the test server.

---

## Quick Start - Run Your Application

### Run with Authenticated API
```bash
cd /Users/user37/Desktop/RA2311026010693
node app.js
```

This will:
- ✅ Use your Bearer token for authentication
- ✅ Make POST calls to `http://20.207.122.201/evaluation-service/logs`
- ✅ Receive real `logID` values from the server
- ✅ Fall back to console if API is temporarily unavailable

---

## What's Configured

### User Information
- **Email**: `ao4909@srmist.edu.in`
- **Name**: `aditi onkar`
- **Roll No**: `ra2311026010693`
- **Access Code**: `QkbpxH`

### Authentication
- **Token Type**: Bearer
- **Client ID**: `82d5091a-8772-4f8b-bc61-6854c9e80064`
- **API Endpoint**: `http://20.207.122.201/evaluation-service/logs`

### Authorization Header
All API calls now include:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Different Run Modes

### Mode 1: Production (Authenticated API) ⭐ Recommended
```bash
node app.js
```
- Uses real API with authentication
- Falls back to console if needed
- Shows colored logs + real log IDs

### Mode 2: Development (Console Only)
```bash
LOG_DEV_MODE=true node app.js
```
- Logs only to console
- No API calls
- Fastest, no network dependency
- Good for testing

### Mode 3: Debug Mode (Verbose)
```bash
DEBUG=* node app.js
```
- Full debug output
- Includes request/response details
- Useful for troubleshooting

### Mode 4: Development Mode with API Fallback
```bash
LOG_DEV_MODE=true DEBUG=* node app.js
```
- Console logging with verbose output
- Useful for development

---

## Expected Output

When you run `node app.js`, you should see:

```
[2026-05-02T10:30:45.123Z] [INFO] [domain] === Vehicle Maintenance Scheduler Starting ===
[2026-05-02T10:30:45.234Z] [INFO] [config] Loading application configuration
[2026-05-02T10:30:45.345Z] [INFO] [db] Attempting to establish database connection: postgres://localhost:5432/maintenance_db
[2026-05-02T10:30:45.456Z] [INFO] [db] Database connection established successfully
[2026-05-02T10:30:45.567Z] [INFO] [domain] Initializing cache service
[2026-05-02T10:30:45.678Z] [INFO] [cache] Cache service initialized with TTL: 3600s
[2026-05-02T10:30:45.789Z] [INFO] [domain] Initializing cron job service
[2026-05-02T10:30:45.890Z] [INFO] [cron_job] Cron job service initialized successfully
...
[SUCCESS] Application started successfully
```

Each log line will generate:
- ✅ Console output (colored)
- ✅ API call to test server
- ✅ Real `logID` from the server

---

## Verify Authentication is Working

### Check Credentials File
```bash
cat config/credentials.js | head -20
```

Should show your email, token, etc.

### Test Single API Call
```bash
# Run in Node console
node
> const logger = require('./logger.js');
> await logger.Log('backend', 'info', 'utils', 'Test log from CLI');
```

---

## API Call Format

Your logs are now sent in this format:

**Request:**
```json
POST http://20.207.122.201/evaluation-service/logs
Headers:
  Content-Type: application/json
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Body:
{
  "stack": "backend",
  "level": "info",
  "package": "controller",
  "message": "Maintenance schedule created with ID: sched_123"
}
```

**Response:**
```json
{
  "logID": "550e8400-e29b-41d4-a716-446655440000",
  "message": "log created successfully"
}
```

---

## Credential Files

### Credentials Location
- **File**: `config/credentials.js`
- **Contains**: Email, token, client ID, API endpoint
- **Secure**: This file should NOT be committed to public repositories

### How It's Used
1. Logger imports credentials on startup
2. Checks if token is valid (not expired)
3. Adds `Authorization: Bearer <token>` header to all API calls
4. Includes credentials in request validation

---

## Test Endpoints

Once running, you can test by:

1. **View Real Logs**: Logs will appear on the test server dashboard
2. **Check Console**: All logs also print locally with timestamps
3. **Monitor Performance**: See how long each operation takes
4. **Verify User**: All logs are tagged with your email and name

---

## Troubleshooting

### Issue: "401 Unauthorized"
**Solution**: Token may have expired. Contact the test server administrator for a new token, then update `config/credentials.js`.

### Issue: "403 Forbidden"
**Solution**: Check that your account has permission for the endpoint. Verify email/clientID match your account.

### Issue: Still not connecting?
**Solution**: Run in dev mode to verify local functionality:
```bash
LOG_DEV_MODE=true node app.js
```

### Issue: Network timeout
**Solution**: The API has a 5-second timeout. If you see timeouts frequently:
```bash
# Increase timeout in logger.js or use dev mode
LOG_DEV_MODE=true node app.js
```

---

## Next Steps

1. ✅ **Run the app**: `node app.js`
2. ✅ **View logs**: Check console output
3. ✅ **Verify API**: Your logs should appear on test server
4. ✅ **Check log IDs**: Each log should have a unique logID
5. ✅ **Monitor performance**: Track operation times

---

## Additional Information

### Token Details
- **Expires**: Fri Jan 01 2026 (Unix: 1777698544)
- **Issued By**: Afford Medical Technologies Private Limited
- **Service**: Evaluation Service
- **Type**: JWT Bearer Token

### User Details
- **Institution**: SRMIST
- **Email**: ao4909@srmist.edu.in
- **Role**: Student/Evaluator

---

## Files Reference

| File | Purpose |
|------|---------|
| `logger.js` | Main logging with auth header |
| `config/credentials.js` | Your authentication credentials |
| `app.js` | Application using authenticated logging |
| `SETUP_GUIDE.md` | Setup instructions (this is updated) |

---

## Summary

✅ Your credentials are configured
✅ Logger includes Bearer token in all API calls
✅ Run `node app.js` to start with authenticated logging
✅ Logs will appear on test server with real logIDs
✅ Falls back to console if API is unavailable
✅ Development mode available with `LOG_DEV_MODE=true`

**You're ready to go! Run this:**
```bash
node app.js
```

Your logs will now be sent to the authenticated test server endpoint! 🚀
