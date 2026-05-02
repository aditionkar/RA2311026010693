const { Log } = require("../../logging_middleware/logger");
const SchedulerService = require("../services/schedulerService");

class SchedulerController {
  constructor() {
    this.schedulerService = new SchedulerService();
  }

  async schedule(req, res) {
    try {
      await Log("backend", "info", "controller", "GET /schedule - Received request");

      const schedule = await this.schedulerService.runScheduler();

      const response = {
        success: true,
        data: this.formatScheduleResponse(schedule),
        timestamp: new Date().toISOString(),
      };

      await Log(
        "backend",
        "info",
        "controller",
        `Returning schedule response with ${schedule.totalVehiclesSelected} vehicles selected`
      );

      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Schedule endpoint error: ${error.message}`
      );

      throw error;
    }
  }

  formatScheduleResponse(schedule) {
    try {
      const depots = schedule.depotSchedule.map((depot) => ({
        depotID: depot.depotID,
        selectedTasks: depot.selectedTasks,
        totalImpactScore: depot.totalImpactScore,
        totalHoursUsed: depot.totalHoursUsed,
        availableHours: depot.availableHours,
        hoursRemaining: depot.hoursRemaining,
        utilizationRate: depot.utilizationRate,
        vehicleCount: depot.itemCount,
      }));

      const response = {
        scheduleResults: depots,
        summary: {
          totalVehiclesSelected: schedule.totalVehiclesSelected,
          totalVehiclesAvailable: schedule.totalVehiclesAvailable,
          selectionRate: schedule.selectionRate,
          totalImpactScore: schedule.totalImpactScore,
          totalHoursUsed: schedule.totalHoursUsed,
          overallUtilization: schedule.overallUtilization,
          depotsProcessed: schedule.depotSchedule.length,
        },
      };

      return response;
    } catch (error) {
      throw error;
    }
  }

  async getStatistics(req, res) {
    try {
      await Log("backend", "info", "controller", "GET /schedule/stats - Received request");

      const stats = await this.schedulerService.getScheduleStatistics();

      if (!stats) {
        await Log("backend", "warn", "controller", "No schedule statistics available");
        return {
          success: false,
          error: "No schedule has been computed yet",
        };
      }

      const response = {
        success: true,
        data: stats,
        timestamp: new Date().toISOString(),
      };

      await Log("backend", "info", "controller", "Statistics retrieved successfully");

      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Statistics endpoint error: ${error.message}`
      );

      throw error;
    }
  }

  async getLastSchedule(req, res) {
    try {
      await Log("backend", "info", "controller", "GET /schedule/last - Received request");

      const schedule = await this.schedulerService.getLastSchedule();

      if (!schedule) {
        await Log("backend", "warn", "controller", "No previous schedule available");
        return {
          success: false,
          error: "No schedule has been computed yet",
        };
      }

      const response = {
        success: true,
        data: schedule,
      };

      await Log("backend", "info", "controller", "Last schedule retrieved successfully");

      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Get last schedule error: ${error.message}`
      );

      throw error;
    }
  }

  async optimize(req, res) {
    try {
      await Log("backend", "info", "controller", "GET /schedule/optimize - Received request");

      await this.schedulerService.depotService.clearCache();
      await this.schedulerService.vehicleService.clearCache();

      await Log("backend", "debug", "controller", "Caches cleared for fresh optimization");

      const schedule = await this.schedulerService.runScheduler();

      const response = {
        success: true,
        optimization: this.formatScheduleResponse(schedule),
        timestamp: new Date().toISOString(),
      };

      await Log("backend", "info", "controller", "Optimization completed successfully");

      return response;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Optimization error: ${error.message}`
      );

      throw error;
    }
  }

  async health(req, res) {
    try {
      await Log("backend", "info", "controller", "GET /schedule/health - Health check");

      return {
        success: true,
        status: "healthy",
        service: "scheduler",
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Health check error: ${error.message}`
      );

      return {
        success: false,
        status: "unhealthy",
        error: error.message,
      };
    }
  }
}

module.exports = SchedulerController;
