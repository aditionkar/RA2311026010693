const { Log } = require("../../logging_middleware/logger");

class DatabaseService {
  constructor(connectionString) {
    this.connectionString = connectionString;
    this.isConnected = false;
  }

  async connect() {
    try {
      await Log(
        "backend",
        "info",
        "db",
        `Attempting to establish database connection: ${this.connectionString}`
      );

      await new Promise((resolve) => setTimeout(resolve, 100));
      this.isConnected = true;

      await Log("backend", "info", "db", "Database connection established successfully");
    } catch (error) {
      await Log(
        "backend",
        "error",
        "db",
        `Failed to establish database connection: ${error.message}`
      );
      throw error;
    }
  }

  async query(query, params = []) {
    try {
      if (!this.isConnected) {
        await Log("backend", "error", "db", "Database is not connected. Cannot execute query.");
        throw new Error("Database not connected");
      }

      await Log(
        "backend",
        "debug",
        "db",
        `Executing query with ${params.length} parameters`
      );

      await new Promise((resolve) => setTimeout(resolve, 50));

      const results = [
        { id: 1, data: "sample" },
        { id: 2, data: "sample" },
      ];

      await Log(
        "backend",
        "debug",
        "db",
        `Query executed successfully, returned ${results.length} rows`
      );

      return results;
    } catch (error) {
      await Log("backend", "error", "db", `Query execution failed: ${error.message}`);
      throw error;
    }
  }

  async insert(table, data) {
    try {
      await Log(
        "backend",
        "info",
        "db",
        `Inserting new record into table: ${table} with ${Object.keys(data).length} fields`
      );

      if (!this.isConnected) {
        await Log("backend", "error", "db", `Cannot insert: database not connected`);
        throw new Error("Database not connected");
      }

      const record = {
        id: `${table}_${Date.now()}`,
        ...data,
        createdAt: new Date(),
      };

      await Log(
        "backend",
        "info",
        "db",
        `Record inserted successfully into ${table} with ID: ${record.id}`
      );

      return record;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "db",
        `Insert operation failed for table ${table}: ${error.message}`
      );
      throw error;
    }
  }

  async update(table, id, data) {
    try {
      await Log(
        "backend",
        "info",
        "db",
        `Updating record in table: ${table}, ID: ${id}`
      );

      if (!this.isConnected) {
        await Log("backend", "error", "db", `Cannot update: database not connected`);
        throw new Error("Database not connected");
      }

      const updatedRecord = {
        id,
        ...data,
        updatedAt: new Date(),
      };

      await Log(
        "backend",
        "info",
        "db",
        `Record ${id} in table ${table} updated successfully`
      );

      return updatedRecord;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "db",
        `Update operation failed for table ${table}, ID ${id}: ${error.message}`
      );
      throw error;
    }
  }

  async delete(table, id) {
    try {
      await Log("backend", "warn", "db", `Deleting record from table: ${table}, ID: ${id}`);

      if (!this.isConnected) {
        await Log("backend", "error", "db", `Cannot delete: database not connected`);
        throw new Error("Database not connected");
      }

      await Log(
        "backend",
        "info",
        "db",
        `Record ${id} deleted successfully from table ${table}`
      );

      return true;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "db",
        `Delete operation failed for table ${table}, ID ${id}: ${error.message}`
      );
      throw error;
    }
  }

  async disconnect() {
    try {
      await Log("backend", "info", "db", "Closing database connection");

      this.isConnected = false;

      await Log("backend", "info", "db", "Database disconnected successfully");
    } catch (error) {
      await Log(
        "backend",
        "error",
        "db",
        `Error disconnecting from database: ${error.message}`
      );
    }
  }
}

module.exports = DatabaseService;
