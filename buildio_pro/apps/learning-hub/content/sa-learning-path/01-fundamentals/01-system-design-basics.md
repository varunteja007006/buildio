# 1.1 — System Design Basics & Thinking

> **Trainer Note:** You've been building systems for 12 years. System design as an SA is about *making the right trade-offs explicitly* rather than accidentally arriving at them.

---

## What Changes When You Become an SA?

As a developer, you asked: *"How do I build this feature?"*

As an SA, you ask: *"What system do I design so this feature — and 100 features after it — can be built reliably?"*

The shift is from **local optimisation** (this function, this PR) to **global optimisation** (this system under real-world load, failure, and growth).

---

## The Core Mental Model

Every system design decision lives on a spectrum of trade-offs:

```
Performance  ←————→  Cost
Consistency  ←————→  Availability
Simplicity   ←————→  Flexibility
Coupling     ←————→  Cohesion
```

There is **no perfect architecture** — only architectures appropriate for the context.

---

## Anatomy of a Distributed System

```
Client
  │
  ▼
[Load Balancer]
  │
  ├──▶ [Web Server / API Gateway]
  │         │
  │         ├──▶ [Service A: Auth]
  │         ├──▶ [Service B: Orders]
  │         └──▶ [Service C: Notifications]
  │
  └──▶ [Cache Layer] ──▶ [Database Cluster]
                               │
                        [Primary] [Replica(s)]
```

Each arrow above is a design decision. Each box is a failure domain.

---

## The "Frame the Problem" Framework

When asked to design a system, **always do this first**:

### Step 1: Clarify Requirements

| Type | Questions |
| --- | --- |
| **Functional** | What does the system DO? What are the core user actions? |
| **Non-Functional (NFRs)** | How many users? What latency is acceptable? 99.9% or 99.99% uptime? |
| **Constraints** | Budget? Existing tech stack? Timeline? |
| **Scale** | Reads vs Writes ratio? Data volume? Growth trajectory? |

### Step 2: Estimate Scale (Back-of-Envelope)

```
Daily Active Users (DAU) = 1 million
Requests per user per day = 10
Total requests/day = 10 million

Requests/second (RPS) = 10,000,000 / 86,400 ≈ 115 RPS
Peak RPS (assume 3x) = ~350 RPS

If each user stores 1 KB of data:
Storage/year = 1M users × 365 × 1KB = ~365 GB/year
```

In Node.js terms — a single Express server can handle ~1000-5000 RPS depending on work done. At 350 RPS you might be fine with one server, but you plan for peak + failures.

### Step 3: High-Level Design (HLD)

Draw the boxes and arrows. Identify:

- Entry points (API gateways, load balancers)
- Core services
- Data stores
- Async components (queues, event buses)

### Step 4: Deep Dive

For each major component:

- What technology? Why?
- What schema/data model?
- What failure modes?
- How does it scale?

### Step 5: Identify Trade-offs

State them explicitly:

> "We chose PostgreSQL over MongoDB because our data has strong relational structure and we need ACID transactions. The trade-off is vertical scaling limits."

---

## Key System Properties Every SA Must Know

### Latency vs Throughput

- **Latency**: Time for ONE request to complete (milliseconds)
- **Throughput**: Number of requests handled per second

```js
// In Node.js terms:
// A single async DB call might have 5ms latency
// But your server's throughput could be 500 RPS
// because Node's event loop handles I/O concurrently

app.get('/users/:id', async (req, res) => {
  const user = await db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  // This single call: ~5ms latency
  // But 1000 such calls can overlap via async I/O
  // That's why Node.js is I/O throughput-efficient
  res.json(user.rows[0]);
});
```

### Availability

Expressed as "nines":

| Uptime | Downtime/Year |
| --- | --- |
| 99% (2 nines) | 3.65 days |
| 99.9% (3 nines) | 8.76 hours |
| 99.99% (4 nines) | 52 minutes |
| 99.999% (5 nines) | 5 minutes |

### Reliability vs Availability

- **Availability**: System is UP (accessible)
- **Reliability**: System gives CORRECT results when up

A system can be available (returns a response) but unreliable (returns wrong data).

### Fault Tolerance

The system continues operating when parts of it fail.

Node.js single-threaded nature means **one unhandled exception can crash your process** — this is why `pm2`, container restarts, and proper error handling matter architecturally.

---

## The 5 Core SA Questions for Any Component

1. **What does it store?** (data model)
2. **Who calls it and how?** (API contract)
3. **How does it scale?** (horizontal / vertical)
4. **What happens when it fails?** (failure modes)
5. **How do you know it's healthy?** (observability)

---

## Common Architect Mistakes (so you don't repeat them)

| Mistake | Better Approach |
| --- | --- |
| Over-engineering from day 1 | Start simple, design for extension |
| No back-of-envelope estimate | Always estimate before choosing tech |
| Ignoring operational complexity | A distributed system is operationally 10x harder |
| "Let's use microservices" as a default | Microservices solve **team/deployment** problems, not technical ones |
| Premature database choice | Know your access patterns before choosing DB |

---

## Node.js Architect Context

Because you're coming from Node.js, these architectural strengths/weaknesses of Node matter:

```
STRENGTHS (as SA choice)
✓ Excellent for I/O-heavy, high-concurrency services (APIs, BFFs, gateway)
✓ Same language front-to-back (TypeScript)
✓ Great for streaming data pipelines
✓ npm ecosystem is massive

WEAKNESSES (as SA choice)
✗ CPU-bound tasks block the event loop → offload to worker_threads or separate service
✗ Single-process by default → need PM2, containers, clustering for HA
✗ Memory management less predictable than JVM for long-running processes
✗ Not ideal for heavy computation (ML, video processing)
```

---

## Next Steps

→ [CAP Theorem](/sa-learning-path/01-fundamentals/02-cap-theorem) — The fundamental distributed systems constraint

→ [Scalability](/sa-learning-path/01-fundamentals/03-scalability) — Vertical vs Horizontal and when each matters
