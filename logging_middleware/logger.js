require("dotenv").config({ path: require("path").resolve(__dirname, "../vehicle_maintenance_scheduler/.env") });

const { getAuthorizationHeader, isTokenValid } = require("../vehicle_maintenance_scheduler/config/credentials");

const API_ENDPOINT = process.env.API_ENDPOINT || "http://20.207.122.201/evaluation-service/logs";
const API_TIMEOUT = 5000;
const USE_DEV_MODE = process.env.LOG_DEV_MODE === "true";

let authHeader = null;
try {
  if (isTokenValid()) {
    authHeader = getAuthorizationHeader();
  }
} catch (error) {
  console.warn("Warning: Could not load credentials. API calls may fail without authentication.");
}

const VALID_STACKS = ["backend", "frontend"];

const VALID_LEVELS = ["debug", "info", "warn", "error", "fatal"];

const VALID_PACKAGES_BY_STACK = {
  backend: ["cache", "controller", "cron_job", "db", "domain", "auth", "config", "middleware", "utils"],
  frontend: ["api", "component", "hook", "page", "state", "style", "auth", "config", "middleware", "utils"],
};

function validateLogParams(stack, level, packageName, message) {
  if (!stack || !VALID_STACKS.includes(stack)) {
    return {
      isValid: false,
      error: `Invalid stack: "${stack}". Must be one of: ${VALID_STACKS.join(", ")}`,
    };
  }

  if (!level || !VALID_LEVELS.includes(level)) {
    return {
      isValid: false,
      error: `Invalid level: "${level}". Must be one of: ${VALID_LEVELS.join(", ")}`,
    };
  }

  const validPackagesForStack = VALID_PACKAGES_BY_STACK[stack];
  if (!packageName || !validPackagesForStack.includes(packageName)) {
    return {
      isValid: false,
      error: `Invalid package: "${packageName}" for stack "${stack}". Must be one of: ${validPackagesForStack.join(", ")}`,
    };
  }

  if (!message || typeof message !== "string") {
    return {
      isValid: false,
      error: "Message must be a non-empty string",
    };
  }

  return { isValid: true, error: null };
}

async function Log(stack, level, packageName, message) {
  const validation = validateLogParams(stack, level, packageName, message);
  if (!validation.isValid) {
    console.error("Logger validation error:", validation.error);
    return {
      success: false,
      error: validation.error,
      logID: null,
    };
  }

  if (!isTokenValid()) {
    console.error("Access token has expired");
    return {
      success: false,
      error: "Access token expired",
      logID: null,
    };
  }

  const requestBody = {
    stack,
    level,
    package: packageName,
    message,
  };

  try {
    const response = await fetch(API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": getAuthorizationHeader(),
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      console.error(`HTTP error! status: ${response.status}`);
      return {
        success: false,
        error: `HTTP ${response.status}`,
        logID: null,
      };
    }

    const responseData = await response.json();
    console.log(`[${level.toUpperCase()}] ${packageName}: ${message}`);
    return {
      success: true,
      logID: responseData.logID,
      message: responseData.message,
      error: null,
    };
  } catch (error) {
    console.error("Logging error:", error);
    return {
      success: false,
      error: error.message,
      logID: null,
    };
  }
}

function logToConsole(stack, level, packageName, message) {
  const mockLogID = `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const colorMap = {
    debug: "\x1b[36m",
    info: "\x1b[32m",
    warn: "\x1b[33m",
    error: "\x1b[31m",
    fatal: "\x1b[35m",
  };

  const reset = "\x1b[0m";
  const color = colorMap[level] || reset;
  const timestamp = new Date().toISOString();

  console.log(`${color}[${timestamp}] [${level.toUpperCase()}] [${packageName}] ${message}${reset}`);

  return {
    success: true,
    logID: mockLogID,
    message: "logged to console (API unavailable)",
    error: null,
  };
}

module.exports = { Log };
