# Handling Requests During Downtime

> What happens when your server goes down? How do you ensure no requests are lost? How do you recover gracefully? This is where SA separates from developer thinking.

---

## The Core Problem

Your server handles 1,000 requests/second. At 2 AM, a deployment goes wrong. Server goes down for 90 seconds. What happens to those 1,500 requests?

```
No resilience architecture:
  1,500 requests → ❌ Error → Users get "Connection Refused" or 502
  Users retry, servers come back overwhelmed → 🔥 Cascading failure

Good resilience architecture:
  1,500 requests → Queue → Processed when server recovers
                 → Retry → Succeeds on second attempt
                 → Circuit Breaker → Fail fast, recover gracefully
```

---

## Strategy 1 — Graceful Shutdown (The Starting Point)

Before thinking about downtime, think about planned deploys. A graceful shutdown ensures in-flight requests finish before the process exits.

```
WITHOUT graceful shutdown:
  Deploy → kill process → 47 in-flight requests → ❌ interrupted mid-processing

WITH graceful shutdown:
  Deploy → SIGTERM signal → stop accepting NEW requests → finish existing → exit cleanly
```

### How It Works

```javascript
// src/index.js
const server = app.listen(3000);

// Graceful shutdown handler
const shutdown = async (signal) => {
  console.log(`${signal} received — starting graceful shutdown`);

  // 1. Stop accepting new connections
  server.close(async () => {
    console.log('HTTP server closed — no new requests accepted');

    try {
      // 2. Wait for in-flight requests to finish (server.close() does this)
      // 3. Close database connection pool
      await pool.end();
      console.log('DB pool closed');

      // 4. Close Redis connection
      await redis.quit();
      console.log('Redis closed');

      // 5. Exit cleanly
      process.exit(0);
    } catch (err) {
      console.error('Error during shutdown:', err);
      process.exit(1);
    }
  });

  // Force exit after 30 seconds — never hang forever
  setTimeout(() => {
    console.error('Forced exit after 30s timeout');
    process.exit(1);
  }, 30_000);
};

process.on('SIGTERM', () => shutdown('SIGTERM')); // Kubernetes sends this
process.on('SIGINT', () => shutdown('SIGINT'));   // Ctrl+C in dev
```

### In Kubernetes / Cloud

```
Deploy new version →
  K8s sends SIGTERM to old pod →
  Pod stops taking new requests (removed from load balancer) →
  Pod finishes current requests →
  Pod exits →
  Zero dropped requests
```

This is why `readinessProbe` and `livenessProbe` in Kubernetes exist:

- **Readiness**: "Am I ready to receive traffic?" — if false, LB removes you
- **Liveness**: "Am I healthy?" — if false, K8s restarts you

---

## Strategy 2 — Load Balancer Health Checks + Automatic Failover

When a server goes down, the load balancer should detect it and stop sending traffic there.

```
Normal:                          During Downtime:

Client → LB → Server A ✅        Client → LB → [Server A ❌ removed]
              Server B ✅                       Server B ✅
              Server C ✅                       Server C ✅
```

### NGINX Passive Health Check

```nginx
upstream backend {
  server 10.0.0.1:3000;
  server 10.0.0.2:3000;
  server 10.0.0.3:3000;

  # If a server fails: mark it down for 30s, retry after
  # max_fails: how many failures before marking down
  # fail_timeout: how long to mark as down + window to count failures
  server 10.0.0.1:3000 max_fails=3 fail_timeout=30s;
}

server {
  location / {
    proxy_pass http://backend;

    # What counts as a failure:
    proxy_next_upstream error timeout http_500 http_502 http_503 http_504;

    # How many servers to try before giving up
    proxy_next_upstream_tries 2;

    # Timeout waiting for backend
    proxy_connect_timeout 5s;
    proxy_read_timeout    30s;
  }
}
```

### Your Health Endpoint (Critical)

```javascript
// src/routes/health.js
const router = require('express').Router();

router.get('/health/live', (req, res) => {
  // Liveness check — am I running?
  // Only fails if the process should be RESTARTED
  res.status(200).json({ status: 'alive' });
});

router.get('/health/ready', async (req, res) => {
  // Readiness check — can I serve traffic?
  // Fails if I shouldn't receive new requests
  const checks = {};
  let isReady = true;

  try {
    await pool.query('SELECT 1');
    checks.database = 'ok';
  } catch (err) {
    checks.database = 'error';
    isReady = false;  // No DB = can't serve requests
  }

  try {
    await redis.ping();
    checks.cache = 'ok';
  } catch (err) {
    checks.cache = 'degraded';  // No cache = still able to serve (degraded)
    // Don't set isReady = false for cache — app can work without it
  }

  const statusCode = isReady ? 200 : 503;
  res.status(statusCode).json({ status: isReady ? 'ready' : 'not ready', checks });
});
```

---

## Strategy 3 — Message Queues (Don't Lose Requests)

The most powerful tool for guaranteed request processing: put requests in a **queue** before processing.

```
WITHOUT Queue:
  Client → API → Process synchronously → Response
            ↑
          If server dies mid-process → request lost

WITH Queue:
  Client → API → Put in Queue → Response "accepted" (202)
                     ↓
               Worker processes from Queue
                     ↑
               If worker dies → message stays in queue, another worker picks it up
```

### When to Use a Queue

| Use Case | Queue | Direct |
| --- | --- | --- |
| Send email | ✅ Queue | ❌ |
| Generate PDF/report | ✅ Queue | ❌ |
| Process payment | ✅ Queue | ❌ |
| Third-party API (slow/flaky) | ✅ Queue | ❌ |
| Get user profile | ❌ | ✅ Direct |
| Search products | ❌ | ✅ Direct |
| Login | ❌ | ✅ Direct |

### Simple Queue with Redis (BullMQ)

```javascript
// Install: npm install bullmq

// Producer (API endpoint) — puts job in queue
const { Queue } = require('bullmq');
const emailQueue = new Queue('emails', {
  connection: { host: 'localhost', port: 6379 }
});

app.post('/orders', async (req, res) => {
  // 1. Save order to DB (synchronous — must succeed)
  const order = await createOrder(req.body);

  // 2. Queue the email (async — will be processed separately)
  await emailQueue.add('order-confirmation', {
    orderId: order.id,
    userEmail: req.user.email,
    items: order.items,
  }, {
    attempts: 3,          // Retry up to 3 times
    backoff: {
      type: 'exponential',
      delay: 2000,        // 2s, 4s, 8s between retries
    },
  });

  // 3. Return immediately — don't wait for email to send
  res.status(201).json({ orderId: order.id, status: 'processing' });
});
```

```javascript
// Consumer (Worker) — processes jobs from queue
const { Worker } = require('bullmq');

const emailWorker = new Worker('emails', async (job) => {
  const { orderId, userEmail, items } = job.data;

  console.log(`Processing email for order ${orderId}, attempt ${job.attemptsMade + 1}`);

  await sendEmail({
    to: userEmail,
    subject: `Order #${orderId} Confirmed`,
    body: formatOrderEmail(items),
  });

  console.log(`Email sent for order ${orderId}`);
  // Job marked complete — removed from queue

}, {
  connection: { host: 'localhost', port: 6379 },
  concurrency: 5,  // Process 5 emails at the same time
});

emailWorker.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed after all retries:`, err.message);
  // Alert ops team, move to dead letter queue
});

emailWorker.on('completed', (job) => {
  console.log(`Job ${job.id} completed`);
});
```

### What Happens During Downtime?

```
Email service is down for 10 minutes →
  200 emails arrive in queue →
  Workers fail to process, jobs are retried (exponential backoff) →
  Email service comes back up →
  Workers process all 200 queued emails →
  No emails lost ✅
```

---

## Strategy 4 — Circuit Breaker (Fail Fast, Recover Gracefully)

Without a circuit breaker:

```
Your API → calls Payment Service (which is down)
         → waits 30 seconds for timeout
         → fails
         → every request hangs for 30s
         → your thread pool exhausts
         → YOUR service goes down too
         → 💥 Cascading failure
```

With a circuit breaker:

```
Your API → Circuit Breaker (OPEN — payment is down)
         → immediately returns error (no waiting)
         → your service stays healthy
         → after 30s, breaker "half-opens" (tests one request)
         → if payment recovers, breaker CLOSES → traffic flows again
```

### States

```
        All healthy            First failure
        ────────────►  CLOSED  ──────────────►  OPEN
                         ▲                        │
                         │    timeout passes       │
                         └─── HALF-OPEN ◄─────────┘
                              (test one request)
                              Success → CLOSED
                              Failure → OPEN again
```

### Circuit Breaker in Node.js

```javascript
// Install: npm install opossum

const CircuitBreaker = require('opossum');
const axios = require('axios');

// The fragile function we want to protect
async function callPaymentService(paymentData) {
  const response = await axios.post('https://payment-api.com/charge', paymentData, {
    timeout: 5000,
  });
  return response.data;
}

// Wrap it in a circuit breaker
const breaker = new CircuitBreaker(callPaymentService, {
  timeout: 5000,       // If takes longer than 5s, count as failure
  errorThresholdPercentage: 50,  // 50% failure rate → open circuit
  resetTimeout: 30000, // After 30s, try one request (half-open)
  volumeThreshold: 5,  // Need at least 5 calls before tripping
});

breaker.on('open', () => console.log('🔴 Circuit OPEN — payment service is down'));
breaker.on('halfOpen', () => console.log('🟡 Circuit HALF-OPEN — testing payment service'));
breaker.on('close', () => console.log('🟢 Circuit CLOSED — payment service is back'));

// Fallback — what to do when circuit is open
breaker.fallback((paymentData) => {
  // Don't fail completely — queue it for retry later
  return { status: 'queued', message: 'Payment will be processed shortly' };
});

// Use it
app.post('/checkout', async (req, res) => {
  try {
    const result = await breaker.fire(req.body.payment);
    res.json(result);
  } catch (err) {
    res.status(503).json({ error: 'Payment temporarily unavailable' });
  }
});

// Monitor the breaker
app.get('/health/circuit', (req, res) => {
  res.json({
    payment: {
      state: breaker.opened ? 'open' : breaker.halfOpen ? 'half-open' : 'closed',
      stats: breaker.stats,
    }
  });
});
```

---

## Strategy 5 — Retry with Exponential Backoff

Simple retries: immediate → hammers failing server → makes it worse.

Exponential backoff: each retry waits longer → gives server time to recover.

```
Retry 1: wait 1s
Retry 2: wait 2s
Retry 3: wait 4s
Retry 4: wait 8s   ← jitter added so all clients don't retry simultaneously
Retry 5: give up, throw error
```

```javascript
// Retry utility with exponential backoff + jitter
async function withRetry(fn, options = {}) {
  const {
    maxAttempts = 3,
    baseDelayMs = 1000,
    maxDelayMs = 30000,
    retryOn = (err) => true,  // Retry on any error by default
  } = options;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const isLast = attempt === maxAttempts;

      if (isLast || !retryOn(err)) {
        throw err;  // Don't retry client errors (400, 401, 403, 404)
      }

      // Exponential backoff: 1s, 2s, 4s, 8s...
      const exponentialDelay = baseDelayMs * Math.pow(2, attempt - 1);

      // Jitter: randomise ±25% to avoid thundering herd
      const jitter = exponentialDelay * 0.25 * (Math.random() * 2 - 1);
      const delay = Math.min(exponentialDelay + jitter, maxDelayMs);

      console.log(`Attempt ${attempt} failed: ${err.message}. Retrying in ${Math.round(delay)}ms`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
}

// Usage — retry DB queries
const result = await withRetry(
  () => pool.query('SELECT * FROM products WHERE id = $1', [id]),
  {
    maxAttempts: 3,
    baseDelayMs: 500,
    retryOn: (err) => err.code !== '23505', // Don't retry unique constraint violations
  }
);

// Usage — retry external API calls
const paymentResult = await withRetry(
  () => axios.post('https://payment-api.com/charge', data),
  {
    maxAttempts: 3,
    retryOn: (err) => {
      const status = err.response?.status;
      // Only retry server errors (5xx), not client errors (4xx)
      return !status || status >= 500;
    },
  }
);
```

---

## Strategy 6 — Idempotency (Safe to Retry)

Retry creates a new problem: what if the first request succeeded but the response was lost?

```
Client → POST /payment  →  Server processes it ✅
       ← [network drops] ← Server response lost

Client thinks it failed → retries
Client → POST /payment  →  Charge twice! 💸
```

Solution: **Idempotency keys** — the client sends a unique key; the server deduplicates.

```javascript
// Client sends a unique key with the request
// If the server already processed this key, return the cached result
app.post('/payments', async (req, res) => {
  const idempotencyKey = req.headers['x-idempotency-key'];

  if (!idempotencyKey) {
    return res.status(400).json({ error: 'x-idempotency-key header required' });
  }

  // Check if we already processed this request
  const cached = await redis.get(`idempotency:${idempotencyKey}`);
  if (cached) {
    // Return the same response we sent last time
    return res.status(200).json(JSON.parse(cached));
  }

  // Process the payment
  const result = await processPayment(req.body);

  // Cache the result for 24 hours
  await redis.setex(
    `idempotency:${idempotencyKey}`,
    86400,
    JSON.stringify(result)
  );

  res.status(201).json(result);
});
```

Client generates the key:

```javascript
// Client-side: generate a unique key per logical operation
const { v4: uuidv4 } = require('uuid');

// Generate ONCE per user action, persist it (so retries use same key)
const idempotencyKey = uuidv4();

await axios.post('/payments', paymentData, {
  headers: { 'x-idempotency-key': idempotencyKey },
  // If this fails, retry with the SAME key
});
```

---

## Strategy 7 — Bulkhead Pattern (Isolate Failures)

Named after ship compartments — if one compartment floods, others stay dry.

```
WITHOUT bulkhead:
  All requests share one connection pool (20 connections)
  Slow /reports endpoint uses all 20 → /login has no connections → Login fails!

WITH bulkhead:
  /reports → pool of 5 connections
  /login   → pool of 10 connections
  /api     → pool of 15 connections
  Slow reports can't starve login
```

```javascript
// Separate pools for different criticality levels
const criticalPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,  // Critical paths (auth, payments) get 10 connections
  idleTimeoutMillis: 10000,
});

const standardPool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,   // Standard reads get 5 connections
  idleTimeoutMillis: 30000,
});

const reportPool = new Pool({
  connectionString: process.env.DATABASE_READ_REPLICA_URL,
  max: 3,   // Heavy reports get only 3 connections on a read replica
  idleTimeoutMillis: 60000,
});

// Route requests to appropriate pool
app.post('/login', async (req, res) => {
  const result = await criticalPool.query(...); // Fast, protected connections
});

app.get('/reports/monthly', async (req, res) => {
  const result = await reportPool.query(...);   // Slow, can't starve other pools
});
```

---

## The Downtime Survival Checklist

```
BEFORE traffic hits your server:
  ✅ Load balancer with health checks configured
  ✅ Multiple instances (at least 2, ideally 3+)
  ✅ Auto-scaling configured (scale up when load increases)

IN your server:
  ✅ Graceful shutdown on SIGTERM
  ✅ /health/live and /health/ready endpoints
  ✅ Connection pool limits set correctly
  ✅ Request timeouts configured (don't hang forever)
  ✅ Bulkhead: separate pools for critical vs non-critical

FOR downstream dependencies:
  ✅ Circuit breaker for external services
  ✅ Retry with exponential backoff
  ✅ Idempotency keys on state-changing operations
  ✅ Queue for async operations (email, notifications, reports)
  ✅ Fallback responses (cached data, degraded mode)

FOR observability (knowing about downtime fast):
  ✅ Alerting on error rate spike
  ✅ Alerting on p99 latency spike
  ✅ Alerting on queue depth growing
  ✅ Structured logs with correlation IDs
```

---

## Putting It All Together: What Happens During a 90-Second Outage

```
T=0:   Server A crashes

T=0s:  Load balancer health check fails for Server A
T=5s:  After 3 failed health checks, LB stops routing to Server A
       All traffic now goes to Server B and C

T=0-5s: ~8 requests hit dead Server A
         → NGINX proxy_next_upstream kicks in
         → These are retried on Server B/C automatically
         → 0 requests lost ✅

T=5-90s: 1,400 requests hit Server B and C
          → Auto-scaling triggered (CPU > 70%)
          → Server D starts (takes ~60s to be ready)
          → Async jobs (emails, reports) stack in queue
          → Circuit breakers for external services may open
            (external services also stressed)

T=65s:  Server D is ready, LB adds it to rotation
T=90s:  Server A rebooted, health check passes, LB re-adds it

T=90-120s: Queue drains — all pending emails/jobs processed
            Circuit breakers half-open, test links, close

T=120s: System fully recovered.
        Total user-visible errors: ~8 (the 5s before LB detected failure)
        Total dropped requests: 0
        Total lost jobs: 0
```

**That's the goal of resilience architecture.**

---

## Key Concepts Summary

| Pattern | Problem Solved | Cost |
| --- | --- | --- |
| Graceful Shutdown | In-flight requests dropped on deploy | Low |
| Health Checks + LB | Traffic sent to dead servers | Low |
| Message Queue | Lost async work during downtime | Medium |
| Circuit Breaker | Cascading failures from downstream | Medium |
| Retry + Backoff | Transient failures lost permanently | Low |
| Idempotency | Duplicate processing on retry | Medium |
| Bulkhead | One slow path kills all paths | Medium |
| Multiple Instances | Single point of failure | High (infra cost) |
