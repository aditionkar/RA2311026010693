const { Log } = require("../../logging_middleware/logger");
const { getAuthorizationHeader } = require("../config/credentials");

class VehicleService {
  constructor() {
    this.apiEndpoint = process.env.VEHICLE_API_ENDPOINT || "http://20.207.122.201/evaluation-service/vehicles";
    this.vehicles = [];
  }

  async fetchVehicles() {
    try {
      await Log(
        "backend",
        "info",
        "domain",
        `Fetching vehicle data from API: ${this.apiEndpoint}`
      );

      const authHeader = getAuthorizationHeader();

      const response = await fetch(this.apiEndpoint, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": authHeader,
        },
      });

      if (!response.ok) {
        await Log(
          "backend",
          "error",
          "domain",
          `Failed to fetch vehicles: HTTP ${response.status}`
        );
        throw new Error(`HTTP ${response.status}: Failed to fetch vehicles`);
      }

      const data = await response.json();

      if (!data.vehicles || !Array.isArray(data.vehicles)) {
        await Log(
          "backend",
          "error",
          "domain",
          "Invalid response format: vehicles array not found"
        );
        throw new Error("Invalid vehicle response format");
      }

      this.vehicles = data.vehicles;

      await Log(
        "backend",
        "info",
        "domain",
        `Successfully fetched ${this.vehicles.length} vehicles from API`
      );

      for (const vehicle of this.vehicles) {
        await Log(
          "backend",
          "debug",
          "domain",
          `Vehicle loaded: TaskID=${vehicle.TaskID}, DepotID=${vehicle.DepotID}, ImpactScore=${vehicle.OperationalImpactScore}, Duration=${vehicle.ServiceDurationHours}h`
        );
      }

      return this.vehicles;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error fetching vehicles: ${error.message}`
      );
      throw error;
    }
  }

  async getAllVehicles() {
    try {
      if (!this.vehicles || this.vehicles.length === 0) {
        await Log(
          "backend",
          "debug",
          "domain",
          "Vehicle cache is empty, fetching from API"
        );
        return await this.fetchVehicles();
      }

      await Log(
        "backend",
        "debug",
        "domain",
        `Retrieved ${this.vehicles.length} vehicles from cache`
      );

      return this.vehicles;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error getting all vehicles: ${error.message}`
      );
      throw error;
    }
  }

  async getVehiclesByDepot(depotID) {
    try {
      if (!this.vehicles || this.vehicles.length === 0) {
        await Log(
          "backend",
          "debug",
          "domain",
          "Vehicle cache is empty, fetching from API"
        );
        await this.fetchVehicles();
      }

      const depotVehicles = this.vehicles.filter((v) => v.DepotID === depotID);

      await Log(
        "backend",
        "info",
        "domain",
        `Found ${depotVehicles.length} vehicles for depot ${depotID}`
      );

      for (const vehicle of depotVehicles) {
        await Log(
          "backend",
          "debug",
          "domain",
          `Depot ${depotID} vehicle: TaskID=${vehicle.TaskID}, Impact=${vehicle.OperationalImpactScore}, Duration=${vehicle.ServiceDurationHours}h`
        );
      }

      return depotVehicles;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error getting vehicles for depot ${depotID}: ${error.message}`
      );
      throw error;
    }
  }

  async getVehicleByTaskID(taskID) {
    try {
      if (!this.vehicles || this.vehicles.length === 0) {
        await Log(
          "backend",
          "debug",
          "domain",
          "Vehicle cache is empty, fetching from API"
        );
        await this.fetchVehicles();
      }

      const vehicle = this.vehicles.find((v) => v.TaskID === taskID);

      if (!vehicle) {
        await Log(
          "backend",
          "warn",
          "domain",
          `Vehicle with TaskID ${taskID} not found`
        );
        return null;
      }

      await Log(
        "backend",
        "debug",
        "domain",
        `Retrieved vehicle: TaskID=${vehicle.TaskID}, Impact=${vehicle.OperationalImpactScore}`
      );

      return vehicle;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error getting vehicle by TaskID: ${error.message}`
      );
      throw error;
    }
  }

  async clearCache() {
    try {
      await Log("backend", "debug", "domain", "Clearing vehicle cache");
      this.vehicles = [];
      await Log("backend", "debug", "domain", "Vehicle cache cleared successfully");
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error clearing vehicle cache: ${error.message}`
      );
    }
  }

  async getStatistics() {
    try {
      if (!this.vehicles || this.vehicles.length === 0) {
        await Log("backend", "debug", "domain", "No vehicles loaded for statistics");
        return { totalVehicles: 0, depots: [] };
      }

      const depotMap = new Map();

      for (const vehicle of this.vehicles) {
        if (!depotMap.has(vehicle.DepotID)) {
          depotMap.set(vehicle.DepotID, []);
        }
        depotMap.get(vehicle.DepotID).push(vehicle);
      }

      const stats = {
        totalVehicles: this.vehicles.length,
        depots: Array.from(depotMap).map(([depotID, vehicles]) => ({
          depotID,
          vehicleCount: vehicles.length,
          totalImpact: vehicles.reduce((sum, v) => sum + v.OperationalImpactScore, 0),
          totalDuration: vehicles.reduce((sum, v) => sum + v.ServiceDurationHours, 0),
        })),
      };

      await Log(
        "backend",
        "info",
        "domain",
        `Vehicle statistics: ${stats.totalVehicles} total vehicles across ${stats.depots.length} depots`
      );

      return stats;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error getting vehicle statistics: ${error.message}`
      );
      throw error;
    }
  }
}

module.exports = VehicleService;
