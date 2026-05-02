const { Log } = require("../../logging_middleware/logger");

class Config {
  constructor() {
    this.config = {};
  }

  async loadConfig() {
    try {
      await Log("backend", "info", "config", "Loading application configuration");

      this.config = {
        api: {
          port: process.env.API_PORT || 3000,
          host: process.env.API_HOST || "localhost",
          timeout: 30000,
        },
        database: {
          host: process.env.DB_HOST || "localhost",
          port: process.env.DB_PORT || 5432,
          name: process.env.DB_NAME || "maintenance_db",
        },
        cache: {
          ttl: process.env.CACHE_TTL || 3600,
          enabled: process.env.CACHE_ENABLED !== "false",
        },
        logging: {
          endpoint: process.env.API_ENDPOINT,
          level: process.env.LOG_LEVEL || "info",
        },
        auth: {
          secret: process.env.AUTH_SECRET || "default-secret-key",
          tokenExpiry: 3600,
        },
      };

      await Log(
        "backend",
        "info",
        "config",
        `Configuration loaded successfully. API running on ${this.config.api.host}:${this.config.api.port}`
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "config",
        `Failed to load configuration: ${error.message}`
      );
      throw error;
    }
  }

  async get(path, defaultValue = null) {
    try {
      const keys = path.split(".");
      let value = this.config;

      for (const key of keys) {
        if (value && typeof value === "object" && key in value) {
          value = value[key];
        } else {
          await Log(
            "backend",
            "warn",
            "config",
            `Configuration key not found: ${path}. Using default value.`
          );
          return defaultValue;
        }
      }

      await Log(
        "backend",
        "debug",
        "config",
        `Retrieved configuration: ${path}`
      );

      return value;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "config",
        `Error retrieving config at path '${path}': ${error.message}`
      );
      return defaultValue;
    }
  }

  async set(path, value) {
    try {
      await Log(
        "backend",
        "info",
        "config",
        `Updating configuration: ${path}`
      );

      const keys = path.split(".");
      const lastKey = keys.pop();
      let obj = this.config;

      for (const key of keys) {
        if (!(key in obj) || typeof obj[key] !== "object") {
          obj[key] = {};
        }
        obj = obj[key];
      }

      obj[lastKey] = value;

      await Log(
        "backend",
        "info",
        "config",
        `Configuration updated: ${path} = ${JSON.stringify(value)}`
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "config",
        `Failed to set config at path '${path}': ${error.message}`
      );
      throw error;
    }
  }

  async validate() {
    try {
      await Log("backend", "info", "config", "Validating configuration");

      let isValid = true;
      const requiredFields = [
        "api.port",
        "database.host",
        "logging.endpoint",
        "auth.secret",
      ];

      for (const field of requiredFields) {
        const value = await this.get(field);
        if (!value) {
          await Log(
            "backend",
            "error",
            "config",
            `Missing required configuration field: ${field}`
          );
          isValid = false;
        }
      }

      if (isValid) {
        await Log("backend", "info", "config", "Configuration validation successful");
      } else {
        await Log(
          "backend",
          "error",
          "config",
          "Configuration validation failed: missing required fields"
        );
      }

      return isValid;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "config",
        `Configuration validation error: ${error.message}`
      );
      throw error;
    }
  }

  async getAll() {
    try {
      await Log("backend", "debug", "config", "Retrieving full configuration");

      const masked = JSON.parse(JSON.stringify(this.config));
      if (masked.auth && masked.auth.secret) {
        masked.auth.secret = "***MASKED***";
      }

      return masked;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "config",
        `Error retrieving full configuration: ${error.message}`
      );
      throw error;
    }
  }
}

module.exports = new Config();
