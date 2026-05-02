const { Log } = require("../../logging_middleware/logger");

class CronJobService {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  async initialize() {
    try {
      await Log(
        "backend",
        "info",
        "cron_job",
        "Cron job service initializing"
      );

      this.isRunning = true;

      await Log(
        "backend",
        "info",
        "cron_job",
        "Cron job service initialized successfully"
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Failed to initialize cron job service: ${error.message}`
      );
      throw error;
    }
  }

  async scheduleJob(jobName, schedule, task) {
    try {
      if (!this.isRunning) {
        await Log(
          "backend",
          "error",
          "cron_job",
          `Cannot schedule job '${jobName}': service not running`
        );
        throw new Error("Cron service not initialized");
      }

      await Log(
        "backend",
        "info",
        "cron_job",
        `Scheduling cron job '${jobName}' with schedule: ${schedule}`
      );

      if (this.jobs.has(jobName)) {
        await Log(
          "backend",
          "warn",
          "cron_job",
          `Job '${jobName}' already exists. Overwriting.`
        );
      }

      this.jobs.set(jobName, {
        schedule,
        task,
        lastRun: null,
        nextRun: null,
        executionCount: 0,
        failures: 0,
      });

      await Log(
        "backend",
        "info",
        "cron_job",
        `Cron job '${jobName}' scheduled successfully`
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Failed to schedule job '${jobName}': ${error.message}`
      );
      throw error;
    }
  }

  async executeJob(jobName) {
    try {
      const job = this.jobs.get(jobName);

      if (!job) {
        await Log(
          "backend",
          "warn",
          "cron_job",
          `Attempted to execute non-existent job: ${jobName}`
        );
        throw new Error(`Job '${jobName}' not found`);
      }

      await Log(
        "backend",
        "info",
        "cron_job",
        `Executing cron job: ${jobName}`
      );

      const startTime = Date.now();

      try {
        const result = await job.task();

        const duration = Date.now() - startTime;
        job.lastRun = new Date();
        job.executionCount++;

        await Log(
          "backend",
          "info",
          "cron_job",
          `Cron job '${jobName}' executed successfully in ${duration}ms (execution #${job.executionCount})`
        );

        return {
          success: true,
          jobName,
          duration,
          result,
        };
      } catch (taskError) {
        job.failures++;
        throw taskError;
      }
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Cron job '${jobName}' execution failed: ${error.message}`
      );
      throw error;
    }
  }

  async removeJob(jobName) {
    try {
      await Log(
        "backend",
        "warn",
        "cron_job",
        `Removing cron job: ${jobName}`
      );

      if (!this.jobs.has(jobName)) {
        await Log(
          "backend",
          "warn",
          "cron_job",
          `Attempted to remove non-existent job: ${jobName}`
        );
        return;
      }

      this.jobs.delete(jobName);

      await Log(
        "backend",
        "info",
        "cron_job",
        `Cron job '${jobName}' removed successfully`
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Failed to remove job '${jobName}': ${error.message}`
      );
      throw error;
    }
  }

  async getJobStatus(jobName) {
    try {
      const job = this.jobs.get(jobName);

      if (!job) {
        await Log(
          "backend",
          "warn",
          "cron_job",
          `Status check for non-existent job: ${jobName}`
        );
        throw new Error(`Job '${jobName}' not found`);
      }

      await Log(
        "backend",
        "debug",
        "cron_job",
        `Fetching status for job: ${jobName}`
      );

      return {
        jobName,
        schedule: job.schedule,
        lastRun: job.lastRun,
        executionCount: job.executionCount,
        failures: job.failures,
        isHealthy: job.failures === 0,
      };
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Error getting job status: ${error.message}`
      );
      throw error;
    }
  }

  async getAllJobs() {
    try {
      await Log(
        "backend",
        "debug",
        "cron_job",
        `Fetching all scheduled jobs. Total: ${this.jobs.size}`
      );

      const jobsList = Array.from(this.jobs.entries()).map(([name, job]) => ({
        name,
        schedule: job.schedule,
        executionCount: job.executionCount,
        failures: job.failures,
      }));

      return jobsList;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Error fetching all jobs: ${error.message}`
      );
      throw error;
    }
  }

  async stop() {
    try {
      await Log(
        "backend",
        "info",
        "cron_job",
        "Stopping cron job service"
      );

      this.isRunning = false;
      this.jobs.clear();

      await Log(
        "backend",
        "info",
        "cron_job",
        "Cron job service stopped successfully"
      );
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cron_job",
        `Error stopping cron service: ${error.message}`
      );
    }
  }
}

module.exports = CronJobService;
