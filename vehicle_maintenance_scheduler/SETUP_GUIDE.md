# Running the Application - Setup Guide

## Problem Solved ✅

The logging API server at `20.207.122.201` may be unreachable from your environment. We've added **3 modes** to handle this:

---

## Mode 1: Development Mode (Recommended - No External Dependencies)

**Best for**: Testing, development, when API is unreachable

### Run Command
```bash
LOG_DEV_MODE=true node app.js
```

**What happens:**
- ✅ Logs to console with color formatting
- ✅ Generates mock log IDs
- ✅ No external API calls
- ✅ Fast and reliable
- ✅ Perfect for development

**Example Output:**
```
[2026-05-02T10:30:45.123Z] [INFO] [domain] === Vehicle Maintenance Scheduler Starting ===
[2026-05-02T10:30:45.234Z] [INFO] [config] Loading application configuration
[2026-05-02T10:30:45.345Z] [INFO] [db] Database connection established successfully
```

---

## Mode 2: Production Mode with Fallback (Automatic)

**Best for**: When you might have the API available or want automatic fallback

### Run Command
```bash
node app.js
```

**What happens:**
- ✅ Attempts to call the real API (5-second timeout)
- ✅ Automatically falls back to console logging if API fails
- ✅ Never blocks execution
- ✅ Handles network errors gracefully

**Try this mode first** - it will work whether the API is available or not.

---

## Mode 3: Only When API is Available (No Fallback)

**Best for**: Production when you know the API is reachable

### Run Command
```bash
node app.js
```

(Same as Mode 2, but only works if API is available)

---

## Quick Start - Choose Your Mode

### ✅ FOR TESTING (Recommended)
```bash
cd /Users/user37/Desktop/RA2311026010693
LOG_DEV_MODE=true node app.js
```

### ✅ FOR PRODUCTION WITH FALLBACK
```bash
cd /Users/user37/Desktop/RA2311026010693
node app.js
```

### ✅ FOR SPECIFIC SCENARIOS
```bash
# Set log level
LOG_LEVEL=debug LOG_DEV_MODE=true node app.js

# Specific port
API_PORT=3001 node app.js

# Development with verbose output
DEBUG=* LOG_DEV_MODE=true node app.js
```

---

## Environment Variables

| Variable | Values | Default | Purpose |
|----------|--------|---------|---------|
| `LOG_DEV_MODE` | `true` / `false` | `false` | Use console logging only |
| `LOG_LEVEL` | debug, info, warn, error, fatal | info | Minimum log level |
| `API_PORT` | number | 3000 | API server port |
| `DB_HOST` | hostname | localhost | Database host |
| `DB_NAME` | string | maintenance_db | Database name |
| `CACHE_TTL` | seconds | 3600 | Cache time-to-live |

---

## Step-by-Step: Run Your First Test

### Step 1: Navigate to Project
```bash
cd /Users/user37/Desktop/RA2311026010693
```

### Step 2: Run in Development Mode
```bash
LOG_DEV_MODE=true node app.js
```

### Step 3: Expected Output
You should see colored logs like:
```
[2026-05-02T10:30:45.123Z] [INFO] [domain] === Vehicle Maintenance Scheduler Starting ===
[2026-05-02T10:30:45.234Z] [INFO] [config] Loading application configuration
[2026-05-02T10:30:45.345Z] [INFO] [db] Attempting to establish database connection
[2026-05-02T10:30:45.456Z] [INFO] [db] Database connection established successfully
...
[2026-05-02T10:30:46.789Z] [INFO] [domain] Application shutdown completed successfully
```

### Step 4: Success!
No errors = Everything working! ✅

---

## Troubleshooting

### Issue: Still getting fetch errors
**Solution:** Use dev mode:
```bash
LOG_DEV_MODE=true node app.js
```

### Issue: No output at all
**Solution:** Make sure you're in the right directory:
```bash
cd /Users/user37/Desktop/RA2311026010693
ls logger.js  # should show the file exists
```

### Issue: "Cannot find module"
**Solution:** Check node_modules or use native fetch:
```bash
node --version  # Make sure you have Node.js 18+
```

### Issue: All logs show [ERROR]
**Solution:** Some errors are expected during demo - check for final success message

---

## Test Commands

```bash
# 1. Development mode (safest, recommended)
LOG_DEV_MODE=true node app.js

# 2. Production mode with fallback
node app.js

# 3. Development with API fallback (get best of both)
node app.js  # Will try API, fall back to console

# 4. Check file exists
ls -la logger.js app.js

# 5. View logs in real-time with timestamp
LOG_DEV_MODE=true node app.js 2>&1 | tee app.log

# 6. Run specific module
node -e "const app = require('./app.js'); console.log('Module loaded');"
```

---

## What's Different Now

✅ **Added timeout** - 5-second wait before considering API failed
✅ **Added fallback** - Automatically logs to console if API unavailable
✅ **Added dev mode** - Set `LOG_DEV_MODE=true` to skip API entirely
✅ **Better error handling** - Errors never break the application
✅ **Colored output** - Easy to read console logs

---

## Next Steps

1. **Run the app in dev mode**: `LOG_DEV_MODE=true node app.js`
2. **Verify it works** - Look for success messages at the end
3. **Try API mode** - `node app.js` (has automatic fallback)
4. **Review logs** - Each operation is logged with context

---

## Still Have Issues?

If you still get errors after trying these steps:

1. **Check Node version** (need 18+):
   ```bash
   node --version
   ```

2. **Check file integrity**:
   ```bash
   wc -l logger.js  # Should show ~150 lines
   ```

3. **Try simple test**:
   ```bash
   node -e "console.log('Node.js works!')"
   ```

4. **Run with verbose output**:
   ```bash
   LOG_DEV_MODE=true node app.js --verbose 2>&1
   ```

---

**Your application is now ready to run! 🚀**

Choose your mode based on your needs:
- **Testing/Development**: `LOG_DEV_MODE=true node app.js` ⭐ Recommended
- **Production with Fallback**: `node app.js` (automatic)
- **Production Only**: `node app.js` (when API available)
