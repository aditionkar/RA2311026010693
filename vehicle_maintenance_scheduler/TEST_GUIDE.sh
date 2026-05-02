#!/bin/bash

# Vehicle Maintenance Scheduler - Quick Testing Guide
# This script provides commands to test the scheduler

echo "=========================================="
echo "Vehicle Maintenance Scheduler"
echo "Testing Guide"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print section headers
print_section() {
  echo -e "${BLUE}$1${NC}"
  echo "---"
}

# Function to print commands
print_command() {
  echo -e "${YELLOW}$1${NC}"
}

# Section 1: Quick Start
print_section "1️⃣  QUICK START - Run the Scheduler"
echo "Execute the complete scheduler with all demos:"
echo ""
print_command "node scheduler.js"
echo ""
echo "Expected: Scheduler runs, fetches data, solves knapsack, shows results"
echo ""

# Section 2: Development Mode
print_section "2️⃣  DEVELOPMENT MODE - Console Logging Only"
echo "Run scheduler without making API calls:"
echo ""
print_command "LOG_DEV_MODE=true node scheduler.js"
echo ""
echo "Expected: Same output but logs to console only (no API calls)"
echo ""

# Section 3: Debug Mode
print_section "3️⃣  DEBUG MODE - Verbose Output"
echo "Run with full debug information:"
echo ""
print_command "DEBUG=* node scheduler.js"
echo ""
echo "Expected: Detailed debug logging throughout execution"
echo ""

# Section 4: File Verification
print_section "4️⃣  FILE VERIFICATION - Check Project Structure"
echo ""
print_command "ls -la scheduler.js logger.js config/credentials.js"
echo ""
print_command "ls -la controllers/schedulerController.js"
echo ""
print_command "ls -la services/depotService.js services/vehicleService.js services/schedulerService.js"
echo ""
print_command "ls -la utils/knapsackSolver.js"
echo ""
echo "All files should exist and show timestamps"
echo ""

# Section 5: Credentials Check
print_section "5️⃣  CREDENTIALS VERIFICATION - Ensure Auth is Configured"
echo ""
print_command "grep -n 'accessToken\\|clientID' config/credentials.js | head -5"
echo ""
echo "Expected: Shows your token and client ID"
echo ""

# Section 6: Logger Check
print_section "6️⃣  LOGGER VERIFICATION - Ensure Auth Headers Configured"
echo ""
print_command "grep -n 'Authorization' logger.js"
echo ""
echo "Expected: Shows Authorization header setup"
echo ""

# Section 7: API Connectivity
print_section "7️⃣  API TEST - Check API Endpoints"
echo ""
echo "Test Depot API:"
print_command "curl -H 'Authorization: Bearer [YOUR_TOKEN]' http://20.207.122.201/evaluation-service/depots"
echo ""
echo "Test Vehicle API:"
print_command "curl -H 'Authorization: Bearer [YOUR_TOKEN]' http://20.207.122.201/evaluation-service/vehicles"
echo ""

# Section 8: Expected Results
print_section "8️⃣  EXPECTED RESULTS - What Should Happen"
echo ""
echo "✅ Depots fetched from API"
echo "  Example: ID=1, MechanicHours=60"
echo ""
echo "✅ Vehicles fetched from API"
echo "  Example: TaskID=uuid, DepotID=1, Impact=78, Duration=18h"
echo ""
echo "✅ Algorithm runs 0/1 Knapsack"
echo "  Output: Selected X vehicles, Impact=Y, Hours=Z/Max"
echo ""
echo "✅ All operations logged"
echo "  Logs appear on test server and in console"
echo ""

# Section 9: Sample Response
print_section "9️⃣  SAMPLE RESPONSE FORMAT"
echo ""
echo "Response structure:"
echo ""
cat << 'EOF'
{
  "success": true,
  "data": {
    "scheduleResults": [
      {
        "depotID": 1,
        "selectedTasks": ["task-id-1", "task-id-2"],
        "totalImpactScore": 145,
        "totalHoursUsed": 30,
        "availableHours": 60,
        "utilizationRate": 50.00,
        "vehicleCount": 2
      }
    ],
    "summary": {
      "totalVehiclesSelected": 5,
      "totalVehiclesAvailable": 12,
      "selectionRate": 41.67,
      "totalImpactScore": 320,
      "overallUtilization": 80.00
    }
  }
}
EOF
echo ""

# Section 10: Troubleshooting
print_section "🔟 TROUBLESHOOTING - Common Issues"
echo ""
echo "❌ \"fetch failed\""
echo "   Solution: Check token in config/credentials.js"
echo "   OR use: LOG_DEV_MODE=true node scheduler.js"
echo ""
echo "❌ \"Invalid response format\""
echo "   Solution: Verify API returns depots/vehicles arrays"
echo "   Test: curl -H 'Authorization: Bearer TOKEN' http://20.207.122.201/evaluation-service/depots"
echo ""
echo "❌ \"Module not found\""
echo "   Solution: Ensure all files are created"
echo "   Check: ls -la services/depotService.js"
echo ""
echo "❌ \"No output\""
echo "   Solution: Check that Node.js is executable"
echo "   Test: node --version (should show v18+)"
echo ""

# Section 11: File Locations
print_section "📁 FILE LOCATIONS"
echo ""
echo "Main Scheduler:"
echo "  /Users/user37/Desktop/RA2311026010693/scheduler.js"
echo ""
echo "Services:"
echo "  /Users/user37/Desktop/RA2311026010693/services/depotService.js"
echo "  /Users/user37/Desktop/RA2311026010693/services/vehicleService.js"
echo "  /Users/user37/Desktop/RA2311026010693/services/schedulerService.js"
echo ""
echo "Controllers:"
echo "  /Users/user37/Desktop/RA2311026010693/controllers/schedulerController.js"
echo ""
echo "Utils:"
echo "  /Users/user37/Desktop/RA2311026010693/utils/knapsackSolver.js"
echo ""
echo "Config:"
echo "  /Users/user37/Desktop/RA2311026010693/config/credentials.js"
echo ""

# Section 12: Next Steps
print_section "✨ NEXT STEPS"
echo ""
echo "1. cd /Users/user37/Desktop/RA2311026010693"
echo ""
echo "2. Run scheduler:"
echo "   node scheduler.js"
echo ""
echo "3. Watch logs for:"
echo "   ✅ Depots fetched"
echo "   ✅ Vehicles fetched"
echo "   ✅ Algorithm execution"
echo "   ✅ Final results"
echo ""
echo "4. Check test server for logged events"
echo ""

echo "=========================================="
echo "Ready to test! Run:"
echo ""
print_command "node scheduler.js"
echo ""
echo "=========================================="
