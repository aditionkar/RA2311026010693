const { Log } = require("../../logging_middleware/logger");

class MaintenanceController {
  static async createMaintenanceSchedule(data) {
    try {
      await Log(
        "backend",
        "info",
        "controller",
        `Creating maintenance schedule for vehicle: ${data.vehicleId}, service: ${data.serviceType}`
      );

      if (!data.vehicleId || !data.serviceType) {
        await Log(
          "backend",
          "error",
          "controller",
          `Invalid maintenance data: missing vehicleId or serviceType`
        );
        throw new Error("Vehicle ID and service type are required");
      }

      const schedule = {
        id: `sched_${Date.now()}`,
        vehicleId: data.vehicleId,
        serviceType: data.serviceType,
        dueDate: data.dueDate,
        createdAt: new Date(),
        status: "scheduled",
      };

      await Log(
        "backend",
        "info",
        "controller",
        `Maintenance schedule created successfully with ID: ${schedule.id}`
      );

      return schedule;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error creating maintenance schedule: ${error.message}`
      );
      throw error;
    }
  }

  static async getMaintenanceSchedule(scheduleId) {
    try {
      await Log(
        "backend",
        "debug",
        "controller",
        `Fetching maintenance schedule: ${scheduleId}`
      );

      if (!scheduleId) {
        await Log(
          "backend",
          "warn",
          "controller",
          `Attempted to fetch schedule with empty ID`
        );
        throw new Error("Schedule ID is required");
      }

      const schedule = {
        id: scheduleId,
        vehicleId: "VEH_001",
        serviceType: "Oil Change",
        dueDate: "2026-06-01",
        status: "scheduled",
      };

      await Log(
        "backend",
        "debug",
        "controller",
        `Successfully retrieved maintenance schedule: ${scheduleId}`
      );

      return schedule;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error retrieving schedule ${scheduleId}: ${error.message}`
      );
      throw error;
    }
  }

  static async updateScheduleStatus(scheduleId, status) {
    try {
      await Log(
        "backend",
        "info",
        "controller",
        `Updating maintenance schedule ${scheduleId} status to: ${status}`
      );

      const validStatuses = ["pending", "in_progress", "completed", "cancelled"];
      if (!validStatuses.includes(status)) {
        await Log(
          "backend",
          "error",
          "controller",
          `Invalid status update: "${status}". Valid values: ${validStatuses.join(", ")}`
        );
        throw new Error(`Invalid status: ${status}`);
      }

      const updatedSchedule = {
        id: scheduleId,
        status: status,
        updatedAt: new Date(),
      };

      await Log(
        "backend",
        "info",
        "controller",
        `Successfully updated schedule ${scheduleId} to status: ${status}`
      );

      return updatedSchedule;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error updating schedule status: ${error.message}`
      );
      throw error;
    }
  }

  static async deleteMaintenanceSchedule(scheduleId) {
    try {
      await Log(
        "backend",
        "warn",
        "controller",
        `Attempting to delete maintenance schedule: ${scheduleId}`
      );

      if (!scheduleId) {
        await Log(
          "backend",
          "error",
          "controller",
          `Cannot delete schedule: empty schedule ID provided`
        );
        throw new Error("Schedule ID is required");
      }

      await Log(
        "backend",
        "info",
        "controller",
        `Successfully deleted maintenance schedule: ${scheduleId}`
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error deleting schedule: ${error.message}`
      );
      throw error;
    }
  }
}

module.exports = MaintenanceController;
