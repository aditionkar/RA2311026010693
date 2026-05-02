const { Log } = require("../../logging_middleware/logger");

class CacheService {
  constructor(ttl = 3600) {
    this.cache = new Map();
    this.ttl = ttl;
  }

  static async create(ttl = 3600) {
    const instance = new CacheService(ttl);
    await Log("backend", "info", "cache", `Cache service initialized with TTL: ${ttl}s`);
    return instance;
  }

  async set(key, value, ttl = this.ttl) {
    try {
      await Log("backend", "debug", "cache", `Setting cache key: ${key}`);

      if (!key) {
        await Log("backend", "error", "cache", "Cannot set cache: empty key provided");
        throw new Error("Cache key cannot be empty");
      }

      this.cache.set(key, {
        value,
        expiresAt: Date.now() + ttl * 1000,
      });

      await Log(
        "backend",
        "debug",
        "cache",
        `Cache key '${key}' set successfully with TTL: ${ttl}s`
      );
    } catch (error) {
      await Log("backend", "error", "cache", `Failed to set cache key '${key}': ${error.message}`);
      throw error;
    }
  }

  async get(key) {
    try {
      if (!key) {
        await Log("backend", "warn", "cache", "Attempted to get cache with empty key");
        return null;
      }

      const entry = this.cache.get(key);

      if (!entry) {
        await Log("backend", "debug", "cache", `Cache key '${key}' not found (miss)`);
        return null;
      }

      if (Date.now() > entry.expiresAt) {
        this.cache.delete(key);
        await Log("backend", "debug", "cache", `Cache key '${key}' has expired and been removed`);
        return null;
      }

      await Log("backend", "debug", "cache", `Cache key '${key}' retrieved successfully (hit)`);
      return entry.value;
    } catch (error) {
      await Log("backend", "error", "cache", `Error retrieving cache key '${key}': ${error.message}`);
      return null;
    }
  }

  async remove(key) {
    try {
      await Log("backend", "debug", "cache", `Removing cache key: ${key}`);

      const hasKey = this.cache.has(key);
      if (hasKey) {
        this.cache.delete(key);
        await Log("backend", "debug", "cache", `Cache key '${key}' removed successfully`);
      } else {
        await Log("backend", "warn", "cache", `Attempted to remove non-existent cache key: ${key}`);
      }

      return hasKey;
    } catch (error) {
      await Log(
        "backend",
        "error",
        "cache",
        `Error removing cache key '${key}': ${error.message}`
      );
      throw error;
    }
  }

  async clear() {
    try {
      const size = this.cache.size;
      this.cache.clear();
      await Log("backend", "info", "cache", `Cache cleared. Removed ${size} entries`);
    } catch (error) {
      await Log("backend", "error", "cache", `Error clearing cache: ${error.message}`);
      throw error;
    }
  }

  async getStats() {
    try {
      const size = this.cache.size;
      let validEntries = 0;
      let expiredEntries = 0;

      for (const [, entry] of this.cache) {
        if (Date.now() > entry.expiresAt) {
          expiredEntries++;
        } else {
          validEntries++;
        }
      }

      await Log(
        "backend",
        "debug",
        "cache",
        `Cache stats: ${validEntries} valid, ${expiredEntries} expired, ${size} total`
      );

      return {
        totalEntries: size,
        validEntries,
        expiredEntries,
      };
    } catch (error) {
      await Log("backend", "error", "cache", `Error getting cache stats: ${error.message}`);
      throw error;
    }
  }
}

module.exports = CacheService;