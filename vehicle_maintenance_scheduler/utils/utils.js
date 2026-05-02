const { Log } = require("../../logging_middleware/logger");

class Utils {
  static async validateEmail(email) {
    try {
      await Log("backend", "debug", "utils", `Validating email format: ${email}`);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const isValid = emailRegex.test(email);
      if (!isValid) {
        await Log("backend", "warn", "utils", `Invalid email format: ${email}`);
      }
      return isValid;
    } catch (error) {
      await Log("backend", "error", "utils", `Email validation error: ${error.message}`);
      throw error;
    }
  }

  static async parseJSON(jsonString) {
    try {
      await Log("backend", "debug", "utils", "Parsing JSON string");
      const parsed = JSON.parse(jsonString);
      await Log("backend", "debug", "utils", "JSON parsed successfully");
      return parsed;
    } catch (error) {
      await Log("backend", "error", "utils", `JSON parsing error: ${error.message}`);
      throw error;
    }
  }

  static async generateId(prefix = "") {
    try {
      const id = `${prefix}${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      await Log("backend", "debug", "utils", `Generated unique ID: ${id}`);
      return id;
    } catch (error) {
      await Log("backend", "error", "utils", `ID generation error: ${error.message}`);
      throw error;
    }
  }

  static async retryOperation(operation, maxAttempts = 3, delayMs = 1000) {
    try {
      let lastError;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          await Log("backend", "debug", "utils", `Attempt ${attempt}/${maxAttempts} to execute operation`);
          const result = await operation();
          await Log("backend", "info", "utils", `Operation succeeded on attempt ${attempt}`);
          return result;
        } catch (error) {
          lastError = error;
          if (attempt < maxAttempts) {
            const backoffDelay = delayMs * Math.pow(2, attempt - 1);
            await Log("backend", "warn", "utils", `Attempt ${attempt} failed. Retrying in ${backoffDelay}ms. Error: ${error.message}`);
            await new Promise((resolve) => setTimeout(resolve, backoffDelay));
          }
        }
      }
      throw lastError;
    } catch (error) {
      await Log("backend", "error", "utils", `Retry operation failed after ${maxAttempts} attempts: ${error.message}`);
      throw error;
    }
  }

  static async measureTime(label, operation) {
    try {
      await Log("backend", "debug", "utils", `Starting time measurement: ${label}`);
      const startTime = Date.now();
      const result = await operation();
      const duration = Date.now() - startTime;
      await Log("backend", "info", "utils", `Operation '${label}' completed in ${duration}ms`);
      return { duration, result };
    } catch (error) {
      await Log("backend", "error", "utils", `Error measuring operation time: ${error.message}`);
      throw error;
    }
  }

  static async deepClone(obj) {
    try {
      await Log("backend", "debug", "utils", "Cloning object");
      const cloned = JSON.parse(JSON.stringify(obj));
      await Log("backend", "debug", "utils", "Object cloned successfully");
      return cloned;
    } catch (error) {
      await Log("backend", "error", "utils", `Error cloning object: ${error.message}`);
      throw error;
    }
  }

  static async formatDate(date) {
    try {
      if (!(date instanceof Date)) {
        await Log("backend", "error", "utils", "Date formatting failed: invalid date object");
        throw new Error("Invalid date object");
      }
      const formatted = date.toISOString();
      await Log("backend", "debug", "utils", `Date formatted: ${formatted}`);
      return formatted;
    } catch (error) {
      await Log("backend", "error", "utils", `Error formatting date: ${error.message}`);
      throw error;
    }
  }

  static async maskSensitiveData(obj, keys = ["password", "token", "secret"]) {
    try {
      await Log("backend", "debug", "utils", `Masking sensitive data for ${keys.length} keys`);
      const masked = JSON.parse(JSON.stringify(obj));
      function maskRecursive(target) {
        for (const key in target) {
          if (keys.includes(key.toLowerCase())) {
            target[key] = "***MASKED***";
          } else if (typeof target[key] === "object" && target[key] !== null) {
            maskRecursive(target[key]);
          }
        }
      }
      maskRecursive(masked);
      await Log("backend", "debug", "utils", "Sensitive data masked successfully");
      return masked;
    } catch (error) {
      await Log("backend", "error", "utils", `Error masking sensitive data: ${error.message}`);
      throw error;
    }
  }
}

module.exports = Utils;
