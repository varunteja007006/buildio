# Caching Strategies — Deep Dive

> **Interview one-liner**: "Cache-aside for reads, write-through for consistency, write-behind for write-heavy workloads. Invalidation is the hard part."

---

## Why Caching Matters (The Numbers to Quote)

```
PostgreSQL query:     ~5-50ms
Redis cache hit:      ~0.5-1ms      ← 50x faster
In-memory (Map):      ~0.001ms      ← 5000x faster
No cache at 10K RPM:  50ms × 10,000 = 500 seconds of DB time per minute
With 95% cache hit:   only 500 queries hit DB = 25 seconds
```

**Interview fact**: "A 95% cache hit ratio means the DB handles 20x less load."

---

## The 5 Caching Strategies (MEMORISE THESE)

### 1. Cache-Aside (Lazy Loading) — THE MOST COMMON

```
App checks cache first → miss → query DB → store in cache → return

Read:
  1. App: redis.get("product:42")
  2. Cache MISS
  3. App: SELECT * FROM products WHERE id = 42
  4. App: redis.setex("product:42", 3600, data)
  5. Return data

Next read:
  1. App: redis.get("product:42")
  2. Cache HIT → return immediately (skip DB)
```

```javascript
// Cache-Aside in Node.js — you'll use this 90% of the time
async function getProduct(id) {
  const cacheKey = `product:${id}`;

  // 1. Try cache first
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);  // Cache HIT — 1ms
  }

  // 2. Cache MISS — go to DB
  const { rows } = await pool.query(
    'SELECT * FROM products WHERE id = $1', [id]
  );

  if (rows.length === 0) {
    // Cache the "not found" too — prevents repeated DB queries for non-existent items
    await redis.setex(cacheKey, 300, JSON.stringify(null));  // 5 min for nulls
    return null;
  }

  // 3. Store in cache for next time
  await redis.setex(cacheKey, 3600, JSON.stringify(rows[0]));  // 1 hour TTL

  return rows[0];
}
```

**When to use**: Most read-heavy endpoints. Products, user profiles, config.

**Downside**: First request is always slow (cold cache). Stale data until TTL expires.

---

### 2. Write-Through — Write to Cache AND DB Together

```
Write:
  1. App writes to cache AND DB at the same time
  2. Cache is always up-to-date

Read:
  1. Always from cache (it's always fresh)
```

```javascript
// Write-Through
async function updateProduct(id, data) {
  // Write to DB
  const { rows } = await pool.query(
    'UPDATE products SET name=$1, price=$2 WHERE id=$3 RETURNING *',
    [data.name, data.price, id]
  );

  // Write to cache AT THE SAME TIME
  await redis.setex(`product:${id}`, 3600, JSON.stringify(rows[0]));

  return rows[0];
}

// Every read is a cache hit now
async function getProduct(id) {
  const cached = await redis.get(`product:${id}`);
  return cached ? JSON.parse(cached) : null;
  // If cache is empty, means product doesn't exist (or cache was flushed)
}
```

**When to use**: Data that's read after every write (user profile updates, settings).

**Downside**: Extra latency on writes (write to both). Unused data fills cache.

---

### 3. Write-Behind (Write-Back) — Write Cache First, DB Later

```
Write:
  1. App writes to cache (fast!)
  2. Cache asynchronously writes to DB in the background
  3. User gets instant response

Risk: If cache dies before writing to DB → DATA LOSS
```

```javascript
// Write-Behind with a queue
async function recordPageView(userId, pageUrl) {
  // Write to Redis immediately (sub-millisecond)
  await redis.lpush('pageviews:queue', JSON.stringify({
    userId, pageUrl, timestamp: Date.now()
  }));
  // Don't write to DB here — too slow for high-volume events
}

// Background worker flushes to DB in batches (every 5 seconds)
setInterval(async () => {
  const batch = [];
  let item;

  // Drain up to 1000 items from queue
  while (batch.length < 1000 && (item = await redis.rpop('pageviews:queue'))) {
    batch.push(JSON.parse(item));
  }

  if (batch.length > 0) {
    // Bulk insert — much faster than 1000 individual inserts
    const values = batch.map(b =>
      `('${b.userId}', '${b.pageUrl}', ${b.timestamp})`
    ).join(',');
    await pool.query(`INSERT INTO pageviews (user_id, url, ts) VALUES ${values}`);
    console.log(`Flushed ${batch.length} pageviews to DB`);
  }
}, 5000);
```

**When to use**: High-volume writes where occasional data loss is OK (analytics, logs, metrics).

**Downside**: Risk of data loss. Added complexity.

---

### 4. Read-Through — Cache Loads Itself

```
Read:
  1. App asks cache for data
  2. Cache itself queries DB if missing (app doesn't know about DB)
  3. Cache returns data

Difference from Cache-Aside: the CACHE is responsible for loading, not the app.
```

**Interview note**: This is usually a framework/library feature (like Hibernate's L2 cache), not something you build by hand in Node.js. Cache-aside is the Node.js native pattern.

---

### 5. Refresh-Ahead — Proactive Reload

```
Data is about to expire (TTL 80% elapsed) → cache proactively re-fetches from DB
The next read gets fresh data instantly (no cold cache at expiry)
```

```javascript
// Refresh-ahead: extend cache before it expires
async function getProductWithRefresh(id) {
  const cacheKey = `product:${id}`;
  const ttl = await redis.ttl(cacheKey);
  const cached = await redis.get(cacheKey);

  if (cached) {
    // If less than 20% TTL remaining, refresh in background
    if (ttl > 0 && ttl < 720) {  // 3600 * 0.2 = 720 seconds
      // Fire-and-forget: don't block the response
      refreshCache(id).catch(err => console.error('Refresh failed:', err));
    }
    return JSON.parse(cached);
  }

  // Full cache miss
  return loadAndCache(id);
}

async function refreshCache(id) {
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  if (rows.length > 0) {
    await redis.setex(`product:${id}`, 3600, JSON.stringify(rows[0]));
  }
}
```

**When to use**: High-traffic keys where a cache miss causes noticeable latency spikes.

---

## Cache Invalidation — "The Hardest Problem in CS"

### Strategy 1: TTL (Time-To-Live)

```javascript
// Data expires after fixed time — simplest
await redis.setex('product:42', 3600, data);  // 1 hour

// Pros: Simple. Self-cleaning.
// Cons: Stale data for up to TTL duration.
```

**Choose TTL based on tolerance:**

| Data | TTL | Why |
| --- | --- | --- |
| Product listings | 5-15 min | Prices change, but not every second |
| User profile | 1 hour | Rarely changes |
| Stock price | 0 (no cache) | Must be real-time |
| Config/settings | 24 hours | Almost never changes |
| Search results | 1-5 min | Good enough for discovery |

### Strategy 2: Event-Based Invalidation

```javascript
// When product is updated, DELETE the cache immediately
async function updateProduct(id, data) {
  await pool.query('UPDATE products SET price = $1 WHERE id = $2', [data.price, id]);

  // Invalidate specific key
  await redis.del(`product:${id}`);

  // Invalidate pattern (all product list caches)
  await invalidatePattern('products:list:*');
}

// Pattern invalidation with SCAN (NEVER use KEYS in production!)
async function invalidatePattern(pattern) {
  let cursor = '0';
  do {
    const [newCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
    cursor = newCursor;
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } while (cursor !== '0');
}
```

### Strategy 3: Version Keys

```javascript
// Instead of deleting cache, bump a version
async function updateProduct(id, data) {
  await pool.query('UPDATE products SET price = $1 WHERE id = $2', [data.price, id]);
  await redis.incr('products:version');  // Bump version
}

async function getProductList(page) {
  const version = await redis.get('products:version') || '0';
  const cacheKey = `products:list:${page}:v${version}`;

  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  // Old version keys naturally expire via TTL
  const data = await pool.query('SELECT * FROM products LIMIT 20 OFFSET $1', [(page - 1) * 20]);
  await redis.setex(cacheKey, 3600, JSON.stringify(data.rows));
  return data.rows;
}
```

---

## The Thundering Herd Problem

```
Cache key expires → 10,000 requests arrive at same time → ALL query DB → DB overwhelmed

Timeline:
  T=0:    cache "product:hot-item" expires
  T=0.001: Request 1 → cache miss → queries DB
  T=0.002: Request 2 → cache miss → queries DB  (Request 1 hasn't cached yet!)
  T=0.003: Request 3 → cache miss → queries DB
  ...
  T=0.010: 10,000 requests all querying DB simultaneously
  T=0.500: DB falls over
```

### Solution: Distributed Lock

```javascript
async function getProductSafe(id) {
  const cacheKey = `product:${id}`;
  const lockKey = `lock:${cacheKey}`;

  // 1. Try cache
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  // 2. Cache miss — try to acquire lock
  const acquired = await redis.set(lockKey, '1', 'EX', 10, 'NX');
  // NX = only set if key doesn't exist (atomic)

  if (acquired) {
    // 3. I have the lock — I'll refresh the cache
    try {
      const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
      await redis.setex(cacheKey, 3600, JSON.stringify(rows[0]));
      return rows[0];
    } finally {
      await redis.del(lockKey);  // Release lock
    }
  } else {
    // 4. Someone else is refreshing — wait and retry
    await new Promise(resolve => setTimeout(resolve, 100));
    return getProductSafe(id);  // Retry — cache should be populated now
  }
}
```

---

## Multi-Level Caching (L1 + L2)

```
Request → L1 (in-memory, same process) → L2 (Redis, shared) → DB

L1: process memory (Map/LRU) — 0.001ms, but per-instance
L2: Redis — 1ms, shared across all instances
DB: PostgreSQL — 5-50ms
```

```javascript
const LRU = require('lru-cache');

// L1: in-process cache (each Node.js instance has its own)
const l1Cache = new LRU({
  max: 500,           // Max 500 items
  ttl: 60 * 1000,     // 1 minute (short! because local, can't be invalidated externally)
});

async function getProduct(id) {
  const key = `product:${id}`;

  // L1: check in-memory first (fastest)
  let data = l1Cache.get(key);
  if (data) return data;

  // L2: check Redis (fast, shared across instances)
  const cached = await redis.get(key);
  if (cached) {
    data = JSON.parse(cached);
    l1Cache.set(key, data);  // Promote to L1
    return data;
  }

  // L3: DB (slow but authoritative)
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  data = rows[0];

  if (data) {
    await redis.setex(key, 3600, JSON.stringify(data));  // Store in L2
    l1Cache.set(key, data);  // Store in L1
  }

  return data;
}
```

---

## Cache at Every Layer (The SA View)

```
Browser Cache:    Cache-Control: max-age=60   (client never asks server)
CDN Cache:        Edge caches (Cloudflare, CloudFront) — global
Reverse Proxy:    NGINX proxy_cache
App L1 Cache:     In-memory LRU (per instance)
App L2 Cache:     Redis (shared cluster)
DB Query Cache:   PostgreSQL prepared statements, buffer pool
```

---

## Interview Scenarios

### "Your API is slow, how do you fix it?"

> "First, I'd check the p95 latency to find the bottleneck. If it's DB queries, I'd add **cache-aside with Redis** — most reads become 1ms instead of 50ms. I'd use a **95% cache hit ratio** as my target. For hot keys, I'd add an **in-memory L1 cache** with a 60s TTL in front of Redis. For invalidation, I'd use event-based — when data changes, delete the cache key immediately."

### "How do you handle cache and DB being out of sync?"

> "Three approaches depending on tolerance: 1) **TTL-based** — accept up to N seconds of staleness. 2) **Write-through** — update cache and DB together on every write. 3) **Event-driven invalidation** — delete cache on write, next read populates fresh data. For financial data, I'd use write-through. For product catalogs, TTL is fine."

### "What if Redis goes down?"

> "The app should degrade gracefully, not crash. I wrap all cache calls in try-catch — if Redis is down, bypass cache and query DB directly. It'll be slower but functional. The circuit breaker pattern prevents hanging on Redis timeouts."

```javascript
// Graceful degradation
async function getProductSafe(id) {
  try {
    const cached = await redis.get(`product:${id}`);
    if (cached) return JSON.parse(cached);
  } catch (err) {
    // Redis is down — log it, don't crash
    console.error('Cache unavailable:', err.message);
  }

  // Fallback to DB — always works
  const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
  return rows[0];
}
```

---

## Quick Reference Table

| Strategy | Read Cost | Write Cost | Consistency | Use When |
| --- | --- | --- | --- | --- |
| Cache-Aside | Fast after first | No extra | Stale until TTL | 90% of cases |
| Write-Through | Always fast | Slower (double write) | Always fresh | Read-after-write needed |
| Write-Behind | Always fast | Fastest (async) | Risk of loss | High-volume writes (analytics) |
| Refresh-Ahead | Always fast | Background | Fresh (proactive) | Hot keys, predictable access |
