# Architecture Decision Records (ADRs) & Documentation

> **Interview one-liner**: "An ADR captures WHY a decision was made, not just what. Six months later, no one remembers why we chose Kafka over SQS — the ADR does."

---

## Why ADRs Matter

```
Without ADRs:
  "Why did we use MongoDB here?"
  "I think John chose it 2 years ago... he left the company."
  "Let's rewrite it in PostgreSQL."
  → 3 months later: "Oh, we needed flexible schemas for dynamic forms."
  → The rewrite was unnecessary.

With ADRs:
  ADR-007: Use MongoDB for dynamic forms
  Context: Form fields are user-configurable, schema changes weekly
  Decision: MongoDB for form storage (flexible schema)
  Alternatives considered: PostgreSQL JSONB (rejected: query complexity)
  → New team member reads ADR, understands immediately
```

---

## ADR Template (Use This Exact Format)

```markdown
# ADR-{NUMBER}: {Title}

**Date**: YYYY-MM-DD
**Status**: Proposed | Accepted | Deprecated | Superseded by ADR-XXX
**Deciders**: {Names/Roles}

## Context
What is the problem? Why does this decision need to be made?
What constraints exist?

## Decision
What is the decision that was made?

## Alternatives Considered
| Option | Pros | Cons |
|--------|------|------|
| Option A | ... | ... |
| Option B | ... | ... |
| Option C (chosen) | ... | ... |

## Consequences
### Positive
- ...

### Negative
- ...

### Risks
- ...
```

---

## Real-World ADR Examples

### ADR-001: Use PostgreSQL as Primary Database

```markdown
# ADR-001: Use PostgreSQL as Primary Database

**Date**: 2024-01-15
**Status**: Accepted
**Deciders**: SA Team, Backend Lead

## Context
We're building an e-commerce platform that needs:
- ACID transactions for orders and payments
- Complex queries for reporting (joins, aggregation)
- Relational data (users → orders → products)
- Expected data volume: ~50M rows in first year

## Decision
Use PostgreSQL 16 as the primary database.

## Alternatives Considered
| Option | Pros | Cons |
|--------|------|------|
| MySQL 8 | Familiar to team, good read perf | Weaker JSONB, less extensible |
| MongoDB | Flexible schema, easy horizontal scale | No ACID across collections, eventual consistency |
| **PostgreSQL 16** | **ACID, JSONB, extensions, mature ecosystem** | **Slightly more complex ops than MySQL** |

## Consequences
### Positive
- Strong ACID guarantees for financial transactions
- JSONB support for semi-structured data (product attributes)
- Rich extension ecosystem (PostGIS for location, pg_trgm for search)
- Team has 3 engineers with PostgreSQL experience

### Negative
- Horizontal scaling requires pgpool or Citus (complexity)
- Read replicas needed above 10K concurrent reads

### Risks
- If we need global distribution, may need to add CockroachDB later
```

### ADR-005: Event-Driven Architecture for Order Processing

```markdown
# ADR-005: Event-Driven Architecture for Order Processing

**Date**: 2024-02-20
**Status**: Accepted
**Deciders**: SA Team, Platform Lead

## Context
Order processing involves 5 steps: validate → reserve inventory → charge
payment → send confirmation → update analytics. Currently synchronous,
taking 3-5 seconds and causing timeouts under load.

## Decision
Move to event-driven architecture using Redis Streams for order processing.
The API returns immediately with "order accepted", and processing happens
asynchronously via events.

## Alternatives Considered
| Option | Pros | Cons |
|--------|------|------|
| Keep synchronous | Simple, easy to debug | 3-5s response time, timeout risk |
| **Redis Streams** | **Already in stack, good performance, simple** | **Not as durable as Kafka** |
| Apache Kafka | Durable, replay capability, high throughput | Operational complexity, separate infra |
| AWS SQS | Managed, no ops | Vendor lock-in, higher latency |

## Consequences
### Positive
- API response time drops from 3-5s to <100ms
- System handles 10x more orders (processing is decoupled)
- Failures in one step don't block others

### Negative
- Eventual consistency (order status updates async)
- Need dead letter queue for failed events
- More complex debugging (distributed tracing required)

### Risks
- Redis Streams lacks Kafka-level durability — if we outgrow it,
  migration to Kafka needed (mitigated: abstract behind event interface)
```

---

## Documentation Beyond ADRs

### Architecture Documentation Types

| Document | Audience | Purpose | Update Frequency |
| --- | --- | --- | --- |
| **ADRs** | Engineers, future you | Why decisions were made | Per decision |
| **System Context Diagram** | Everyone | How system fits in the organisation | Quarterly |
| **Container Diagram** | Engineers | Services, databases, message queues | Monthly |
| **Sequence Diagrams** | Engineers | Request flows, event flows | Per feature |
| **Runbook** | Ops/On-call | How to handle incidents | Per issue |
| **API Documentation** | Consumers | How to use the API | Per release |

### C4 Model — 4 Levels of Diagrams

```
Level 1: SYSTEM CONTEXT — bird's eye view
  "Our system talks to Payment Provider, Email Service, and Mobile App"

Level 2: CONTAINER — zoom into our system
  "API Gateway → Order Service → PostgreSQL
                → Payment Worker → Redis Streams
                → Notification Service → SendGrid"

Level 3: COMPONENT — zoom into one service
  "Order Service has: OrderController, OrderRepository,
   InventoryClient, PaymentClient, EventPublisher"

Level 4: CODE — class/function level (rarely needed as a doc)
  "Only for complex algorithms worth documenting"
```

```
  Level 1: System Context
  ┌────────────────────────────────────┐
  │         E-Commerce System          │
  │                                    │
  │  Web App    Mobile App   Admin     │
  │     │           │          │       │
  │     └─────┬─────┘          │       │
  │           ▼                ▼       │
  │    ┌─────────────┐  ┌──────────┐  │
  │    │  Our System  │  │ Internal │  │
  │    │             │  │  Tools   │  │
  │    └──────┬──────┘  └──────────┘  │
  │           │                        │
  └───────────┼────────────────────────┘
              │
    ┌─────────┼──────────┐
    ▼         ▼          ▼
  Stripe   SendGrid   Google Maps
  (Pay)    (Email)    (Location)
```

---

## How to Present Architecture in an Interview

### The Framework: Context → Constraints → Options → Decision → Trade-offs

```
1. CONTEXT:  "We had an e-commerce platform processing 10K orders/day..."
2. CONSTRAINTS: "Budget was limited, team had 4 Node.js developers..."
3. OPTIONS:  "We evaluated PostgreSQL vs MongoDB vs DynamoDB..."
4. DECISION: "We chose PostgreSQL because..."
5. TRADE-OFFS: "The trade-off was horizontal scaling complexity,
                which we mitigated with read replicas and partitioning."

This framework works for ANY design question.
```

---

## Where to Store ADRs

```
project/
├── docs/
│   ├── adr/
│   │   ├── 001-use-postgresql.md
│   │   ├── 002-jwt-for-auth.md
│   │   ├── 003-event-driven-orders.md
│   │   ├── 004-redis-caching.md
│   │   └── template.md
│   ├── diagrams/
│   │   ├── system-context.png
│   │   └── container-diagram.png
│   └── runbooks/
│       ├── db-failover.md
│       └── high-error-rate.md
```

### ADR Lifecycle

```
Proposed → Accepted → (lives forever as history)
                   → Deprecated (no longer relevant)
                   → Superseded by ADR-XXX (replaced by new decision)

RULE: Never delete an ADR. Mark it as deprecated/superseded.
      History of decisions is valuable even when decisions change.
```

---

## Runbook Template (Bonus — Architects Write These Too)

```markdown
# Runbook: High Error Rate on Order Service

## Symptoms
- Error rate > 5% on /api/orders endpoint
- Alert: "order-service-error-rate-high" firing

## Likely Causes (check in order)
1. Database connection pool exhausted
2. Payment gateway timeout
3. Redis connection failure
4. Bad deployment (check recent deployments)

## Diagnosis Steps
1. Check Grafana dashboard: Order Service → Error Rate panel
2. Check logs: `kubectl logs -l app=order-service --tail=100`
3. Check DB connections: `SELECT count(*) FROM pg_stat_activity;`
4. Check Redis: `redis-cli ping`

## Resolution
- If DB pool exhausted: `kubectl scale deployment order-service --replicas=2`
  and investigate slow queries
- If payment gateway: Check Stripe status page, enable circuit breaker
- If bad deploy: `kubectl rollout undo deployment order-service`

## Escalation
- If not resolved in 15 min → page Backend Lead
- If payment-related → page Payment Team
```

---

## Interview Scenarios

### "How do you document architecture decisions?"

> "I use **Architecture Decision Records (ADRs)** — lightweight documents stored in Git alongside the code. Each one captures the **context** (why the decision was needed), the **options considered** with pros/cons, the **decision** made, and the **consequences** (positive, negative, risks). They're numbered sequentially and never deleted — if a decision changes, we create a new ADR that supersedes the old one. This means any engineer can understand WHY the system is built this way, even years later."

### "How do you communicate architecture to different stakeholders?"

> "I use the **C4 model** — four zoom levels. For **executives**: Level 1 system context diagram showing how our system connects to external services. For **engineering managers**: Level 2 container diagram showing services, databases, and queues. For **developers**: Level 3 component diagram of specific services, plus sequence diagrams for complex flows. Each level adds detail for its audience."

### "Tell me about a time you disagreed with a technical decision."

> "I use ADRs specifically for this — when there's disagreement, we write up the options with objective criteria (team skills, cost, timeline, scalability needs) and evaluate together. The ADR records the final decision AND the dissenting view. This keeps it professional and ensures the reasoning is captured. Six months later, we can revisit and see if the decision held up."

---

## Key Takeaways

1. **ADRs** capture WHY, not just what — stored in Git, never deleted
2. **Template**: Context → Decision → Alternatives → Consequences
3. **C4 Model** = 4 zoom levels: System → Container → Component → Code
4. **Present architecture**: Context → Constraints → Options → Decision → Trade-offs
5. **Runbooks** = step-by-step incident resolution for on-call engineers
6. **Supersede, don't delete** — old decisions are valuable history
7. Every architect should be able to communicate at ALL levels of the C4 model
