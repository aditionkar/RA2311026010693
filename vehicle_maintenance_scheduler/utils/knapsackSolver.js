
const { Log } = require("../../logging_middleware/logger");

class KnapsackSolver {

  static async solve(items, capacity) {
    try {
      await Log(
        "backend",
        "info",
        "utils",
        `Starting 0/1 Knapsack solver: ${items.length} items, capacity=${capacity}h`
      );


      if (!Array.isArray(items) || items.length === 0) {
        await Log(
          "backend",
          "warn",
          "utils",
          "Knapsack solver received empty items array"
        );
        return {
          selectedItems: [],
          totalValue: 0,
          totalWeight: 0,
          efficiency: 0,
        };
      }

      if (capacity <= 0) {
        await Log(
          "backend",
          "warn",
          "utils",
          "Knapsack solver received invalid capacity"
        );
        return {
          selectedItems: [],
          totalValue: 0,
          totalWeight: 0,
          efficiency: 0,
        };
      }


      const n = items.length;
      const dp = Array(n + 1)
        .fill(null)
        .map(() => Array(capacity + 1).fill(0));

      await Log(
        "backend",
        "debug",
        "utils",
        `DP table initialized: ${n + 1} x ${capacity + 1}`
      );


      for (let i = 1; i <= n; i++) {
        const item = items[i - 1];
        const weight = item.ServiceDurationHours;
        const value = item.OperationalImpactScore;

        await Log(
          "backend",
          "debug",
          "utils",
          `Processing item ${i}: ${item.TaskID}, weight=${weight}h, value=${value}`
        );

        for (let w = 0; w <= capacity; w++) {

          dp[i][w] = dp[i - 1][w];


          if (weight <= w) {
            const includeValue = dp[i - 1][w - weight] + value;
            if (includeValue > dp[i][w]) {
              dp[i][w] = includeValue;
            }
          }
        }
      }

      await Log(
        "backend",
        "info",
        "utils",
        "DP table computation completed"
      );


      const selectedItems = [];
      let w = capacity;

      for (let i = n; i > 0; i--) {
        if (dp[i][w] !== dp[i - 1][w]) {
          const item = items[i - 1];
          selectedItems.push(item);

          await Log(
            "backend",
            "debug",
            "utils",
            `Selected item: ${item.TaskID}, impact=${item.OperationalImpactScore}, duration=${item.ServiceDurationHours}h`
          );

          w -= item.ServiceDurationHours;
        }
      }


      const totalValue = selectedItems.reduce(
        (sum, item) => sum + item.OperationalImpactScore,
        0
      );
      const totalWeight = selectedItems.reduce(
        (sum, item) => sum + item.ServiceDurationHours,
        0
      );

      const efficiency =
        totalWeight > 0 ? ((totalValue / totalWeight) * 100).toFixed(2) : 0;

      await Log(
        "backend",
        "info",
        "utils",
        `Knapsack solution found: ${selectedItems.length} items selected, totalValue=${totalValue}, totalWeight=${totalWeight}h, efficiency=${efficiency}%`
      );

      return {
        selectedItems,
        totalValue,
        totalWeight,
        efficiency,
      };
    } catch (error) {
      await Log(
        "backend",
        "error",
        "utils",
        `Knapsack solver error: ${error.message}`
      );
      throw error;
    }
  }


  static async solveMultipleDepots(items, depotCapacities) {
    try {
      await Log(
        "backend",
        "info",
        "utils",
        `Solving multi-depot knapsack: ${items.length} items, ${Object.keys(depotCapacities).length} depots`
      );

      const solutions = {};

      for (const [depotID, capacity] of Object.entries(depotCapacities)) {
        await Log(
          "backend",
          "info",
          "utils",
          `Solving knapsack for depot ${depotID} (capacity=${capacity}h)`
        );


        const depotItems = items.filter((item) => item.DepotID === parseInt(depotID));

        await Log(
          "backend",
          "debug",
          "utils",
          `Depot ${depotID} has ${depotItems.length} items`
        );

        if (depotItems.length > 0) {
          const solution = await this.solve(depotItems, capacity);
          solutions[depotID] = solution;

          await Log(
            "backend",
            "info",
            "utils",
            `Depot ${depotID} solution: ${solution.selectedItems.length}/${depotItems.length} items selected, score=${solution.totalValue}, hours=${solution.totalWeight}/${capacity}`
          );
        } else {
          await Log(
            "backend",
            "warn",
            "utils",
            `Depot ${depotID} has no items to schedule`
          );
          solutions[depotID] = {
            selectedItems: [],
            totalValue: 0,
            totalWeight: 0,
            efficiency: 0,
          };
        }
      }


      const totalItemsSelected = Object.values(solutions).reduce(
        (sum, sol) => sum + sol.selectedItems.length,
        0
      );
      const totalValue = Object.values(solutions).reduce(
        (sum, sol) => sum + sol.totalValue,
        0
      );

      await Log(
        "backend",
        "info",
        "utils",
        `Multi-depot solution complete: ${totalItemsSelected} total items selected, combined score=${totalValue}`
      );

      return solutions;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "utils",
        `Multi-depot knapsack error: ${error.message}`
      );
      throw error;
    }
  }


  static async validate(items, capacity) {
    try {
      const errors = [];

      if (!Array.isArray(items)) {
        errors.push("Items must be an array");
      } else if (items.length === 0) {
        errors.push("Items array cannot be empty");
      } else {
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (!item.ServiceDurationHours || item.ServiceDurationHours <= 0) {
            errors.push(
              `Item ${i} has invalid weight: ${item.ServiceDurationHours}`
            );
          }
          if (!item.OperationalImpactScore || item.OperationalImpactScore < 0) {
            errors.push(
              `Item ${i} has invalid value: ${item.OperationalImpactScore}`
            );
          }
        }
      }

      if (capacity === undefined || capacity === null || capacity <= 0) {
        errors.push(`Capacity must be positive: ${capacity}`);
      }

      if (errors.length > 0) {
        await Log(
          "backend",
          "error",
          "utils",
          `Knapsack validation failed: ${errors.join("; ")}`
        );
        return { isValid: false, errors };
      }

      await Log("backend", "debug", "utils", "Knapsack validation passed");
      return { isValid: true, errors: [] };
    } catch (error) {
      await Log(
        "backend",
        "error",
        "utils",
        `Knapsack validation error: ${error.message}`
      );
      throw error;
    }
  }
}

module.exports = KnapsackSolver;
