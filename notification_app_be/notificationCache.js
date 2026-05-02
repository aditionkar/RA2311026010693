

const { Log } = require("../logging_middleware/logger");

class NotificationCache {
  constructor(ttl = 60) {
    this.cache = new Map();
    this.defaultTTL = ttl; 
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * @param {number} ttl 
   * @returns {Promise<NotificationCache>}
   */
  static async create(ttl = 60) {
    const instance = new NotificationCache(ttl);
    await Log("backend", "info", "cache", `Notification cache initialized with TTL: ${ttl}s`);
    return instance;
  }

  /**
   * @param {number} studentId
   * @param {number} page
   * @param {string} type
   * @returns {string}
   */
  _generateKey(studentId, page = 1, type = "all") {
    return `notifications:${studentId}:${type}:page:${page}`;
  }

  /**
   * @param {number} studentId
   * @param {number} page
   * @param {string} type
   * @returns {Promise<Object|null>}
   */
  async get(studentId, page = 1, type = "all") {
    const key = this._generateKey(studentId, page, type);

    try {
      const entry = this.cache.get(key);

      if (!entry) {
        this.misses++;
        await Log("backend", "debug", "cache", `MISS — ${key}`);
        return null;
      }

      if (Date.now() > entry.expiresAt) {
        this.cache.delete(key);
        this.misses++;
        await Log("backend", "debug", "cache", `EXPIRED — ${key}`);
        return null;
      }

      this.hits++;
      await Log("backend", "debug", "cache", `HIT — ${key}`);
      return entry.value;
    } catch (error) {
      await Log("backend", "error", "cache", `Cache get failed: ${error.message}`);
      return null;
    }
  }

  /**
   * @param {number} studentId
   * @param {number} page
   * @param {string} type
   * @param {Object} data
   * @returns {Promise<void>}
   */
  async set(studentId, page, type, data) {
    const key = this._generateKey(studentId, page, type);

    try {
      this.cache.set(key, {
        value: data,
        expiresAt: Date.now() + this.defaultTTL * 1000,
        cachedAt: new Date().toISOString(),
      });

      await Log("backend", "debug", "cache", `SET — ${key} (TTL: ${this.defaultTTL}s)`);
    } catch (error) {
      await Log("backend", "error", "cache", `Cache set failed: ${error.message}`);
    }
  }

  /**
   * @param {number} studentId
   * @returns {Promise<number>} 
   */
  async invalidateStudent(studentId) {
    try {
      const prefix = `notifications:${studentId}:`;
      let count = 0;

      for (const key of this.cache.keys()) {
        if (key.startsWith(prefix)) {
          this.cache.delete(key);
          count++;
        }
      }

      await Log("backend", "info", "cache", `Invalidated ${count} cache entries for student ${studentId}`);
      return count;
    } catch (error) {
      await Log("backend", "error", "cache", `Cache invalidation failed: ${error.message}`);
      return 0;
    }
  }

  /**
   * @returns {Promise<Object>}
   */
  async getStats() {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? ((this.hits / total) * 100).toFixed(1) : 0;

    const stats = {
      entries: this.cache.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: `${hitRate}%`,
    };

    await Log("backend", "debug", "cache", `Cache stats: ${JSON.stringify(stats)}`);
    return stats;
  }

  /**
   * @returns {Promise<void>}
   */
  async clear() {
    const size = this.cache.size;
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
    await Log("backend", "info", "cache", `Notification cache cleared (${size} entries removed)`);
  }
}

module.exports = NotificationCache;
