#!/bin/bash
# Quick Start - Authenticated Logging

echo "=========================================="
echo "Vehicle Maintenance Scheduler"
echo "Authenticated API Setup"
echo "=========================================="
echo ""

# Check if credentials exist
if [ -f "config/credentials.js" ]; then
    echo "✅ Credentials file found: config/credentials.js"
else
    echo "❌ Credentials file not found"
    exit 1
fi

# Check if logger is updated
if grep -q "Authorization" logger.js; then
    echo "✅ Logger is configured for authentication"
else
    echo "❌ Logger not configured for authentication"
    exit 1
fi

echo ""
echo "=========================================="
echo "Quick Commands"
echo "=========================================="
echo ""
echo "1️⃣  Run with Authenticated API:"
echo "   node app.js"
echo ""
echo "2️⃣  Run in Development Mode (console only):"
echo "   LOG_DEV_MODE=true node app.js"
echo ""
echo "3️⃣  Run with Debug Output:"
echo "   DEBUG=* node app.js"
echo ""
echo "4️⃣  View Your Credentials:"
echo "   cat config/credentials.js"
echo ""
echo "=========================================="
echo "Your Information"
echo "=========================================="
echo ""
echo "Email:      ao4909@srmist.edu.in"
echo "Name:       aditi onkar"
echo "Roll No:    ra2311026010693"
echo "API:        http://20.207.122.201/evaluation-service/logs"
echo ""
echo "=========================================="
echo "Ready to start! Run:"
echo "   node app.js"
echo "=========================================="
