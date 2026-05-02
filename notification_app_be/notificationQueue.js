

const { Log } = require("../logging_middleware/logger");

class Job {
  constructor(id, data, options = {}) {
    this.id = id;
    this.data = data;
    this.attempts = 0;
    this.maxAttempts = options.attempts || 3;
    this.backoffDelay = options.backoffDelay || 1000;
    this.status = "waiting"; // waiting | active | completed | failed
    this.createdAt = new Date().toISOString();
    this.completedAt = null;
    this.failedAt = null;
    this.error = null;
  }
}

class NotificationQueue {
  constructor(concurrency = 3) {
    this.queue = [];
    this.deadLetterQueue = [];
    this.completedJobs = [];
    this.concurrency = concurrency;
    this.activeWorkers = 0;
    this.jobCounter = 0;
    this.isProcessing = false;
    this.processor = null;
  }

  /**
   * @param {number} concurrency 
   * @returns {Promise<NotificationQueue>}
   */
  static async create(concurrency = 3) {
    const instance = new NotificationQueue(concurrency);
    await Log(
      "backend",
      "info",
      "domain",
      `Notification queue initialized with ${concurrency} concurrent workers`
    );
    return instance;
  }

  /**
   * @param {Function} processorFn 
   */
  setProcessor(processorFn) {
    this.processor = processorFn;
  }

  /**
   * @param {string} jobName 
   * @param {Object} data 
   * @param {Object} options 
   * @returns {Promise<Job>}
   */
  async addJob(jobName, data, options = {}) {
    this.jobCounter++;
    const job = new Job(`job_${this.jobCounter}`, { name: jobName, ...data }, options);

    this.queue.push(job);

    await Log(
      "backend",
      "info",
      "domain",
      `Job ${job.id} enqueued: ${jobName} (queue size: ${this.queue.length})`
    );

    return job;
  }

  /**
   * @param {Job} job
   * @returns {Promise<void>}
   */
  async _processJob(job) {
    job.status = "active";
    job.attempts++;

    try {
      await Log(
        "backend",
        "debug",
        "domain",
        `Processing job ${job.id} (attempt ${job.attempts}/${job.maxAttempts})`
      );

      if (!this.processor) {
        throw new Error("No processor registered");
      }

      await this.processor(job);

      job.status = "completed";
      job.completedAt = new Date().toISOString();
      this.completedJobs.push(job);

      await Log("backend", "info", "domain", `Job ${job.id} completed successfully`);
    } catch (error) {
      await Log(
        "backend",
        "warn",
        "domain",
        `Job ${job.id} failed (attempt ${job.attempts}): ${error.message}`
      );

      if (job.attempts < job.maxAttempts) {
        const delay = job.backoffDelay * Math.pow(2, job.attempts - 1);
        await Log(
          "backend",
          "debug",
          "domain",
          `Retrying job ${job.id} in ${delay}ms (exponential backoff)`
        );

        await new Promise((resolve) => setTimeout(resolve, Math.min(delay, 2000)));
        job.status = "waiting";
        this.queue.push(job);
      } else {
        job.status = "failed";
        job.failedAt = new Date().toISOString();
        job.error = error.message;
        this.deadLetterQueue.push(job);

        await Log(
          "backend",
          "error",
          "domain",
          `Job ${job.id} moved to Dead Letter Queue after ${job.maxAttempts} failed attempts`
        );
      }
    }
  }

  /**
   * @returns {Promise<Object>} 
   */
  async processAll() {
    if (this.queue.length === 0) {
      await Log("backend", "info", "domain", "Queue is empty, nothing to process");
      return { completed: 0, failed: 0 };
    }

    await Log(
      "backend",
      "info",
      "domain",
      `Starting queue processing: ${this.queue.length} jobs, ${this.concurrency} workers`
    );

    this.isProcessing = true;
    const startTime = Date.now();

    while (this.queue.length > 0) {
      const batch = this.queue.splice(0, this.concurrency);
      await Promise.all(batch.map((job) => this._processJob(job)));
    }

    this.isProcessing = false;
    const duration = Date.now() - startTime;

    const summary = {
      completed: this.completedJobs.length,
      failed: this.deadLetterQueue.length,
      duration: `${duration}ms`,
    };

    await Log(
      "backend",
      "info",
      "domain",
      `Queue processing complete: ${summary.completed} completed, ${summary.failed} failed in ${summary.duration}`
    );

    return summary;
  }

  /**
   * @returns {Promise<Array>}
   */
  async getDLQ() {
    await Log(
      "backend",
      "debug",
      "domain",
      `Dead Letter Queue contains ${this.deadLetterQueue.length} failed jobs`
    );
    return this.deadLetterQueue;
  }

  /**
   * @param {string} jobId
   * @returns {Promise<boolean>}
   */
  async retryFromDLQ(jobId) {
    const index = this.deadLetterQueue.findIndex((j) => j.id === jobId);
    if (index === -1) {
      await Log("backend", "warn", "domain", `Job ${jobId} not found in DLQ`);
      return false;
    }

    const job = this.deadLetterQueue.splice(index, 1)[0];
    job.attempts = 0;
    job.status = "waiting";
    job.error = null;
    this.queue.push(job);

    await Log("backend", "info", "domain", `Job ${jobId} re-queued from DLQ`);
    return true;
  }

  /**
   * @returns {Promise<Object>}
   */
  async getStats() {
    const stats = {
      queued: this.queue.length,
      completed: this.completedJobs.length,
      deadLetterQueue: this.deadLetterQueue.length,
      totalProcessed: this.jobCounter,
      isProcessing: this.isProcessing,
    };

    await Log("backend", "debug", "domain", `Queue stats: ${JSON.stringify(stats)}`);
    return stats;
  }
}

async function demonstrateQueueSystem() {
  try {
    await Log("backend", "info", "domain", "=== Queue System Demonstration ===");

  
    const queue = await NotificationQueue.create(3);

    
    queue.setProcessor(async (job) => {
     
      const shouldFail = Math.random() < 0.2; 
      await new Promise((resolve) => setTimeout(resolve, 50));

      if (shouldFail) {
        throw new Error(`Delivery failed for student ${job.data.studentId}`);
      }

      return { delivered: true, studentId: job.data.studentId };
    });


    await Log("backend", "info", "domain", "Enqueueing 10 notification delivery jobs");
    const students = [101, 102, 103, 104, 105, 106, 107, 108, 109, 110];

    for (const studentId of students) {
      await queue.addJob("send-notification", {
        studentId,
        type: "Placement",
        message: "Microsoft Corporation hiring — Apply now",
      }, {
        attempts: 3,
        backoffDelay: 500,
      });
    }


    const summary = await queue.processAll();
    console.log("\n📊 Queue Processing Summary:");
    console.log(JSON.stringify(summary, null, 2));


    const dlq = await queue.getDLQ();
    if (dlq.length > 0) {
      console.log(`\n⚠️  Dead Letter Queue: ${dlq.length} failed jobs`);
      dlq.forEach((j) => console.log(`   - ${j.id}: ${j.error}`));
    }


    const stats = await queue.getStats();
    console.log("\n📈 Queue Statistics:");
    console.log(JSON.stringify(stats, null, 2));

    await Log("backend", "info", "domain", "=== Queue System Demonstration Completed ===");

    return summary;
  } catch (error) {
    await Log("backend", "error", "domain", `Queue demonstration failed: ${error.message}`);
    throw error;
  }
}

module.exports = { NotificationQueue, demonstrateQueueSystem };
