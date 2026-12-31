# SA Core Concepts — Quick Reference

> One-page refresh before any SA conversation, interview, or design session.

---

## CAP Theorem

```
C = Consistency   (every read = most recent write, or error)
A = Availability  (every request gets a response, possibly stale)
P = Partition     (system works even during network splits)

P is always required in distributed systems.
Your real choice: CP (fail rather than be inconsistent)
              vs AP (respond with possibly stale data)

CP examples: PostgreSQL, MySQL, Redis (cluster writes)
AP examples: Cassandra, DynamoDB (default), CouchDB
```

---

## ACID

```
A = Atomic    — all or nothing
C = Consistent — data stays valid
I = Isolated  — transactions don't interfere
D = Durable   — committed data survives crashes

PostgreSQL: BEGIN → do work → COMMIT (or ROLLBACK)
```

---

## BASE

```
B = Basically Available — always responds
S = Soft state          — state may change without input (replication lag)
E = Eventually Consistent — converges over time

Cassandra, DynamoDB, CouchDB
```

---

## Scalability

```
Vertical (Scale Up):   Bigger machine. Simple. Has ceiling. SPOF.
Horizontal (Scale Out): More machines. Requires statelessness. No ceiling.

For horizontal scaling, app servers must be STATELESS.
Move state to: Redis (sessions), PostgreSQL (data), S3 (files)
```

---

## HTTP Methods

```
GET     — read, safe, idempotent
POST    — create, NOT idempotent (use idempotency key for retries)
PUT     — full replace, idempotent
PATCH   — partial update
DELETE  — delete, idempotent
OPTIONS — CORS preflight
```

---

## HTTP Status Codes (Must Know)

```
200 OK           201 Created       202 Accepted (async)   204 No Content
301 Permanent    302 Temporary     304 Not Modified (cache hit)
400 Bad Request  401 Unauthorized  403 Forbidden          404 Not Found
409 Conflict     422 Unprocessable 429 Too Many Requests
500 Server Error 502 Bad Gateway   503 Unavailable        504 Timeout
```

---

## Auth Types

```
Session Cookie  → server stores state. Stateful. Works everywhere. Easy revoke.
JWT Bearer      → client stores token. Stateless. 15min access + 7day refresh.
OAuth 2.0       → delegated access. 3rd party login. Auth Code + PKCE flows.
OIDC            → OAuth + who the user IS (id_token, sub, email, name).
API Key         → developer APIs. Server-to-server. Store hash, not raw key.
mTLS            → both sides present certs. Zero-trust. Service mesh.
```

---

## Auth Decision

```
Web app (SSR)        → Session + Cookie
SPA / Mobile         → JWT access + httpOnly refresh cookie + PKCE
3rd-party login      → OAuth 2.0 + OIDC
Service-to-service   → Client Credentials OAuth or mTLS
Developer API        → API Keys (hashed in DB)
Enterprise SSO       → SAML or OIDC
```

---

## RBAC vs ABAC

```
RBAC: user → role → permissions
  Simple. Works for most apps.
  e.g., role=admin can DELETE /orders

ABAC: access based on user + resource + environment attributes
  Flexible. Handles "users can only edit their own data".
  e.g., user.id === order.userId || user.role === 'admin'
```

---

## Caching Patterns

```
Cache-Aside:  App reads cache → miss → read DB → store in cache → return
              Most common. App controls what's cached. Eventual consistency.

Write-Through: Write to cache + DB together. Always consistent. Slower writes.

Write-Behind:  Write to cache → async write to DB. Fast writes. Risk of loss.

Read-Through:  Cache fetches from DB on miss automatically. Less code in app.
```

---

## Request Types

```
REST:       HTTP verbs + resource URLs. Public APIs. Universal.
GraphQL:    Flexible queries. BFF pattern. Reduces round trips.
gRPC:       Binary (Protobuf). Streaming. Service-to-service. Needs HTTP/2.
WebSocket:  Bidirectional real-time. Chat. Games. Dashboards.
SSE:        Server-to-client push. Notifications. Simpler than WS.
Webhooks:   Your system pushing events to external systems.
```

---

## Architecture Patterns

```
Monolith:           1 deployable unit. Simple. Good for small teams.
Modular Monolith:   Internal modules with enforced boundaries. Best start.
Microservices:      Independent services. Team autonomy. Huge operational cost.

Event-driven:       Services communicate via events. Decoupled. Complex to debug.
CQRS:               Separate read model from write model. Optimise each independently.
Event Sourcing:     Store events, not current state. Full history. Complex.
Saga:               Distributed transactions. Choreography or orchestration.
Circuit Breaker:    Fail fast when downstream is unhealthy. Don't wait on timeouts.
```

---

## Database Scaling

```
Read Replicas    → scale reads. Primary for writes, replica for reads.
Connection Pool  → manage limited DB connections (PgBouncer for Postgres).
Sharding         → split data by key across multiple DB instances. Last resort.
Caching          → Redis in front of DB. Hit ratio target: >90%.
CQRS             → separate optimised read stores from write stores.
```

---

## Node.js Architecture Notes

```
Strengths: I/O-bound, high-concurrency APIs, streaming, event-driven
Weaknesses: CPU-bound tasks (offload), single-threaded (cluster for CPU use)

For scale:
  - Stateless by design
  - Cluster module or PM2 for multi-core
  - External session store (Redis)
  - Graceful shutdown on SIGTERM

For observability:
  - Structured logging (pino)
  - Correlation IDs on every request
  - Health check endpoints (/live + /ready)
  - Metrics: RPS, p99 latency, error rate, DB pool usage
```

---

## Resilience Patterns

```
Retry with backoff:   Retry failed calls with exponential delay + jitter
Circuit Breaker:      After N failures, fail fast for T seconds (let service recover)
Timeout:              Always set timeouts on external calls (never wait forever)
Bulkhead:             Isolate failures — separate thread/connection pools per service
Fallback:             Return cached/default value when dependency fails
Idempotency:          Safe to retry. Client sends Idempotency-Key header.
```

---

## The SA's Golden Rules

```
1. Start simple — complexity should be earned
2. Make trade-offs explicit — there is no "best" architecture
3. Design for failure — things WILL fail
4. Measure before optimising — don't guess where bottlenecks are
5. Data access patterns drive data model — not the other way round
6. Consistency requirements vary per operation — don't overpay
7. Operational complexity is a real cost — microservices multiply it
8. Conway's Law: your architecture will mirror your team structure
```
