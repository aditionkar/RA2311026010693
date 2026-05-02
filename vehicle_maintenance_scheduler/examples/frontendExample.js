const LOGGER_API = process.env.API_ENDPOINT || "http://20.207.122.201/evaluation-service/logs";

class FrontendLogger {
  static async Log(level, packageName, message) {
    const logData = { stack: "frontend", level, package: packageName, message };
    try {
      const response = await fetch(LOGGER_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(logData),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result = await response.json();
      console.log(`[${level.toUpperCase()}] ${packageName}: ${message}`);
      return { success: true, logID: result.logID };
    } catch (error) {
      console.error("Logging error:", error);
      return { success: false, error: error.message };
    }
  }
}

class MaintenanceScheduleComponent {
  static async renderSchedule(scheduleId) {
    try {
      await FrontendLogger.Log("info", "component", `Rendering maintenance schedule: ${scheduleId}`);
      const response = await fetch(`/api/schedules/${scheduleId}`);
      if (!response.ok) {
        await FrontendLogger.Log("error", "component", `Failed to fetch schedule ${scheduleId}: HTTP ${response.status}`);
        throw new Error("Failed to fetch schedule");
      }
      const data = await response.json();
      await FrontendLogger.Log("debug", "component", `Schedule data loaded: ${JSON.stringify(data)}`);
      return { id: data.schedule.id, vehicleId: data.schedule.vehicleId, status: data.schedule.status };
    } catch (error) {
      await FrontendLogger.Log("error", "component", `Component render error: ${error.message}`);
      throw error;
    }
  }
}

class UseMaintenanceSchedule {
  static async use(scheduleId) {
    try {
      await FrontendLogger.Log("debug", "hook", `useMaintenanceSchedule hook initialized for schedule: ${scheduleId}`);
      const schedule = await this.fetchSchedule(scheduleId);
      await FrontendLogger.Log("info", "hook", `Schedule hook loaded data successfully`);
      return {
        schedule,
        updateStatus: async (newStatus) => {
          await FrontendLogger.Log("info", "hook", `Updating schedule status to: ${newStatus}`);
          const response = await fetch(`/api/schedules/${scheduleId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus }),
          });
          if (response.ok) {
            await FrontendLogger.Log("info", "hook", `Schedule status updated successfully`);
          }
        },
      };
    } catch (error) {
      await FrontendLogger.Log("error", "hook", `Hook error: ${error.message}`);
      throw error;
    }
  }

  static async fetchSchedule(scheduleId) {
    return { id: scheduleId, vehicleId: "VEH_001", status: "scheduled" };
  }
}

class MaintenanceAPI {
  static async createSchedule(scheduleData) {
    try {
      await FrontendLogger.Log("info", "api", `Creating maintenance schedule for vehicle: ${scheduleData.vehicleId}`);
      const response = await fetch("/api/schedules", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(scheduleData) });
      if (!response.ok) { await FrontendLogger.Log("error", "api", `Create schedule failed: HTTP ${response.status}`); throw new Error("Failed to create schedule"); }
      const data = await response.json();
      await FrontendLogger.Log("info", "api", `Schedule created successfully: ${data.schedule.id}`);
      return data.schedule;
    } catch (error) { await FrontendLogger.Log("error", "api", `API error creating schedule: ${error.message}`); throw error; }
  }

  static async getSchedule(scheduleId) {
    try {
      await FrontendLogger.Log("debug", "api", `Fetching schedule: ${scheduleId}`);
      const response = await fetch(`/api/schedules/${scheduleId}`);
      if (!response.ok) throw new Error("Failed to fetch schedule");
      const data = await response.json();
      await FrontendLogger.Log("debug", "api", `Schedule fetched successfully`);
      return data.schedule;
    } catch (error) { await FrontendLogger.Log("error", "api", `API error fetching schedule: ${error.message}`); throw error; }
  }

  static async updateSchedule(scheduleId, updates) {
    try {
      await FrontendLogger.Log("info", "api", `Updating schedule ${scheduleId}`);
      const response = await fetch(`/api/schedules/${scheduleId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates) });
      if (!response.ok) throw new Error("Failed to update schedule");
      const data = await response.json();
      await FrontendLogger.Log("info", "api", `Schedule updated successfully`);
      return data.schedule;
    } catch (error) { await FrontendLogger.Log("error", "api", `API error updating schedule: ${error.message}`); throw error; }
  }

  static async deleteSchedule(scheduleId) {
    try {
      await FrontendLogger.Log("warn", "api", `Deleting schedule: ${scheduleId}`);
      const response = await fetch(`/api/schedules/${scheduleId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete schedule");
      await FrontendLogger.Log("info", "api", `Schedule deleted successfully`);
    } catch (error) { await FrontendLogger.Log("error", "api", `API error deleting schedule: ${error.message}`); throw error; }
  }
}

class MaintenanceState {
  constructor() { this.schedules = []; this.currentUser = null; }

  async setSchedules(schedules) {
    try {
      await FrontendLogger.Log("debug", "state", `Setting schedules in state: ${schedules.length} items`);
      this.schedules = schedules;
      await FrontendLogger.Log("info", "state", `State updated with ${schedules.length} schedules`);
    } catch (error) { await FrontendLogger.Log("error", "state", `Error updating schedules: ${error.message}`); }
  }

  async updateSchedule(scheduleId, updates) {
    try {
      await FrontendLogger.Log("debug", "state", `Updating schedule in state: ${scheduleId}`);
      const index = this.schedules.findIndex((s) => s.id === scheduleId);
      if (index === -1) { await FrontendLogger.Log("warn", "state", `Schedule not found in state: ${scheduleId}`); return; }
      this.schedules[index] = { ...this.schedules[index], ...updates };
      await FrontendLogger.Log("info", "state", `Schedule ${scheduleId} updated in state`);
    } catch (error) { await FrontendLogger.Log("error", "state", `Error updating schedule: ${error.message}`); }
  }

  async removeSchedule(scheduleId) {
    try {
      await FrontendLogger.Log("warn", "state", `Removing schedule from state: ${scheduleId}`);
      this.schedules = this.schedules.filter((s) => s.id !== scheduleId);
      await FrontendLogger.Log("info", "state", `Schedule ${scheduleId} removed from state`);
    } catch (error) { await FrontendLogger.Log("error", "state", `Error removing schedule: ${error.message}`); }
  }

  async setCurrentUser(user) {
    try {
      await FrontendLogger.Log("info", "state", `Setting current user in state: ${user?.email}`);
      this.currentUser = user;
    } catch (error) { await FrontendLogger.Log("error", "state", `Error setting user: ${error.message}`); }
  }
}

class AuthService {
  static async login(email, password) {
    try {
      await FrontendLogger.Log("info", "auth", `Login attempt for: ${email}`);
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      if (!response.ok) { await FrontendLogger.Log("warn", "auth", `Login failed: HTTP ${response.status}`); throw new Error("Login failed"); }
      const data = await response.json();
      await FrontendLogger.Log("info", "auth", `Login successful for: ${email}`);
      return data;
    } catch (error) { await FrontendLogger.Log("error", "auth", `Login error: ${error.message}`); throw error; }
  }

  static async logout() {
    try {
      await FrontendLogger.Log("info", "auth", "Logout initiated");
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (response.ok) await FrontendLogger.Log("info", "auth", "Logout successful");
    } catch (error) { await FrontendLogger.Log("error", "auth", `Logout error: ${error.message}`); }
  }
}

async function demonstrateFrontendLogging() {
  console.log("=== Frontend Logging Example ===\n");
  console.log("1. Component Example:");
  await MaintenanceScheduleComponent.renderSchedule("sched_123");
  console.log("\n2. API Service Example:");
  await MaintenanceAPI.getSchedule("sched_123");
  console.log("\n3. State Management Example:");
  const state = new MaintenanceState();
  await state.setSchedules([{ id: "sched_1", vehicleId: "VEH_001", status: "scheduled" }]);
  console.log("\n4. Authentication Example:");
  await AuthService.logout();
  console.log("\n=== Frontend Logging Examples Complete ===");
}

module.exports = { FrontendLogger, MaintenanceScheduleComponent, UseMaintenanceSchedule, MaintenanceAPI, MaintenanceState, AuthService };

if (require.main === module) {
  demonstrateFrontendLogging();
}
