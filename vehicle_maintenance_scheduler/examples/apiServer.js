const { Log } = require("../logging_middleware/logger");
const MaintenanceController = require("./controllers/maintenanceController");
const AuthMiddleware = require("./middleware/authMiddleware");

class SimpleAPIServer {
  constructor(port = process.env.API_PORT || 3000) {
    this.port = port;
    this.routes = {};
  }

  register(method, path, handler) {
    const key = `${method} ${path}`;
    this.routes[key] = handler;
    Log("backend", "debug", "controller", `Registered route: ${key}`);
  }

  async start() {
    try {
      await Log("backend", "info", "controller", `Server starting on port ${this.port}`);
      this.setupRoutes();
      await Log("backend", "info", "controller", `Server started successfully on port ${this.port}`);
    } catch (error) {
      await Log("backend", "error", "controller", `Server startup failed: ${error.message}`);
      throw error;
    }
  }

  setupRoutes() {
    this.register("POST", "/api/auth/login", this.loginHandler.bind(this));
    this.register("POST", "/api/auth/register", this.registerHandler.bind(this));
    this.register("POST", "/api/auth/logout", this.logoutHandler.bind(this));
    this.register("POST", "/api/schedules", this.createScheduleHandler.bind(this));
    this.register("GET", "/api/schedules/:id", this.getScheduleHandler.bind(this));
    this.register("PUT", "/api/schedules/:id", this.updateScheduleHandler.bind(this));
    this.register("DELETE", "/api/schedules/:id", this.deleteScheduleHandler.bind(this));
  }

  async loginHandler(req, res) {
    try {
      await Log("backend", "info", "controller", `POST /api/auth/login - Login request received`);
      const { email, password } = req.body;
      if (!email || !password) {
        await Log("backend", "warn", "controller", "Login request missing email or password");
        return res.status(400).json({ error: "Email and password required" });
      }
      const result = await AuthMiddleware.login(email, password);
      await Log("backend", "info", "controller", `Login successful for user: ${email}`);
      return res.status(200).json({ success: true, token: result.token, user: result.user });
    } catch (error) {
      await Log("backend", "error", "controller", `Login handler error: ${error.message}`);
      return res.status(500).json({ error: "Login failed" });
    }
  }

  async registerHandler(req, res) {
    try {
      await Log("backend", "info", "controller", `POST /api/auth/register - Registration request received`);
      const { email, password, name } = req.body;
      const result = await AuthMiddleware.register({ email, password, name });
      await Log("backend", "info", "controller", `User registered successfully: ${email}`);
      return res.status(201).json({ success: true, user: result });
    } catch (error) {
      await Log("backend", "error", "controller", `Register handler error: ${error.message}`);
      return res.status(500).json({ error: "Registration failed" });
    }
  }

  async logoutHandler(req, res) {
    try {
      const { userId } = req.body;
      await Log("backend", "info", "controller", `POST /api/auth/logout - Logout for user: ${userId}`);
      await AuthMiddleware.logout(userId);
      return res.status(200).json({ success: true });
    } catch (error) {
      await Log("backend", "error", "controller", `Logout handler error: ${error.message}`);
      return res.status(500).json({ error: "Logout failed" });
    }
  }

  async createScheduleHandler(req, res) {
    try {
      await Log("backend", "info", "controller", `POST /api/schedules - Create schedule request`);
      const { vehicleId, serviceType, dueDate } = req.body;
      const schedule = await MaintenanceController.createMaintenanceSchedule({ vehicleId, serviceType, dueDate });
      await Log("backend", "info", "controller", `Schedule created with ID: ${schedule.id}`);
      return res.status(201).json({ success: true, schedule });
    } catch (error) {
      await Log("backend", "error", "controller", `Create schedule handler error: ${error.message}`);
      return res.status(500).json({ error: "Failed to create schedule" });
    }
  }

  async getScheduleHandler(req, res) {
    try {
      const { id } = req.params;
      await Log("backend", "debug", "controller", `GET /api/schedules/:id - Retrieving schedule: ${id}`);
      const schedule = await MaintenanceController.getMaintenanceSchedule(id);
      return res.status(200).json({ success: true, schedule });
    } catch (error) {
      await Log("backend", "error", "controller", `Get schedule handler error: ${error.message}`);
      return res.status(500).json({ error: "Failed to retrieve schedule" });
    }
  }

  async updateScheduleHandler(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      await Log("backend", "info", "controller", `PUT /api/schedules/:id - Updating schedule ${id} to status: ${status}`);
      const updated = await MaintenanceController.updateScheduleStatus(id, status);
      await Log("backend", "info", "controller", `Schedule ${id} updated successfully`);
      return res.status(200).json({ success: true, schedule: updated });
    } catch (error) {
      await Log("backend", "error", "controller", `Update schedule handler error: ${error.message}`);
      return res.status(500).json({ error: "Failed to update schedule" });
    }
  }

  async deleteScheduleHandler(req, res) {
    try {
      const { id } = req.params;
      await Log("backend", "warn", "controller", `DELETE /api/schedules/:id - Deleting schedule: ${id}`);
      await MaintenanceController.deleteMaintenanceSchedule(id);
      await Log("backend", "info", "controller", `Schedule ${id} deleted successfully`);
      return res.status(204).send();
    } catch (error) {
      await Log("backend", "error", "controller", `Delete schedule handler error: ${error.message}`);
      return res.status(500).json({ error: "Failed to delete schedule" });
    }
  }

  async stop() {
    try {
      await Log("backend", "info", "controller", `Server shutting down`);
      await Log("backend", "info", "controller", `Server stopped successfully`);
    } catch (error) {
      await Log("backend", "error", "controller", `Error stopping server: ${error.message}`);
    }
  }
}

async function runExample() {
  const server = new SimpleAPIServer();
  try {
    await server.start();
    console.log("\n=== Simulating API Requests ===\n");
    await server.loginHandler(
      { body: { email: "user@example.com", password: "password123" } },
      { status: (code) => ({ json: (data) => { console.log(`Response: ${code}`, data); return { status: () => {} }; } }) }
    );
    await server.createScheduleHandler(
      { body: { vehicleId: "VEH_001", serviceType: "Oil Change", dueDate: "2026-06-15" } },
      { status: (code) => ({ json: (data) => { console.log(`Response: ${code}`, data); return { status: () => {} }; } }) }
    );
    await server.stop();
  } catch (error) {
    console.error("Example error:", error);
  }
}

module.exports = SimpleAPIServer;

if (require.main === module) {
  runExample();
}
