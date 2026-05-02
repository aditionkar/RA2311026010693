const { Log } = require("../../logging_middleware/logger");
const { getAuthorizationHeader } = require("../config/credentials");

class DepotService {
  constructor() {
    this.apiEndpoint = process.env.DEPOT_API_ENDPOINT || "http://20.207.122.201/evaluation-service/depots";
    this.depots = [];
  }

  async fetchDepots() {
    try {
      await Log(
        "backend",
        "info",
        "domain",
        `Fetching depot data from API: ${this.apiEndpoint}`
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
          `Failed to fetch depots: HTTP ${response.status}`
        );
        throw new Error(`HTTP ${response.status}: Failed to fetch depots`);
      }

      const data = await response.json();

      if (!data.depots || !Array.isArray(data.depots)) {
        await Log(
          "backend",
          "error",
          "domain",
          "Invalid response format: depots array not found"
        );
        throw new Error("Invalid depot response format");
      }

      this.depots = data.depots;

      await Log(
        "backend",
        "info",
        "domain",
        `Successfully fetched ${this.depots.length} depots from API`
      );

      for (const depot of this.depots) {
        await Log(
          "backend",
          "debug",
          "domain",
          `Depot loaded: ID=${depot.ID}, MechanicHours=${depot.MechanicHours}`
        );
      }

      return this.depots;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error fetching depots: ${error.message}`
      );
      throw error;
    }
  }

  async getDepotByID(depotID) {
    try {
      if (!this.depots || this.depots.length === 0) {
        await Log(
          "backend",
          "warn",
          "domain",
          `Depot list is empty. Attempting to fetch depots.`
        );
        await this.fetchDepots();
      }

      const depot = this.depots.find((d) => d.ID === depotID);

      if (!depot) {
        await Log(
          "backend",
          "warn",
          "domain",
          `Depot with ID ${depotID} not found`
        );
        return null;
      }

      await Log(
        "backend",
        "debug",
        "domain",
        `Retrieved depot: ID=${depot.ID}, MechanicHours=${depot.MechanicHours}`
      );

      return depot;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error getting depot by ID: ${error.message}`
      );
      throw error;
    }
  }

  async getAllDepots() {
    try {
      if (!this.depots || this.depots.length === 0) {
        await Log(
          "backend",
          "debug",
          "domain",
          "Depot cache is empty, fetching from API"
        );
        return await this.fetchDepots();
      }

      await Log(
        "backend",
        "debug",
        "domain",
        `Retrieved ${this.depots.length} depots from cache`
      );

      return this.depots;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error getting all depots: ${error.message}`
      );
      throw error;
    }
  }

  async clearCache() {
    try {
      await Log("backend", "debug", "domain", "Clearing depot cache");
      this.depots = [];
      await Log("backend", "debug", "domain", "Depot cache cleared successfully");
    } catch (error) {
      await Log(
        "backend",
        "error",
        "domain",
        `Error clearing depot cache: ${error.message}`
      );
    }
  }
}

module.exports = DepotService;
