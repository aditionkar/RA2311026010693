

const VALID_STACKS = ["backend", "frontend"];
const VALID_LEVELS = ["debug", "info", "warn", "error", "fatal"];

const VALID_PACKAGES_BY_STACK = {
  backend: ["cache", "controller", "cron_job", "db", "domain", "auth", "config", "middleware", "utils"],
  frontend: ["api", "component", "hook", "page", "state", "style", "auth", "config", "middleware", "utils"],
};

async function Log(stack, level, packageName, message) {
  if (!stack || !VALID_STACKS.includes(stack)) {
    console.error(`Logger validation error: Invalid stack: "${stack}". Must be one of: ${VALID_STACKS.join(", ")}`);
    return { success: false, error: "Invalid stack", logID: null };
  }

  if (!level || !VALID_LEVELS.includes(level)) {
    console.error(`Logger validation error: Invalid level: "${level}". Must be one of: ${VALID_LEVELS.join(", ")}`);
    return { success: false, error: "Invalid level", logID: null };
  }

  const validPackagesForStack = VALID_PACKAGES_BY_STACK[stack];
  if (!packageName || !validPackagesForStack.includes(packageName)) {
    console.error(`Logger validation error: Invalid package: "${packageName}" for stack "${stack}".`);
    return { success: false, error: "Invalid package", logID: null };
  }

  if (!message || typeof message !== "string") {
    console.error("Logger validation error: Message must be a non-empty string");
    return { success: false, error: "Invalid message", logID: null };
  }

  const mockLogID = `dev_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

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
  const logEntry = `[${timestamp}] [${level.toUpperCase()}] [${packageName}] ${message}`;

  console.log(`${color}${logEntry}${reset}`);

  return {
    success: true,
    logID: mockLogID,
    message: "log created successfully (mock)",
    error: null,
  };
}

module.exports = { Log };
