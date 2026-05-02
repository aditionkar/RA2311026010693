const { Log } = require("../logging_middleware/logger");
const SchedulerController = require("./controllers/schedulerController");

class SchedulerApplication {
  constructor(port = process.env.API_PORT || 3000) {
    this.port = port;
    this.controller = new SchedulerController();
  }

  async initialize() {
    try {
      await Log(
        "backend",
        "info",
        "domain",
        "=== Vehicle Maintenance Scheduler Starting ==="
      );

      await Log(
        "backend",
        "info",
        "config",
        `Initializing scheduler application on port ${this.port}`
      );

      await Log(
        "backend",
        "info",
        "domain",
        "Application initialized successfully"
      );
    } catch (error) {
      await Log(
        "backend",
        "fatal",
        "domain",
        `Application initialization failed: ${error.message}`
      );
      throw error;
    }
  }

  async handleScheduleRequest() {
    try {
      await Log("backend", "info", "controller", "Processing schedule request");

      const response = await this.controller.schedule();

      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Schedule request error: ${error.message}`
      );

      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async handleStatsRequest() {
    try {
      const response = await this.controller.getStatistics();
      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Stats request error: ${error.message}`
      );

      return {
        success: false,
        error: error.message,
      };
    }
  }

  async handleOptimizeRequest() {
    try {
      const response = await this.controller.optimize();
      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Optimize request error: ${error.message}`
      );

      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  async handleHealthRequest() {
    try {
      const response = await this.controller.health();
      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Health request error: ${error.message}`
      );

      return {
        success: false,
        status: "error",
        error: error.message,
      };
    }
  }

  async runDemo() {
    try {
      await Log(
        "backend",
        "info",
        "domain",
        "=== START DEMO ==="
      );

      await Log(
        "backend",
        "info",
        "domain",
        "Endpoint 1: GET /schedule"
      );
      const scheduleResult = await this.handleScheduleRequest();

      if (scheduleResult.success) {
        const summary = scheduleResult.data.summary;
        await Log(
          "backend",
          "info",
          "domain",
          `Result: ${summary.totalVehiclesSelected}/${summary.totalVehiclesAvailable} vehicles selected, impact=${summary.totalImpactScore}, utilization=${summary.overallUtilization}%`
        );
      }

      await Log(
        "backend",
        "info",
        "domain",
        "Endpoint 2: GET /schedule/stats"
      );
      const statsResult = await this.handleStatsRequest();

      if (statsResult.success) {
        await Log(
          "backend",
          "info",
          "domain",
          `Stats: ${statsResult.data.totalVehiclesSelected} vehicles, ${statsResult.data.totalDepots} depots`
        );
      }

      await Log(
        "backend",
        "info",
        "domain",
        "Endpoint 3: GET /schedule/health"
      );
      const healthResult = await this.handleHealthRequest();

      if (healthResult.success) {
        await Log(
          "backend",
          "info",
          "domain",
          `Health: ${healthResult.status}`
        );
      }

      await Log(
        "backend",
        "info",
        "domain",
        "=== END DEMO ==="
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Demo error: ${error.message}`
      );
    }
  }

  async shutdown() {
    try {
      await Log("backend", "info", "domain", "Application shutdown initiated");

      await Log("backend", "info", "domain", "Application shutdown completed successfully");
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error during shutdown: ${error.message}`
      );
    }
  }
}

async function main() {
  const app = new SchedulerApplication();

  try {
    await app.initialize();

    await app.runDemo();

    await app.shutdown();
  } catch (error) {
    await Log(
      "backend",
      "fatal",
      "domain",
      `Application fatal error: ${error.message}`
    );
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = SchedulerApplication;
