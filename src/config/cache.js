'use strict';

const { createHash } = require('node:crypto');
const { LRUCache } = require('lru-cache');
const Redis = require('ioredis');
const logger = require('../utils/logger');
const env = require('./env');

const KEY_PREFIX = 'hospital:';

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function reportCacheError(operation, error) {
  logger.error('Cache operation failed; continuing without cached data', {
    operation,
    errorName: error && error.name ? error.name : 'Error',
  });
}

function createCache(options = {}) {
  const enabled = options.enabled ?? env.cache.enabled;
  const redisUrl = options.redisUrl ?? env.cache.redisUrl;
  const prefix = options.prefix || KEY_PREFIX;
  const memory = new LRUCache({ max: options.maxEntries || 5000 });
  const memoryVersions = new Map();
  let redisAvailable = false;
  let recovery = null;
  let redis = null;

  if (enabled && redisUrl) {
    try {
      redis = new Redis(redisUrl, {
        lazyConnect: true,
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectTimeout: 1000,
        retryStrategy: (attempt) => (attempt > 3 ? null : Math.min(attempt * 250, 1000)),
      });
      redis.on('error', (error) => {
        redisAvailable = false;
        reportCacheError('redis-connection', error);
      });
      redis.on('ready', () => {
        prepareRedis().catch((error) => {
          reportCacheError('redis-recovery', error);
        });
      });
    } catch (error) {
      reportCacheError('redis-initialization', error);
    }
  }

  function fullKey(key) {
    return `${prefix}${key}`;
  }

  async function clearRedisPrefix() {
    const keys = [];
    for await (const key of redis.scanIterator({
      MATCH: `${prefix}*`,
      COUNT: 100,
    })) {
      keys.push(key);
      if (keys.length >= 100) {
        await redis.del(...keys.splice(0));
      }
    }
    if (keys.length > 0) await redis.del(...keys);
  }

  async function prepareRedis() {
    if (!redis) return false;
    if (redis.status === 'wait') {
      redis.connect().catch((error) => {
        markRedisUnavailable('redis-connect', error);
      });
      return false;
    }
    if (redis.status !== 'ready') return false;
    if (redisAvailable) return true;
    if (!recovery) {
      recovery = clearRedisPrefix()
        .then(() => {
          redisAvailable = true;
          return true;
        })
        .catch((error) => {
          reportCacheError('redis-recovery', error);
          return false;
        })
        .finally(() => {
          recovery = null;
        });
    }
    return recovery;
  }

  function markRedisUnavailable(operation, error) {
    redisAvailable = false;
    reportCacheError(operation, error);
  }

  async function get(key) {
    if (!enabled) return undefined;
    if (!redis) return memory.get(key);
    if (!(await prepareRedis())) return undefined;

    try {
      const value = await redis.get(fullKey(key));
      return value === null ? undefined : JSON.parse(value);
    } catch (error) {
      markRedisUnavailable('redis-get', error);
      return undefined;
    }
  }

  async function set(key, value, ttlSeconds) {
    if (!enabled) return false;
    if (!redis) {
      memory.set(key, value, {
        ttl: ttlSeconds > 0 ? ttlSeconds * 1000 : 0,
      });
      return true;
    }
    if (!(await prepareRedis())) return false;

    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds > 0) {
        await redis.set(fullKey(key), serialized, 'EX', Math.max(1, Math.ceil(ttlSeconds)));
      } else {
        await redis.set(fullKey(key), serialized);
      }
      return true;
    } catch (error) {
      markRedisUnavailable('redis-set', error);
      return false;
    }
  }

  async function del(key) {
    if (!enabled) return false;
    if (!redis) return memory.delete(key);
    if (!(await prepareRedis())) return false;

    try {
      await redis.del(fullKey(key));
      return true;
    } catch (error) {
      markRedisUnavailable('redis-del', error);
      return false;
    }
  }

  async function delByPrefix(keyPrefix) {
    if (!enabled) return false;
    if (!redis) {
      for (const key of [...memory.keys()]) {
        if (key.startsWith(keyPrefix)) memory.delete(key);
      }
      return true;
    }
    if (!(await prepareRedis())) return false;

    try {
      const matched = [];
      for await (const key of redis.scanIterator({
        MATCH: `${fullKey(keyPrefix)}*`,
        COUNT: 100,
      })) {
        matched.push(key);
        if (matched.length >= 100) await redis.del(...matched.splice(0));
      }
      if (matched.length > 0) await redis.del(...matched);
      return true;
    } catch (error) {
      markRedisUnavailable('redis-del-prefix', error);
      return false;
    }
  }

  async function getVersion(entity) {
    if (!redis) return memoryVersions.get(entity) || 0;
    const version = await get(`${entity}:version`);
    const parsed = Number(version);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
  }

  async function bumpVersion(entity) {
    if (!enabled) return 0;
    if (!redis) {
      const next = (memoryVersions.get(entity) || 0) + 1;
      memoryVersions.set(entity, next);
      return next;
    }
    if (!(await prepareRedis())) return 0;

    try {
      return await redis.incr(fullKey(`${entity}:version`));
    } catch (error) {
      markRedisUnavailable('redis-bump-version', error);
      return 0;
    }
  }

  async function wrap(key, ttlSeconds, fetchFn) {
    if (!enabled) return fetchFn();
    const cached = await get(key);
    if (cached !== undefined) return cached;

    const value = await fetchFn();
    await set(key, value, ttlSeconds);
    return value;
  }

  return {
    enabled,
    get,
    set,
    del,
    delByPrefix,
    wrap,
    bumpVersion,
    getVersion,
    async close() {
      if (redis) redis.disconnect();
    },
  };
}

async function buildListCacheKey(cache, entity, filters) {
  const version = await readVersion(cache, entity);
  const hash = createHash('sha256').update(stableStringify(filters)).digest('hex').slice(0, 20);
  return `${entity}:list:v${version}:${hash}`;
}

async function buildVersionedCacheKey(cache, entity, identifier) {
  const version = await readVersion(cache, `${entity}:${identifier}`);
  return `${entity}:${identifier}:v${version}`;
}

async function readVersion(cache, entity) {
  if (!cache) return 0;
  if (typeof cache.getVersion === 'function') return cache.getVersion(entity);
  const parsed = Number(await cache.get(`${entity}:version`));
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
}

module.exports = {
  createCache,
  buildListCacheKey,
  buildVersionedCacheKey,
};
