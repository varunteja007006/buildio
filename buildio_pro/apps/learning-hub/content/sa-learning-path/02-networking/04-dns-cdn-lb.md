# 2.4 — DNS, CDN, Load Balancing

> These three components sit in front of your Node.js application. An SA who doesn't understand them can't diagnose production issues or design for availability.

---

## DNS — Domain Name System

DNS translates human-readable domain names to IP addresses. Think of it as the internet's phone book.

### DNS Resolution Flow

```
Browser: "What's the IP for api.example.com?"
  │
  ▼
[1] Check browser cache
  │ (miss)
  ▼
[2] Check OS cache (/etc/hosts or Windows hosts file)
  │ (miss)
  ▼
[3] Recursive Resolver (your ISP's or 8.8.8.8)
  │ (miss)
  ▼
[4] Root Name Server → "Try .com TLD server"
  ▼
[5] .com TLD Server → "Try example.com nameserver"
  ▼
[6] example.com Authoritative Nameserver → "api.example.com = 93.184.216.34"
  │
  ▼
Browser: "Got it! Connecting to 93.184.216.34"
```

### DNS Record Types

| Record | Purpose | Example |
| --- | --- | --- |
| **A** | Domain → IPv4 | `api.example.com → 93.184.216.34` |
| **AAAA** | Domain → IPv6 | `api.example.com → 2606:2800:...` |
| **CNAME** | Domain → Another domain (alias) | `www.example.com → example.com` |
| **MX** | Mail server for domain | `example.com → mail.example.com` |
| **TXT** | Arbitrary text (SPF, DKIM, verification) | `"v=spf1 include:..."` |
| **NS** | Nameservers for domain | `example.com → ns1.cloudflare.com` |
| **SRV** | Service discovery (host + port) | gRPC service discovery |
| **PTR** | Reverse DNS (IP → domain) | Used in email validation |

### TTL — Time to Live

```
api.example.com  A  93.184.216.34  TTL=300

TTL=300 means: "Cache this for 300 seconds (5 minutes)"
After 5 minutes, resolver checks again.

Low TTL (30-60s):  Change IPs quickly (blue/green deployments)
High TTL (86400s): Reduce DNS lookup time/cost, stable infra
```

### SA Implications of DNS

```
Scenario: You need zero-downtime deployment switching traffic to new servers
  └─ Lower TTL to 60s at least 2x old TTL hours before the change
  └─ Make the change
  └─ Wait for old TTL to expire
  └─ Raise TTL back up after confirming

Scenario: Service discovery between microservices
  └─ Kubernetes: Services get internal DNS names (service-name.namespace.svc.cluster.local)
  └─ gRPC clients can discover services via DNS SRV records
```

---

## CDN — Content Delivery Network

### What a CDN Does

```
Without CDN:
User in Australia → Your server in US East → ~200ms latency

With CDN:
User in Australia → Sydney PoP (Point of Presence) → ~10ms latency
                    (content served from cache)
```

### CDN Caching Edges

```
                    ┌──────────────────────────────────┐
                    │          Origin Server            │
                    │    (Your Node.js App + DB)        │
                    └────────────────┬─────────────────┘
                                     │ (only on cache miss)
        ┌────────────────────────────┼────────────────────────────┐
        ▼                            ▼                            ▼
  ┌──────────┐                ┌──────────┐                 ┌──────────┐
  │ US PoP  │                │ EU PoP  │                  │ AP PoP  │
  │(Virginia)│               │ (London) │                 │(Singapore)│
  └──────────┘                └──────────┘                 └──────────┘
       ▲                            ▲                            ▲
  US Users                     EU Users                     Asian Users
```

### What to Put on CDN vs What Not To

| CDN Appropriate | Do NOT CDN |
| --- | --- |
| Static assets (JS, CSS, images) | Authenticated API responses |
| Public product images | User-specific data |
| Public marketing pages | Real-time data |
| Large file downloads | POST/PUT/DELETE requests |
| Public API responses with long cache TTL | Admin panels |

### Cache-Control Headers for CDN

```js
// Static assets — CDN caches for 1 year, browsers for 1 year
// Use content-hash in filename so you can bust cache on deploy
app.use('/static', express.static('public', {
  maxAge: '1y',
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
}));

// Public API data — CDN caches for 5 min
app.get('/api/public/products', async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300, stale-while-revalidate=60');
  // s-maxage=300: CDN caches for 5 minutes
  // max-age=300: Browser caches for 5 minutes
  // stale-while-revalidate=60: If cache expired <60s ago, serve stale + revalidate in background
  res.json(await getProducts());
});

// Private responses — CDN must NOT cache
app.get('/api/users/me', authenticate, async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-cache, no-store');
  res.json(await getUser(req.user.id));
});
```

### Surge Protection with CDN (Thundering Herd)

```
Without CDN: 10,000 users simultaneously request the same product page
  → 10,000 requests hit your DB → DB melts

With CDN: 10,000 users hit CDN → 1 request to origin (CDN has cached)
  → Your DB gets 1 request (or 0 if stale-while-revalidate)
```

---

## Load Balancing

### What a Load Balancer Does

```
                    ┌─────────────────────────┐
Client requests ───▶│     Load Balancer        │
                    │  (Nginx / HAProxy / ALB) │
                    └────────────┬────────────┘
                                 │
               ┌─────────────────┼─────────────────┐
               ▼                 ▼                 ▼
         ┌──────────┐      ┌──────────┐      ┌──────────┐
         │  App 1   │      │  App 2   │      │  App 3   │
         │(Node.js) │      │(Node.js) │      │(Node.js) │
         └──────────┘      └──────────┘      └──────────┘
```

### Layer 4 vs Layer 7 Load Balancing

|  | L4 (Transport) | L7 (Application) |
| --- | --- | --- |
| Operates at | TCP/UDP | HTTP |
| Sees | IP + Port | Headers, URL, cookies |
| Speed | Very fast | Slightly slower |
| Routing by | IP/port only | URL, header, content |
| SSL termination | Optional | Yes (can decrypt) |
| Example | AWS NLB, HAProxy L4 | AWS ALB, Nginx, Envoy |

```
L7 Load Balancer routing example:
  /api/users/*      → User service cluster
  /api/orders/*     → Orders service cluster
  /api/payments/*   → Payments service cluster
  Host: admin.*     → Admin service cluster
```

### Load Balancing Algorithms

```js
// Round Robin — simplest, good for homogeneous servers
const servers = ['srv1:3000', 'srv2:3000', 'srv3:3000'];
let current = 0;

function roundRobin() {
  const server = servers[current];
  current = (current + 1) % servers.length;
  return server;
}

// Least Connections — better for variable request duration
const serverLoad = new Map(servers.map(s => [s, 0]));

function leastConnections() {
  return [...serverLoad.entries()]
    .sort(([, a], [, b]) => a - b)[0][0]; // Server with fewest connections
}

// Weighted — when servers have different capacity
const weightedServers = [
  { host: 'big-server:3000', weight: 3 },
  { host: 'small-server:3000', weight: 1 }
];
// big-server gets 75% of traffic, small-server gets 25%
```

### Health Checks — Load Balancer Removes Failed Nodes

```js
// Your Node.js app should expose a health endpoint
app.get('/health', async (req, res) => {
  try {
    // Check all critical dependencies
    await db.query('SELECT 1');
    const cacheOk = await cache.ping() === 'PONG';

    if (!cacheOk) throw new Error('Cache unhealthy');

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks: { database: 'ok', cache: 'ok' }
    });
  } catch (err) {
    // Return 503 — load balancer will stop sending traffic here
    res.status(503).json({
      status: 'unhealthy',
      error: err.message
    });
  }
});

// Readiness vs Liveness (Kubernetes distinction)
// Liveness: Is the process alive? (restart if not)
app.get('/health/live', (req, res) => res.json({ status: 'alive' }));

// Readiness: Is it ready to accept traffic? (stop routing if not)
app.get('/health/ready', async (req, res) => {
  const dbOk = await checkDatabase();
  const status = dbOk ? 200 : 503;
  res.status(status).json({ status: dbOk ? 'ready' : 'not ready' });
});
```

### Sticky Sessions (and why to avoid them)

```
Problem: User logs in → Session stored on App 1's memory
         Next request → Load balancer sends to App 2
         App 2 has no session → User sees "logged out"

Bad Solution: Sticky sessions (IP Hash or cookie-based)
  - Same user always goes to same server
  - If that server dies → user session lost
  - Creates uneven load (power users heat up one server)

GOOD Solution: Externalise session state (Redis) → ANY server can serve ANY user
```

### Connection Draining (Graceful Shutdown)

```js
// When load balancer removes this node (deployment, scaling down):
// Don't kill in-flight requests! Drain them first.

const server = app.listen(3000);

process.on('SIGTERM', async () => {
  console.log('Starting graceful shutdown...');

  // Stop accepting new connections
  server.close(async () => {
    console.log('HTTP server closed');

    // Close DB pool
    await db.end();

    // Close cache connection
    await cache.quit();

    process.exit(0);
  });

  // Force exit after 30 seconds (safety net)
  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 30000);
});
```

---

## The Typical Production Network Stack

```
                      Internet
                         │
                    ┌────▼────┐
                    │   DNS   │  (Route 53, Cloudflare DNS)
                    └────┬────┘
                         │
                    ┌────▼────┐
                    │   CDN   │  (Cloudflare, CloudFront, Fastly)
                    │  + WAF  │  (Web Application Firewall)
                    └────┬────┘
                         │ (cache miss or non-cacheable request)
                    ┌────▼────┐
                    │   L7 LB │  (AWS ALB, Nginx, Envoy)
                    │  + TLS  │  (SSL termination here)
                    └────┬────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
  ┌──────────┐    ┌──────────┐    ┌──────────┐
  │ Node.js  │    │ Node.js  │    │ Node.js  │
  │   App 1  │    │   App 2  │    │   App 3  │
  └─────┬────┘    └─────┬────┘    └─────┬────┘
        └───────────────┼───────────────┘
                        │
              ┌─────────┼─────────┐
              ▼         ▼         ▼
         ┌────────┐  ┌──────┐  ┌──────┐
         │  PG    │  │Redis │  │Queue │
         │Primary │  │Cache │  │(SQS) │
         └────────┘  └──────┘  └──────┘
```

---

→ Next: [Authentication Overview](/sa-learning-path/03-authentication/01-auth-overview)
