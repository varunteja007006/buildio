# Availability & Reliability

> **Interview one-liner**: "Availability = percentage of time the system is up. Reliability = does it do the right thing? SLA/SLO/SLI are how you measure and commit to both."

---

## SLA vs SLO vs SLI (MEMORISE THIS)

```
SLI (Service Level Indicator):
  The METRIC. What you actually measure.
  Example: "Request success rate is 99.97%"

SLO (Service Level Objective):
  The TARGET. What you aim for internally.
  Example: "We target 99.95% success rate"

SLA (Service Level Agreement):
  The CONTRACT. What you promise customers (with penalties).
  Example: "We guarantee 99.9% uptime. Below that → refund credits."
```

```
SLI (measurement) → SLO (internal target) → SLA (customer promise)

SLI: 99.97% actual ←─ exceeds ──→ SLO: 99.95% target ←─ exceeds ──→ SLA: 99.9% promise

Why the gap? Buffer.
SLO is stricter than SLA so you have room to fix problems BEFORE breaching the SLA.
```

### Common SLIs

| What to Measure | SLI Formula |
| --- | --- |
| **Availability** | Successful requests / Total requests × 100 |
| **Latency** | % of requests completing within threshold |
| **Error rate** | Failed requests / Total requests × 100 |
| **Throughput** | Requests processed per second |
| **Durability** | % of data retained without loss |

---

## RTO vs RPO (MEMORISE THIS — Every SA Interview)

```
RPO (Recovery Point Objective):
  "How much DATA can we afford to lose?"
  RPO = 1 hour → we can lose up to 1 hour of data
  Drives: backup frequency, replication strategy

RTO (Recovery Time Objective):
  "How long can we be DOWN?"
  RTO = 15 minutes → we must be back online within 15 minutes
  Drives: failover strategy, infrastructure redundancy
```

```
                    RPO                         RTO
◄──── data loss ────│──── disaster ────│──── recovery ────►
                    │    happens       │    complete
     last backup   │    HERE          │    back online
```

| RPO/RTO Target | Strategy Required | Cost |
| --- | --- | --- |
| RPO: 24 hours | Daily backups | $ |
| RPO: 1 hour | Hourly backups / WAL archiving | $$ |
| RPO: 5 minutes | Streaming replication | $$$ |
| RPO: 0 (zero) | Synchronous replication (multi-AZ) | $$$$ |
| RTO: 4 hours | Manual restore from backup | $ |
| RTO: 30 minutes | Standby server + DNS failover | $$ |
| RTO: 5 minutes | Hot standby + automatic failover | $$$ |
| RTO: ~0 (seconds) | Active-active multi-region | $$$$ |

---

## Disaster Recovery Strategies

### 1. Backup & Restore (Cheapest)

```
RPO: hours │ RTO: hours │ Cost: $

Take regular backups → store in different region
On disaster: spin up new infrastructure → restore from backup

Good for: dev/staging environments, cost-sensitive non-critical systems
```

### 2. Pilot Light

```
RPO: minutes │ RTO: 30-60 min │ Cost: $$

Keep a MINIMAL copy running in DR region:
  - DB replication running (warm)
  - App servers OFF (cold)

On disaster: start app servers → switch DNS → running in minutes
```

### 3. Warm Standby

```
RPO: seconds │ RTO: minutes │ Cost: $$$

Full copy in DR region, running at REDUCED capacity:
  - DB: synchronous replica (up-to-date)
  - App: 1-2 instances running (but not receiving traffic)

On disaster: route traffic to DR region → scale up capacity
```

### 4. Active-Active (Multi-Region)

```
RPO: 0 │ RTO: seconds │ Cost: $$$$

BOTH regions actively serve traffic:
  - Global load balancer routes users to nearest region
  - Writes replicate between regions
  - If Region A fails → Region B handles everything

This is how Netflix, Google, Uber operate.
```

```
                    Global Load Balancer
                    ┌────────┴────────┐
                    ▼                  ▼
            US-East Region        EU-West Region
            ┌──────────┐          ┌──────────┐
            │ App × 3  │          │ App × 3  │
            │ DB Primary│◄═══════►│DB Primary│
            │ Redis     │  sync   │ Redis    │
            └──────────┘  repl   └──────────┘

If US-East dies → EU-West handles ALL traffic. Users barely notice.
```

---

## High Availability Patterns in Node.js

### Health Checks — The Foundation

```javascript
// Liveness: "Am I running?"
app.get('/health/live', (req, res) => {
  res.status(200).json({ status: 'alive', uptime: process.uptime() });
});

// Readiness: "Can I handle requests?"
app.get('/health/ready', async (req, res) => {
  const checks = {};

  try { await pool.query('SELECT 1'); checks.db = 'ok'; }
  catch { checks.db = 'fail'; }

  try { await redis.ping(); checks.cache = 'ok'; }
  catch { checks.cache = 'degraded'; }

  const isReady = checks.db === 'ok';  // DB is critical; cache is not
  res.status(isReady ? 200 : 503).json({ ready: isReady, checks });
});
```

### Graceful Shutdown — Zero-Downtime Deploys

```javascript
let isShuttingDown = false;

// Reject new requests during shutdown
app.use((req, res, next) => {
  if (isShuttingDown) {
    res.set('Connection', 'close');
    return res.status(503).json({ error: 'Server is shutting down' });
  }
  next();
});

process.on('SIGTERM', async () => {
  isShuttingDown = true;

  // 1. Stop accepting new connections
  server.close(async () => {
    // 2. Wait for in-flight requests to finish
    await pool.end();
    await redis.quit();
    process.exit(0);
  });

  // 3. Force exit after 30s
  setTimeout(() => process.exit(1), 30000);
});
```

### Error Budget — When to Stop Deploying

```
SLO: 99.95% success rate per month
Budget: 0.05% = 21.6 minutes of allowed errors

Error budget consumed: 15 minutes this month (70% used)
Action: SLOW DOWN — no risky deployments this week

Error budget remaining: 21 minutes (only 3% used)
Action: GO FAST — deploy experimental features, the budget can absorb failures
```

**Interview line**: "Error budgets bridge engineering and business. When the budget is nearly spent, we freeze deployments and focus on reliability. When there's budget left, we can take risks and ship faster."

---

## Interview Scenarios

### "How would you design for 99.99% availability?"

> "99.99% = 4.38 minutes downtime/month. That requires: **multi-AZ deployment** (survive a data center failure), **auto-scaling** (handle traffic spikes without manual intervention), **database failover** (RDS Multi-AZ or equivalent), **health checks** removing unhealthy instances in seconds, **zero-downtime deployments** (rolling or blue-green), and **circuit breakers** on all external dependencies. I'd set the SLO at 99.995% to have an error buffer above the 99.99% SLA."

### "What's your disaster recovery plan?"

> "It depends on RPO/RTO requirements. For a typical SaaS: **RPO = 5 minutes** (streaming replication to standby), **RTO = 15 minutes** (warm standby with automated failover). I'd use PostgreSQL streaming replication to a different AZ, with automated failover via Patroni or cloud-managed services. Daily backups to S3 in another region as a last resort. Quarterly DR drills to validate the plan actually works."

### "Explain the difference between availability and reliability"

> "**Availability**: is the system up? Measured as uptime percentage. **Reliability**: does the system do the right thing? A system can be available (responds to requests) but unreliable (returns wrong data, loses transactions). High availability without reliability is useless — you need both."

---

## Key Takeaways

1. **SLI → SLO → SLA**: Measure (SLI), target (SLO), promise (SLA) — always with a buffer
2. **RPO = data loss tolerance**, **RTO = downtime tolerance** — these drive your architecture
3. **Each nine costs 10x more** — 99.99% is 10x the cost of 99.9%
4. **Error budgets balance speed and reliability** — spend budget = ship fast, budget spent = stabilise
5. **DR drills matter** — an untested recovery plan is not a plan
