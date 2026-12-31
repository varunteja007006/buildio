# System Design Interview Checklist

> Use this for any "Design X" question. Work through it top to bottom.

---

## Step 1: Clarify Requirements (5 min)

Ask these before touching any design:

```
Functional:
  □ What are the core user actions?
  □ What are the most important features (MVP vs nice-to-have)?
  □ What does the API look like (rough)?

Non-Functional (NFRs):
  □ How many DAU (Daily Active Users)?
  □ Read/Write ratio?
  □ What latency is acceptable (p99)?
  □ What availability is required (99.9%? 99.99%?)
  □ Data retention requirements?
  □ Is there geo-distribution requirement?

Constraints:
  □ Existing tech stack to consider?
  □ Team size / budget?
  □ Timeline?
```

---

## Step 2: Back-of-Envelope Estimates (3 min)

```
Users:
  DAU = ?
  Requests per user/day = ?
  Total requests/day = DAU × requests
  Avg RPS = total / 86,400
  Peak RPS = avg × 3 (assume 3x peak)

Storage:
  Data per user per day = ?
  Total data/year = DAU × days × data per user

Bandwidth:
  Read bandwidth = avg response size × avg RPS
  Write bandwidth = avg request size × write RPS

Cache:
  Hot data = ? % of total data
  Cache size = hot_data_fraction × total_data
```

---

## Step 3: High-Level Design (10 min)

Draw these boxes first:

```
□ Client (browser/mobile)
□ DNS + CDN
□ Load Balancer
□ API Gateway (if needed)
□ Core Services
□ Database(s)
□ Cache (Redis)
□ Message Queue (if async needed)
□ File Storage (S3-like, if needed)
```

---

## Step 4: For Each Core Component

```
□ What data does it store?
□ What is the API/interface?
□ How does it scale? (horizontal? vertical?)
□ What happens when it fails?
□ How do you know it's healthy? (metrics, alerts)
```

---

## Step 5: Database Design

```
□ Relational (PostgreSQL) for:
  - Structured data with relationships
  - ACID transactions needed
  - Complex queries / JOINs
  - Known schema

□ Document (MongoDB) for:
  - Variable/flexible schema
  - Nested documents
  - Not many JOINs

□ Key-Value (Redis, DynamoDB) for:
  - High throughput, simple access
  - Caching
  - Sessions

□ Wide-Column (Cassandra) for:
  - Time-series
  - High write, eventual consistency OK
  - Massive scale

□ Graph (Neo4j) for:
  - Highly connected data (social graphs, recommendations)

□ Search (Elasticsearch) for:
  - Full-text search
  - Complex filtering/aggregation
```

---

## Step 6: Scale Deep Dive

```
Read heavy?
  □ Add read replicas
  □ Add caching layer (Redis)
  □ CDN for static content

Write heavy?
  □ Write buffer / queue
  □ DB sharding
  □ CQRS (separate read/write models)

High availability?
  □ No single points of failure
  □ Health checks + auto-restart
  □ Circuit breakers for downstream calls
  □ Multi-region (if 99.99%+ required)

Large data?
  □ Data partitioning strategy
  □ Archiving old data
  □ Compression
```

---

## Step 7: Identify and State Trade-offs

Always say: "I chose X because Y, the trade-off is Z."

```
Examples:
  "I chose PostgreSQL because we need ACID for transactions.
   Trade-off: harder to scale horizontally than Cassandra."

  "I chose eventual consistency for the feed.
   Trade-off: users might see posts out of order briefly."

  "I'm using a monolith initially.
   Trade-off: can't scale components independently yet,
   but we gain simplicity and can break out services later."
```

---

## Common System Design Patterns — Quick Reference

| Problem | Pattern | Technology |
| --- | --- | --- |
| DB can't handle all reads | Read Replicas | PostgreSQL replica |
| Too many DB connections | Connection Pooling | PgBouncer |
| Repeated expensive queries | Cache-Aside | Redis |
| Thundering herd on cache expiry | Cache Locking | Redis SETNX |
| Service down — queue the work | Message Queue | SQS, RabbitMQ, Kafka |
| Fan-out (notify many users) | Pub/Sub | Redis Pub/Sub, SNS |
| Prevent double payment | Idempotency Key | Server-side dedup |
| Overselling inventory | Pessimistic Lock | `SELECT FOR UPDATE` |
| Large file uploads | Presigned URL | S3 + client direct upload |
| Rate limit per user | Token Bucket | Redis |
| Cross-service transactions | Saga Pattern | Choreography/Orchestration |
| Service calls failing | Circuit Breaker | opossum (Node.js) |
| Different clients need different data | BFF | GraphQL or dedicated API |
| Gradual DB migration | Strangler Fig | Dual writes + migration |

---

## Node.js Architecture Quick Decision

```
Service Type          Recommendation
────────────────────  ─────────────────────────────────────────
Public REST API       Express + PostgreSQL + Redis + JWT
GraphQL API           Apollo Server + DataLoader + PostgreSQL
Microservice          Express (minimal) or Fastify
WebSocket / SSE       ws library + Redis Pub/Sub
Background Jobs       Bull/BullMQ + Redis
CLI tooling           Commander.js
Streaming pipeline    Node.js streams or Kafka consumer
```

---

## Red Flags in System Design (What Not to Say)

```
✗ "I'll use microservices for everything" (no operational justification)
✗ "I'll add Kafka for all communication" (over-engineering)
✗ "Let's shard the DB day 1" (premature optimization)
✗ "We'll figure out auth later" (auth is foundational)
✗ "We can handle any scale with one DB server" (ignores replication, pooling)
✗ "I'll cache everything in memory" (stateful processes, no horizontal scale)
```

---

## Patterns That Impress in SA Interviews

```
✓ Idempotency keys for payment APIs
✓ Cursor-based pagination for large datasets
✓ Graceful degradation (cache down → hit DB, queue full → reject gracefully)
✓ Read/Write split (replicas for reads)
✓ Content-addressable storage (hash filenames for CDN caching)
✓ Event-driven for loose coupling between services
✓ Health checks (liveness + readiness) + circuit breaker
✓ Structured logging with correlation IDs
✓ Rate limiting per user, not just per IP
```
