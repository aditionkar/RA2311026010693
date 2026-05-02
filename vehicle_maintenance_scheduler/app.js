const { Log } = require("../logging_middleware/logger");
const MaintenanceController = require("./controllers/maintenanceController");
const DatabaseService = require("./services/databaseService");
const CacheService = require("./services/cacheService");
const CronJobService = require("./services/cronJobService");
const AuthMiddleware = require("./middleware/authMiddleware");
const Config = require("./config/config");
const Utils = require("./utils/utils");

class Application {
  constructor() {
    this.db = null;
    this.cache = null;
    this.cron = null;
  }

  async initialize() {
    try {
      await Log("backend", "info", "domain", "=== Vehicle Maintenance Scheduler Starting ===");

      await Config.loadConfig();
      const isConfigValid = await Config.validate();

      if (!isConfigValid) {
        await Log("backend", "fatal", "config", "Configuration validation failed. Aborting startup.");
        throw new Error("Invalid configuration");
      }

      await Log("backend", "info", "domain", "Initializing database service");
      this.db = new DatabaseService(process.env.DB_CONNECTION_STRING || "postgres://localhost:5432/maintenance_db");
      await this.db.connect();

      await Log("backend", "info", "domain", "Initializing cache service");
      this.cache = await CacheService.create(3600);

      await Log("backend", "info", "domain", "Initializing cron job service");
      this.cron = new CronJobService();
      await this.cron.initialize();

      await this.setupScheduledTasks();

      await Log("backend", "info", "domain", "Application initialized successfully");
    } catch (error) {
      await Log("backend", "fatal", "domain", `Application initialization failed: ${error.message}`);
      throw error;
    }
  }

  async setupScheduledTasks() {
    try {
      await Log("backend", "info", "domain", "Setting up scheduled maintenance tasks");

      await this.cron.scheduleJob("daily-maintenance-check", "0 0 * * *", async () => {
        await Log("backend", "info", "cron_job", "Running daily maintenance check");
      });

      await this.cron.scheduleJob("weekly-report", "0 0 * * 0", async () => {
        await Log("backend", "info", "cron_job", "Generating weekly maintenance report");
      });

      await this.cron.scheduleJob("cache-cleanup", "0 2 * * *", async () => {
        await Log("backend", "info", "cron_job", "Running cache cleanup");
        await this.cache.clear();
      });

      await Log("backend", "info", "domain", "Scheduled tasks setup completed");
    } catch (error) {
      await Log("backend", "error", "domain", `Failed to setup scheduled tasks: ${error.message}`);
      throw error;
    }
  }

  async demonstrateWorkflow() {
    try {
      await Log("backend", "info", "domain", "=== Starting Workflow Demonstration ===");

      await Log("backend", "info", "domain", "Step 1: User Authentication");
      const loginResult = await AuthMiddleware.login("user@example.com", "password123");
      await Log("backend", "info", "middleware", `User logged in successfully with token`);

      await Log("backend", "info", "domain", "Step 2: Authorization Check");
      const isAuthorized = await AuthMiddleware.authorize(
        loginResult.user.userId,
        "maintenance-schedule",
        "write"
      );

      if (!isAuthorized) {
        throw new Error("User not authorized");
      }

      await Log("backend", "info", "domain", "Step 3: Creating Maintenance Schedule");
      const maintenanceData = {
        vehicleId: "VEH_123",
        serviceType: "Regular Oil Change",
        dueDate: "2026-06-15",
      };

      const newSchedule = await MaintenanceController.createMaintenanceSchedule(maintenanceData);

      await Log("backend", "info", "domain", "Step 4: Caching Schedule Data");
      const cacheKey = `schedule_${newSchedule.id}`;
      await this.cache.set(cacheKey, newSchedule, 3600);

      await Log("backend", "info", "domain", "Step 5: Persisting to Database");
      const dbRecord = await this.db.insert("maintenance_schedules", {
        vehicleId: maintenanceData.vehicleId,
        serviceType: maintenanceData.serviceType,
        dueDate: maintenanceData.dueDate,
        status: "scheduled",
      });

      await Log("backend", "info", "domain", "Step 6: Retrieving from Cache");
      const cachedSchedule = await this.cache.get(cacheKey);
      if (cachedSchedule) {
        await Log("backend", "info", "middleware", "Data retrieved from cache successfully");
      }

      await Log("backend", "info", "domain", "Step 7: Utility Operations");
      const uniqueId = await Utils.generateId("maintenance_");
      await Log("backend", "info", "utils", `Generated unique ID: ${uniqueId}`);

      await Log("backend", "info", "domain", "Step 8: Updating Schedule Status");
      const updatedSchedule = await MaintenanceController.updateScheduleStatus(
        newSchedule.id,
        "in_progress"
      );

      await Log("backend", "info", "domain", "Step 9: Performance Measurement");
      const { duration } = await Utils.measureTime("workflow-test", async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
      });

      await Log("backend", "info", "domain", `=== Workflow Demonstration Completed Successfully ===`);
    } catch (error) {
      await Log("backend", "error", "domain", `Workflow demonstration failed: ${error.message}`);
      throw error;
    }
  }

  async shutdown() {
    try {
      await Log("backend", "info", "domain", "Application shutdown initiated");

      if (this.cron) {
        await this.cron.stop();
      }

      if (this.db) {
        await this.db.disconnect();
      }

      if (this.cache) {
        await this.cache.clear();
      }

      await Log("backend", "info", "domain", "Application shutdown completed successfully");
    } catch (error) {
      await Log("backend", "error", "domain", `Error during shutdown: ${error.message}`);
    }
  }

  async getStatus() {
    try {
      await Log("backend", "debug", "domain", "Fetching application status");

      const status = {
        timestamp: new Date(),
        database: {
          connected: this.db?.isConnected || false,
        },
        cron: {
          running: this.cron?.isRunning || false,
          jobCount: this.cron?.jobs?.size || 0,
        },
      };

      if (this.cache) {
        const cacheStats = await this.cache.getStats();
        status.cache = cacheStats;
      }

      await Log("backend", "debug", "domain", "Application status retrieved");

      return status;
    } catch (error) {
      await Log("backend", "error", "domain", `Error getting application status: ${error.message}`);
      throw error;
    }
  }
}

async function main() {
  const app = new Application();

  try {
    await app.initialize();

    await app.demonstrateWorkflow();

    const status = await app.getStatus();
    console.log("\n=== Application Status ===");
    console.log(JSON.stringify(status, null, 2));

    await app.shutdown();
  } catch (error) {
    console.error("Fatal error:", error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = Application;
