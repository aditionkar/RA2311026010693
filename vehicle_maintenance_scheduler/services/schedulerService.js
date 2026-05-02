const { Log } = require("../../logging_middleware/logger");
const DepotService = require("./depotService");
const VehicleService = require("./vehicleService");
const KnapsackSolver = require("../utils/knapsackSolver");

class SchedulerService {
  constructor() {
    this.depotService = new DepotService();
    this.vehicleService = new VehicleService();
    this.lastSchedule = null;
  }

  async runScheduler() {
    try {
      await Log(
        "backend",
        "info",
        "controller",
        "=== SCHEDULER STARTED ==="
      );

      const startTime = Date.now();

      await Log(
        "backend",
        "info",
        "controller",
        "Step 1: Fetching depot data..."
      );
      const depots = await this.depotService.fetchDepots();

      if (!depots || depots.length === 0) {
        await Log(
          "backend",
          "error",
          "controller",
          "No depots available for scheduling"
        );
        throw new Error("No depots available");
      }

      await Log(
        "backend",
        "info",
        "controller",
        "Step 2: Fetching vehicle data..."
      );
      const vehicles = await this.vehicleService.fetchVehicles();

      if (!vehicles || vehicles.length === 0) {
        await Log(
          "backend",
          "error",
          "controller",
          "No vehicles available for scheduling"
        );
        throw new Error("No vehicles available");
      }

      await Log(
        "backend",
        "info",
        "controller",
        "Step 3: Analyzing vehicle statistics..."
      );
      const stats = await this.vehicleService.getStatistics();

      await Log(
        "backend",
        "debug",
        "controller",
        `Vehicle statistics: ${stats.totalVehicles} total vehicles across ${stats.depots.length} depots`
      );

      await Log(
        "backend",
        "info",
        "controller",
        "Step 4: Preparing depot capacities..."
      );
      const depotCapacities = {};

      for (const depot of depots) {
        depotCapacities[depot.ID] = depot.MechanicHours;
        await Log(
          "backend",
          "debug",
          "controller",
          `Depot capacity: ID=${depot.ID}, hours=${depot.MechanicHours}`
        );
      }

      await Log(
        "backend",
        "info",
        "controller",
        "Step 5: Validating scheduling inputs..."
      );
      const validation = await KnapsackSolver.validate(
        vehicles,
        Math.max(...Object.values(depotCapacities))
      );

      if (!validation.isValid) {
        await Log(
          "backend",
          "error",
          "controller",
          `Validation failed: ${validation.errors.join("; ")}`
        );
        throw new Error("Invalid input for scheduling: " + validation.errors.join("; "));
      }

      await Log(
        "backend",
        "info",
        "controller",
        "Step 6: Solving vehicle maintenance optimization problem..."
      );
      const solutions = await KnapsackSolver.solveMultipleDepots(
        vehicles,
        depotCapacities
      );

      await Log(
        "backend",
        "info",
        "controller",
        "Step 7: Building final schedule..."
      );
      const schedule = await this.buildSchedule(
        depots,
        solutions,
        vehicles
      );

      const duration = Date.now() - startTime;

      await Log(
        "backend",
        "info",
        "controller",
        `=== SCHEDULER COMPLETED in ${duration}ms ===`
      );

      this.lastSchedule = schedule;

      return schedule;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Scheduler error: ${error.message}`
      );
      throw error;
    }
  }

  async buildSchedule(depots, solutions, allVehicles) {
    try {
      await Log(
        "backend",
        "debug",
        "controller",
        "Building final schedule from solutions..."
      );

      const scheduleResult = {
        scheduledDepots: [],
        totalImpactScore: 0,
        totalHoursUsed: 0,
        totalVehiclesSelected: 0,
        totalVehiclesAvailable: allVehicles.length,
        depotSchedule: [],
      };

      for (const depot of depots) {
        const solution = solutions[depot.ID];

        if (!solution) {
          await Log(
            "backend",
            "warn",
            "controller",
            `No solution found for depot ${depot.ID}`
          );
          continue;
        }

        const depotSchedule = {
          depotID: depot.ID,
          selectedTasks: solution.selectedItems.map((item) => item.TaskID),
          itemCount: solution.selectedItems.length,
          totalImpactScore: solution.totalValue,
          totalHoursUsed: solution.totalWeight,
          availableHours: depot.MechanicHours,
          hoursRemaining: depot.MechanicHours - solution.totalWeight,
          utilizationRate: (
            (solution.totalWeight / depot.MechanicHours) *
            100
          ).toFixed(2),
          efficiency: solution.efficiency,
        };

        scheduleResult.depotSchedule.push(depotSchedule);
        scheduleResult.totalImpactScore += depotSchedule.totalImpactScore;
        scheduleResult.totalHoursUsed += depotSchedule.totalHoursUsed;
        scheduleResult.totalVehiclesSelected += depotSchedule.itemCount;

        await Log(
          "backend",
          "info",
          "controller",
          `Depot ${depot.ID} scheduled: ${depotSchedule.itemCount} vehicles, impact=${depotSchedule.totalImpactScore}, hours=${depotSchedule.totalHoursUsed}/${depot.MechanicHours}, utilization=${depotSchedule.utilizationRate}%`
        );
      }

      scheduleResult.overallUtilization = (
        (scheduleResult.totalHoursUsed /
          (scheduleResult.depotSchedule.reduce(
            (sum, d) => sum + d.availableHours,
            0
          ) || 1)) *
        100
      ).toFixed(2);

      scheduleResult.selectionRate = (
        (scheduleResult.totalVehiclesSelected / scheduleResult.totalVehiclesAvailable) *
        100
      ).toFixed(2);

      await Log(
        "backend",
        "info",
        "controller",
        `Schedule summary: ${scheduleResult.totalVehiclesSelected}/${scheduleResult.totalVehiclesAvailable} vehicles selected (${scheduleResult.selectionRate}%), total impact=${scheduleResult.totalImpactScore}, utilization=${scheduleResult.overallUtilization}%`
      );

      return scheduleResult;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error building schedule: ${error.message}`
      );
      throw error;
    }
  }

  async getLastSchedule() {
    try {
      if (!this.lastSchedule) {
        await Log(
          "backend",
          "warn",
          "controller",
          "No schedule has been computed yet"
        );
        return null;
      }

      await Log(
        "backend",
        "debug",
        "controller",
        "Retrieved last computed schedule"
      );

      return this.lastSchedule;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error getting last schedule: ${error.message}`
      );
      throw error;
    }
  }

  async getScheduleStatistics() {
    try {
      if (!this.lastSchedule) {
        await Log(
          "backend",
          "warn",
          "controller",
          "No schedule statistics available"
        );
        return null;
      }

      const stats = {
        totalDepots: this.lastSchedule.depotSchedule.length,
        totalVehiclesSelected: this.lastSchedule.totalVehiclesSelected,
        totalImpactScore: this.lastSchedule.totalImpactScore,
        totalHoursUsed: this.lastSchedule.totalHoursUsed,
        overallUtilization: this.lastSchedule.overallUtilization,
        selectionRate: this.lastSchedule.selectionRate,
        depotBreakdown: this.lastSchedule.depotSchedule.map((d) => ({
          depotID: d.depotID,
          vehicles: d.itemCount,
          impact: d.totalImpactScore,
          hours: d.totalHoursUsed,
          utilization: d.utilizationRate,
        })),
      };

      await Log(
        "backend",
        "info",
        "controller",
        `Schedule statistics: ${stats.totalVehiclesSelected} vehicles, impact=${stats.totalImpactScore}, utilization=${stats.overallUtilization}%`
      );

      return stats;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "controller",
        `Error getting schedule statistics: ${error.message}`
      );
      throw error;
    }
  }
}

module.exports = SchedulerService;
