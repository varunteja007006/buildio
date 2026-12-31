# Performance Design

> **Interview one-liner**: "Measure with percentiles (p50, p95, p99), not averages. Optimise with: caching, async processing, indexing, connection pooling, CDN."

---

## Percentiles — The Only Way to Measure Performance

```
AVERAGE is a lie:
  9 requests take 10ms, 1 request takes 10,000ms
  Average = 1,009ms  ← tells you almost nothing

PERCENTILES tell the truth:
  p50 = 10ms     ← half of requests faster than this
  p95 = 10ms     ← 95% of requests faster than this
  p99 = 10,000ms ← 1% of users wait 10 seconds (!)

  The p99 reveals the WORST user experience.
```

**Interview line**: "I always set targets for p50, p95, and p99 — not average. Amazon found that every 100ms of latency costs 1% of sales. The p99 is what your most valuable customers experience."

### Latency Budget — Allocate Time Per Layer

```
Total p99 target: 300ms for the checkout API

  DNS resolve:        ~5ms    (cached)
  TCP + TLS:          ~20ms   (keep-alive, reused)
  Load Balancer:      ~2ms
  NGINX proxy:        ~1ms
  Express middleware:  ~5ms    (auth, validation)
  Business logic:     ~10ms
  DB query:           ~30ms   (indexed)
  Redis cache:        ~2ms
  Serialisation:      ~5ms
  Network back:       ~20ms
  ─────────────────────────
  Total:              ~100ms  ← within budget ✅

  Buffer for spikes:  200ms   remaining
```

---

## The Performance Toolkit (Node.js)

### 1. Connection Pooling — Free Performance

```javascript
// BAD: new connection per query
app.get('/products', async (req, res) => {
  const client = new Client({ connectionString: DB_URL });
  await client.connect();      // TCP + TLS + Auth = 50ms
  const result = await client.query('SELECT * FROM products');
  await client.end();           // Another round trip
  res.json(result.rows);        // Total: 50ms overhead PER REQUEST
});

// GOOD: connection pool
const pool = new Pool({ max: 20, connectionString: DB_URL });

app.get('/products', async (req, res) => {
  const result = await pool.query('SELECT * FROM products');
  res.json(result.rows);        // Pool already has a warm connection: ~1ms overhead
});
```

### 2. Async Processing — Don't Make Users Wait

```javascript
// BAD: user waits for everything
app.post('/orders', async (req, res) => {
  const order = await createOrder(req.body);      // 20ms  — must wait
  await sendConfirmationEmail(order);              // 3000ms — user can't wait!
  await updateAnalytics(order);                    // 500ms — user doesn't care
  await notifyWarehouse(order);                    // 200ms — async is fine
  res.json(order);  // 3720ms total 😱
});

// GOOD: do only critical work synchronously
app.post('/orders', async (req, res) => {
  const order = await createOrder(req.body);       // 20ms (must wait)

  // Queue non-critical work (user doesn't wait)
  await queue.addBulk([
    { name: 'send-email', data: { orderId: order.id } },
    { name: 'update-analytics', data: { orderId: order.id } },
    { name: 'notify-warehouse', data: { orderId: order.id } },
  ]);

  res.status(201).json(order);  // 25ms ✅
});
```

### 3. Pagination — Never Return Everything

```javascript
// BAD: returns 1 million products
app.get('/products', async (req, res) => {
  const result = await pool.query('SELECT * FROM products');
  res.json(result.rows);  // 50MB response, 10 seconds
});

// GOOD: cursor-based pagination
app.get('/products', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);  // Cap at 100
  const cursor = req.query.cursor;

  let query = 'SELECT * FROM products';
  const params = [];

  if (cursor) {
    query += ' WHERE id > $1';
    params.push(cursor);
  }

  query += ' ORDER BY id ASC LIMIT $' + (params.length + 1);
  params.push(limit + 1);  // Fetch one extra to know if there's more

  const { rows } = await pool.query(query, params);
  const hasMore = rows.length > limit;
  const data = rows.slice(0, limit);

  res.json({
    data,
    nextCursor: hasMore ? data[data.length - 1].id : null,
  });
});
```

### 4. Response Compression

```javascript
const compression = require('compression');

app.use(compression({
  threshold: 1024,    // Only compress responses > 1KB
  level: 6,           // Compression level (1=fast, 9=best, 6=balanced)
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  },
}));
// A 500KB JSON response → ~50KB with gzip = 10x less bandwidth
```

### 5. Streaming Large Responses

```javascript
// BAD: load everything into memory
app.get('/export', async (req, res) => {
  const result = await pool.query('SELECT * FROM orders');  // 500MB in memory!
  res.json(result.rows);
});

// GOOD: stream rows
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');
const QueryStream = require('pg-query-stream');

app.get('/export', async (req, res) => {
  const client = await pool.connect();
  const query = new QueryStream('SELECT * FROM orders');
  const dbStream = client.query(query);

  res.setHeader('Content-Type', 'application/json');
  res.write('[');

  let first = true;
  const transform = new Transform({
    objectMode: true,
    transform(row, encoding, callback) {
      const prefix = first ? '' : ',';
      first = false;
      callback(null, prefix + JSON.stringify(row));
    },
  });

  dbStream.pipe(transform).pipe(res, { end: false });
  dbStream.on('end', () => {
    res.end(']');
    client.release();
  });
});
```

---

## The Performance Optimisation Checklist

```
Layer 1 — Network:
  ☐ CDN for static assets (images, CSS, JS)
  ☐ gzip/brotli compression enabled
  ☐ HTTP/2 enabled (multiplexing)
  ☐ Keep-alive connections (not opening new TCP per request)

Layer 2 — Application:
  ☐ Connection pooling for DB and Redis
  ☐ Async processing for non-critical work (emails, analytics)
  ☐ Pagination on all list endpoints
  ☐ Request validation early (fail fast)
  ☐ Response serialisation optimised (no unnecessary fields)

Layer 3 — Data:
  ☐ Proper indexes on all query paths
  ☐ N+1 queries eliminated (use JOINs or batch loading)
  ☐ Redis cache for hot data (cache-aside)
  ☐ EXPLAIN ANALYZE on slow queries
  ☐ Read replicas for read-heavy workloads

Layer 4 — Infrastructure:
  ☐ Auto-scaling configured (CPU/memory thresholds)
  ☐ Right-sized instances (not over-provisioned)
  ☐ Regional deployment close to users
```

---

## Interview Scenario

### "The API is slow. Walk me through how you'd fix it."

> "Structured approach: 1) **Measure** — check p50/p95/p99 latency and find the bottleneck. Is it DB queries (check slow query log), network (check time-to-first-byte), or application code (profile CPU)? 2) **Quick wins** — add missing DB indexes, enable connection pooling, add Redis cache for hot data. 3) **Architecture** — if queries are too complex, add read replicas or precompute views (CQRS). If the workload is CPU-heavy, offload to worker threads or a separate service. 4) **Monitor** — set p99 alerts so we catch regressions early."

---

## Key Takeaways

1. **Measure with p50/p95/p99** — never use averages
2. **Set a latency budget** — allocate time per layer, identify bottleneck
3. **Async everything non-critical** — user only waits for what they need
4. **Connection pool always** — reuse TCP connections to DB and Redis
5. **Cache hot data** — Redis turns 50ms queries into 1ms reads
6. **Paginate everything** — never return unbounded data
