# 5.1 — Monolith vs Microservices vs Modular Monolith

> The most common SA question. The answer is almost never "microservices from day 1".

---

## The Monolith

All business logic deployed as one unit.

```
┌─────────────────────────────────────┐
│           MONOLITH                   │
│                                      │
│  ┌──────┐  ┌──────┐  ┌──────────┐  │
│  │Users │  │Orders│  │Payments  │  │
│  └──────┘  └──────┘  └──────────┘  │
│  ┌──────┐  ┌──────┐  ┌──────────┐  │
│  │Email │  │Auth  │  │Analytics │  │
│  └──────┘  └──────┘  └──────────┘  │
└──────────────────┬──────────────────┘
                   │
             ┌─────▼─────┐
             │  1 Database│
             └───────────┘
```

### Node.js Monolith Example Structure

```
src/
├── app.js              ← Express app setup
├── routes/
│   ├── users.js
│   ├── orders.js
│   └── payments.js
├── services/
│   ├── UserService.js
│   ├── OrderService.js
│   └── PaymentService.js
├── models/             ← DB queries/ORM
│   ├── User.js
│   └── Order.js
├── middleware/
│   ├── auth.js
│   └── rateLimit.js
└── db/
    └── pool.js
```

**Strengths:**

- Simple to develop, test, deploy
- No network overhead between components
- Transactions across domains are trivial (same DB)
- Easy debugging — one log stream
- Fast for small/medium teams

**Weaknesses:**

- Scale the whole app even if only one feature is hot
- Long build/test times as codebase grows
- One bug can crash everything
- Tech stack locked in for all components
- Difficult to have independent team deployments

---

## Microservices

Each business domain is an independently deployable service with its own database.

```
          ┌──────────┐
          │ API      │
          │ Gateway  │
          └────┬─────┘
               │
   ┌───────────┼───────────┐
   ▼           ▼           ▼
┌──────────┐ ┌──────────┐ ┌──────────┐
│  User    │ │  Orders  │ │ Payments │
│ Service  │ │ Service  │ │ Service  │
│  +DB     │ │  +DB     │ │  +DB     │
└──────────┘ └──────────┘ └──────────┘
      ▲             ▲           │
      │             │           │ (event)
      └─────────────────────────┘
            Message Bus
```

**Strengths:**

- Scale individual services independently
- Independent deployments (teams ship without coordinating)
- Tech stack per service (Node.js API, Go for compute, Python for ML)
- Fault isolation (Payments down ≠ App down)
- Small codebases = faster builds, comprehensible units

**Weaknesses:**

- Massive operational complexity (N services, N databases, N deployments)
- Distributed transactions are hard (Saga pattern needed)
- Network latency + failure handling everywhere
- Distributed tracing required to debug
- Service discovery, load balancing for every service
- Every team needs DevOps knowledge

### Node.js Microservice (Minimal)

```js
// orders-service/src/index.js
const express = require('express');
const { Pool } = require('pg');

const app = express();
const db = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(express.json());

// This service ONLY knows about orders
// It calls User Service for user data when needed
app.get('/orders/:id', authenticate, async (req, res) => {
  const order = await db.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
  if (!order.rows.length) return res.status(404).json({ error: 'Not found' });

  // Call User Service for user details (inter-service call)
  const userResponse = await fetch(`http://user-service:3001/users/${order.rows[0].userId}`, {
    headers: { 'Authorization': req.headers.authorization }
  });
  const user = await userResponse.json();

  res.json({ ...order.rows[0], user });
});

app.listen(process.env.PORT || 3000);
```

---

## The Modular Monolith — The Sweet Spot

A monolith with strict module boundaries — same process, enforced separation:

```
┌──────────────────────────────────────────────────┐
│                MODULAR MONOLITH                   │
│                                                   │
│  ┌─────────────────┐  ┌─────────────────┐        │
│  │   Users Module  │  │  Orders Module  │        │
│  │                 │  │                 │        │
│  │ ┌─────────────┐ │  │ ┌─────────────┐│        │
│  │ │ Routes      │ │  │ │ Routes      ││        │
│  │ │ Services    │ │  │ │ Services    ││        │
│  │ │ Repo/DB     │ │  │ │ Repo/DB     ││        │
│  │ └─────────────┘ │  │ └─────────────┘│        │
│  │ Public API ──▶  │  │ Public API ──▶ │        │
│  └──────┬──────────┘  └──────┬─────────┘        │
│         │  inter-module        │                  │
│         └──── calls API ───────┘                 │
│              (no direct DB access                 │
│               across modules!)                    │
└──────────────────────────────────────────────────┘
         │ single deployment
    ┌────▼────┐
    │  1 DB   │  (but separate schemas per module)
    └─────────┘
```

### Node.js Modular Monolith Structure

```
src/
├── modules/
│   ├── users/
│   │   ├── users.router.js
│   │   ├── users.service.js      ← Public API for other modules
│   │   ├── users.repository.js   ← DB access (private)
│   │   └── users.model.js
│   ├── orders/
│   │   ├── orders.router.js
│   │   ├── orders.service.js     ← Public API
│   │   ├── orders.repository.js  ← DB access
│   │   └── orders.model.js       ← Orders module imports UserService, not UserRepo!
│   └── payments/
│       └── ...
├── shared/
│   ├── middleware/
│   ├── events/                   ← Intra-process event bus
│   └── db/
└── app.js
```

```js
// RULE: Orders module accesses users via public API, not DB
// ─────────────────────────────────────
// BAD (tight coupling):
const { getUserById } = require('../users/users.repository'); // DB access!

// GOOD (module boundary respected):
const { getUserById } = require('../users/users.service'); // Public API
```

```js
// Intra-process event bus for module communication (loose coupling)
const EventEmitter = require('events');

class AppEventBus extends EventEmitter {}
const eventBus = new AppEventBus();

// In orders module: emit event after order created
eventBus.emit('order.created', { orderId, userId, total });

// In notifications module: listen and react
eventBus.on('order.created', async ({ orderId, userId }) => {
  await sendOrderConfirmationEmail(userId, orderId);
});

// This is loosely coupled — Orders doesn't know about Notifications
```

---

## When to Choose What

```
Question: "Should we use microservices?"

Team size < 10 engineers?            → Monolith or Modular Monolith
Product is < 2 years old?            → Monolith or Modular Monolith
Clear domain boundaries not yet?     → Start with Modular Monolith

Team size 10-50 engineers?           → Modular Monolith → extract when painful
Clear deployment independence needed? → Microservices for THOSE domains

Team size 50+?                       → Microservices (by then you FEEL the pain)
Different scale requirements per     → Microservices
component?

ALWAYS start with Modular Monolith.
Extract services when you feel specific pain, not preemptively.
```

### Strangler Fig Pattern — Monolith to Microservices Migration

```
Phase 1: Monolith handles everything
          API Gateway → Monolith

Phase 2: Extract "Payments" (most complexity, different team)
          API Gateway → /api/payments → Payments Service
                     → everything else → Monolith

Phase 3: Extract more services as needed
          (strangling the monolith gradually)
```

---

## Conway's Law (Critical SA Insight)

> "Organizations which design systems are constrained to produce designs which are copies of the communication structures of those organizations."

**In practice:**

```
If you have:          You'll build:
─────────────────     ─────────────────────────────
1 team                1 service (monolith)
3 backend + 1 DB team 3-tier architecture
Teams by domain       Domain-driven microservices
Feature teams         Feature-based modules
```

Microservices solve **organisational problems** (independent deployments, team autonomy) MORE than technical problems. If your team is 5 people, microservices create coordination overhead without the benefit.

---

→ Next: [Event-Driven Architecture](/sa-learning-path/05-architecture-patterns/02-event-driven)
