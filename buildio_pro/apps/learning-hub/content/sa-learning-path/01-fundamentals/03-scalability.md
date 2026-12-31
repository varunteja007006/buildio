# 1.3 — Scalability: Vertical vs Horizontal

> Scalability is the system's ability to handle increased load. Your job as an SA is to design for the load you have AND the load you expect — without over-building.

---

## Two Fundamental Approaches

### Vertical Scaling (Scale Up)

```
Before:         After:
┌──────────┐   ┌──────────────────┐
│ 4 cores  │   │    16 cores      │
│  8 GB    │ → │    64 GB RAM     │
│  500 GB  │   │    4 TB SSD      │
└──────────┘   └──────────────────┘
  $200/mo         $800/mo
```

**Pros:**

- Simple — no code changes needed
- No network latency between components
- Strong consistency (single machine)
- Good for stateful workloads

**Cons:**

- Hard ceiling (biggest machine available)
- Single point of failure
- Cost grows non-linearly
- Downtime to upgrade

### Horizontal Scaling (Scale Out)

```
Before:                 After:
                      ┌──────────┐
                  ┌──▶│ Node 1   │
┌──────────┐      │   └──────────┘
│  1 server│  LB──┤──▶│ Node 2   │
│          │ →    │   └──────────┘
└──────────┘      │   ┌──────────┐
                  └──▶│ Node 3   │
                      └──────────┘
```

**Pros:**

- No upper limit in theory
- High availability (one node goes down, others handle traffic)
- Cost-linear: add what you need
- Can scale specific bottleneck components

**Cons:**

- Complexity: consistency, distributed state, network calls
- Stateless requirement (or shared state store)
- Operational overhead

---

## The Stateless Requirement for Horizontal Scaling

This is the #1 thing Node.js devs miss. You CANNOT scale horizontally if your app stores state in memory.

### The Problem

```js
// BAD — in-memory session store
const sessions = {}; // This lives on ONE server's memory

app.post('/login', (req, res) => {
  const sessionId = generateId();
  sessions[sessionId] = { userId: req.body.userId }; // stored in-process
  res.cookie('sessionId', sessionId);
  res.json({ ok: true });
});

app.get('/profile', (req, res) => {
  const session = sessions[req.cookies.sessionId]; // Only works on SAME server
  // If load balancer sends next request to Node 2, session is gone!
  if (!session) return res.status(401).json({ error: 'Unauthorized' });
  res.json({ userId: session.userId });
});
```

### The Solution — Externalise State

```js
const redis = require('redis');
const client = redis.createClient({ url: process.env.REDIS_URL });

// GOOD — session stored in Redis (shared across all nodes)
app.post('/login', async (req, res) => {
  const sessionId = generateId();
  await client.setEx(`session:${sessionId}`, 3600, JSON.stringify({
    userId: req.body.userId
  }));
  res.cookie('sessionId', sessionId);
  res.json({ ok: true });
});

app.get('/profile', async (req, res) => {
  const session = await client.get(`session:${req.cookies.sessionId}`);
  // Works on ANY server node — Redis is the shared source of truth
  if (!session) return res.status(401).json({ error: 'Unauthorized' });
  res.json(JSON.parse(session));
});
```

---

## The 3-Tier Architecture (Classic Starting Point)

```
┌─────────────────────────────────────────┐
│              Presentation Tier          │
│     (React, Angular, Mobile client)     │
└────────────────────┬────────────────────┘
                     │ HTTP/REST
┌────────────────────▼────────────────────┐
│             Application Tier            │
│         (Node.js Express APIs)          │
│    [can scale horizontally easily]      │
└────────────────────┬────────────────────┘
                     │ SQL / Protocol
┌────────────────────▼────────────────────┐
│               Data Tier                 │
│           (PostgreSQL cluster)          │
│   [harder to scale, needs more thought] │
└─────────────────────────────────────────┘
```

The Application Tier is **stateless** → horizontal scaling is easy.

The Data Tier has **state** → scaling requires techniques below.

---

## Database Scaling Strategies

### Read Replicas

```
                  ┌─────────────┐
Writes ──────────▶│  PRIMARY DB │
                  └──────┬──────┘
                         │ replication
                  ┌──────▼──────┐
Reads ───────────▶│  REPLICA 1  │
Reads ───────────▶│  REPLICA 2  │
                  └─────────────┘
```

In Node.js - use different connection pools:

```js
const writePool = new Pool({ host: process.env.DB_PRIMARY });
const readPool = new Pool({ host: process.env.DB_REPLICA });

// Writes go to primary
async function createOrder(data) {
  return writePool.query('INSERT INTO orders ...', data);
}

// Reads go to replica
async function getOrders(userId) {
  return readPool.query('SELECT * FROM orders WHERE user_id = $1', [userId]);
}
```

### Sharding (Horizontal Partitioning)

Split data across multiple DB instances based on a key:

```
User IDs 1-1M    → Shard 1 (DB Server 1)
User IDs 1M-2M   → Shard 2 (DB Server 2)
User IDs 2M-3M   → Shard 3 (DB Server 3)

// Router logic:
function getShardForUser(userId) {
  return Math.floor(userId / 1_000_000); // shard index
}
```

**Warning:** Sharding adds enormous complexity. Consider it only after exhausting other options.

### Vertical Partitioning (Column Splitting)

```
users table (hot — accessed every request):
  id, name, email, last_login

user_profile_details table (cold — accessed rarely):
  user_id, bio, preferences, social_links, ...
```

Keeps hot tables smaller → faster index scans.

---

## Caching as a Scaling Tool

```
Without cache:
Request → Node.js → PostgreSQL → Response
                      ~20ms DB

With cache:
Request → Node.js → Redis → Response  (cache hit ~1ms)
                       ↑
                  if miss, fetch from DB and populate
```

Cache hit ratio is a key metric. 95%+ hit rate means you've reduced DB load by 20x.

---

## Load Balancing Algorithms

| Algorithm | Description | When to Use |
| --- | --- | --- |
| Round Robin | Requests distributed sequentially | Homogeneous nodes, equal request cost |
| Least Connections | Send to node with fewest active connections | Varying request duration |
| IP Hash | Same client IP → same server | When you need sticky sessions |
| Weighted | Nodes get different proportions | Heterogeneous server capacity |
| Random | Random node selection | Simple, works surprisingly well at scale |

---

## Node.js Clustering (Built-in Horizontal Scaling)

Node.js is single-threaded, but your machine has multiple cores:

```js
const cluster = require('cluster');
const os = require('os');
const express = require('express');

if (cluster.isPrimary) {
  const numCPUs = os.cpus().length;
  console.log(`Primary ${process.pid} starting ${numCPUs} workers`);

  for (let i = 0; i < numCPUs; i++) {
    cluster.fork();
  }

  cluster.on('exit', (worker) => {
    console.log(`Worker ${worker.process.pid} died, restarting...`);
    cluster.fork();
  });
} else {
  const app = express();
  app.get('/', (req, res) => res.json({ pid: process.pid }));
  app.listen(3000);
  console.log(`Worker ${process.pid} started`);
}
```

**In production:** Use `pm2` (which does this automatically) or containerise instead of managing clusters manually.

---

## Scalability Decision Tree (As SA)

```
Expected RPS < 1000?
  └─ Single Node.js server + single DB is probably fine
     Focus on good code, not scaling.

1k–10k RPS?
  └─ Add load balancer + 2-3 app servers (stateless!)
     Add read replica for DB
     Add Redis cache for hot data

10k–100k RPS?
  └─ Multiple regions?
     API Gateway / CDN for static content
     Separate heavy services (background jobs, notifications)
     DB connection pooling (PgBouncer)
     Consider read-optimised stores for reporting

100k+ RPS?
  └─ Microservices by domain
     Database per service
     Message queue for async
     Advanced sharding / distributed caching
```

---

## Key Metrics to Track for Scaling

```js
// Things an SA monitors to know WHEN to scale:
{
  rps: "requests per second",
  p50_latency: "50th percentile response time",
  p99_latency: "99th percentile response time (tail latency)",
  error_rate: "% of 5xx responses",
  cpu_utilization: "% CPU across app servers",
  db_connection_count: "connections to DB",
  cache_hit_rate: "% of requests served from cache",
  queue_depth: "messages waiting in async queue"
}
```

---

→ Next: [ACID vs BASE](/sa-learning-path/01-fundamentals/04-acid-vs-base)
