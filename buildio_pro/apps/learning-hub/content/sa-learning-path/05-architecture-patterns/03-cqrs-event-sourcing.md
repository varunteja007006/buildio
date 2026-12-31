# CQRS & Event Sourcing

> **Interview one-liner**: "CQRS separates reads from writes into different models. Event Sourcing stores every change as an event, not just the final state."

---

## CQRS — Command Query Responsibility Segregation

### The Problem It Solves

```
TRADITIONAL: One model for reads AND writes
  Product table: { id, name, price, stock, description, ... }

  Write: UPDATE products SET stock = stock - 1 WHERE id = 42
  Read:  SELECT p.*, AVG(r.rating), COUNT(r.id)
         FROM products p JOIN reviews r ON r.product_id = p.id
         WHERE p.category = 'electronics'
         GROUP BY p.id ORDER BY popularity DESC LIMIT 20

  Problem: The write model is simple, but the read query is complex.
  Indexes that help reads hurt write performance, and vice versa.
```

```
CQRS: SEPARATE models for reads and writes

  WRITE MODEL (commands):              READ MODEL (queries):
  ┌─────────────────┐                  ┌──────────────────────────┐
  │ products table   │  ──[event]──►   │ product_search_view      │
  │ {id, name, price,│                 │ {id, name, price, stock, │
  │  stock}          │                 │  avg_rating, review_count,│
  └─────────────────┘                  │  popularity_score}       │
                                       └──────────────────────────┘
  Optimised for writes:                Optimised for reads:
  - Simple table                       - Pre-computed, denormalized
  - Minimal indexes                    - All JOINs pre-done
  - Fast inserts/updates               - Fast SELECTs, no JOINs needed
```

### Node.js CQRS Example

```javascript
// ── COMMAND SIDE (writes) ──
// Simple, normalized, optimised for consistency
app.post('/products', async (req, res) => {
  const { name, price, stock } = req.body;

  const { rows } = await writePool.query(
    'INSERT INTO products (name, price, stock) VALUES ($1, $2, $3) RETURNING *',
    [name, price, stock]
  );

  // Publish event to update read model
  await eventBus.publish('PRODUCT_CREATED', rows[0]);

  res.status(201).json(rows[0]);
});

app.put('/products/:id/stock', async (req, res) => {
  const { quantity } = req.body;

  const { rows } = await writePool.query(
    'UPDATE products SET stock = stock - $1 WHERE id = $2 AND stock >= $1 RETURNING *',
    [quantity, req.params.id]
  );

  if (rows.length === 0) throw new Error('Out of stock');

  await eventBus.publish('STOCK_UPDATED', { productId: req.params.id, newStock: rows[0].stock });

  res.json(rows[0]);
});

// ── QUERY SIDE (reads) ──
// Denormalized, pre-computed, optimised for speed
app.get('/products', async (req, res) => {
  // Read from the VIEW — no JOINs, everything pre-computed
  const { rows } = await readPool.query(
    `SELECT * FROM product_read_view
     WHERE category = $1
     ORDER BY popularity_score DESC
     LIMIT 20`,
    [req.query.category]
  );
  res.json(rows);
});

// ── EVENT HANDLER: keeps read model in sync ──
eventBus.on('PRODUCT_CREATED', async (product) => {
  await readPool.query(
    `INSERT INTO product_read_view (id, name, price, stock, avg_rating, review_count, popularity_score)
     VALUES ($1, $2, $3, $4, 0, 0, 0)`,
    [product.id, product.name, product.price, product.stock]
  );
});

eventBus.on('REVIEW_ADDED', async ({ productId, rating }) => {
  await readPool.query(
    `UPDATE product_read_view
     SET review_count = review_count + 1,
         avg_rating = (avg_rating * review_count + $1) / (review_count + 1),
         popularity_score = (review_count + 1) * ((avg_rating * review_count + $1) / (review_count + 1))
     WHERE id = $2`,
    [rating, productId]
  );
});
```

### When to Use CQRS

```
✅ USE CQRS when:
  - Reads and writes have very different shapes (list page vs form submission)
  - Read-heavy system (100:1 read-to-write ratio)
  - Need different scaling for reads vs writes
  - Complex read queries that slow down write performance

❌ DON'T USE CQRS when:
  - Simple CRUD (blog, admin panel)
  - Same model works fine for both reads and writes
  - Low traffic — the complexity isn't justified
```

---

## Event Sourcing — Store Events, Not State

### Traditional vs Event Sourcing

```
TRADITIONAL:
  Bank Account table: { id: 1, balance: 750 }
  We only know the CURRENT state. How did we get to 750? No idea.

EVENT SOURCING:
  Event Store:
    1. AccountOpened    { accountId: 1 }                    → balance: 0
    2. MoneyDeposited   { accountId: 1, amount: 1000 }      → balance: 1000
    3. MoneyWithdrawn   { accountId: 1, amount: 200 }       → balance: 800
    4. MoneyWithdrawn   { accountId: 1, amount: 50 }        → balance: 750

  Current state = replay all events from the beginning
  We know EXACTLY how we got to 750. Full audit trail.
```

**The key rule**: Events are IMMUTABLE. You never update or delete an event. You only append new events.

### Event Sourcing in Node.js

```javascript
// ── EVENT STORE ──
// Table: event_store (id SERIAL, stream_id TEXT, event_type TEXT, data JSONB, version INT, created_at TIMESTAMP)

async function appendEvent(streamId, eventType, data, expectedVersion) {
  // Optimistic concurrency: only append if version matches
  const { rows } = await pool.query(
    `INSERT INTO event_store (stream_id, event_type, data, version, created_at)
     SELECT $1, $2, $3, COALESCE(MAX(version), 0) + 1, NOW()
     FROM event_store WHERE stream_id = $1
     HAVING COALESCE(MAX(version), 0) = $4
     RETURNING *`,
    [streamId, eventType, JSON.stringify(data), expectedVersion]
  );

  if (rows.length === 0) {
    throw new Error('Concurrency conflict — another event was appended');
  }

  return rows[0];
}

async function getEvents(streamId) {
  const { rows } = await pool.query(
    'SELECT * FROM event_store WHERE stream_id = $1 ORDER BY version ASC',
    [streamId]
  );
  return rows;
}

// ── AGGREGATE: rebuild state from events ──
class BankAccount {
  constructor() {
    this.balance = 0;
    this.status = 'new';
    this.version = 0;
  }

  // Apply each event to build current state
  apply(event) {
    switch (event.event_type) {
      case 'ACCOUNT_OPENED':
        this.status = 'active';
        break;
      case 'MONEY_DEPOSITED':
        this.balance += event.data.amount;
        break;
      case 'MONEY_WITHDRAWN':
        this.balance -= event.data.amount;
        break;
      case 'ACCOUNT_CLOSED':
        this.status = 'closed';
        break;
    }
    this.version = event.version;
  }

  // Load from event store
  static async load(accountId) {
    const events = await getEvents(`account-${accountId}`);
    const account = new BankAccount();
    account.id = accountId;
    for (const event of events) {
      account.apply(event);
    }
    return account;
  }
}

// ── COMMANDS: validate business rules, then append event ──
async function deposit(accountId, amount) {
  const account = await BankAccount.load(accountId);

  if (account.status !== 'active') throw new Error('Account is not active');
  if (amount <= 0) throw new Error('Amount must be positive');

  await appendEvent(`account-${accountId}`, 'MONEY_DEPOSITED', { amount }, account.version);
}

async function withdraw(accountId, amount) {
  const account = await BankAccount.load(accountId);

  if (account.status !== 'active') throw new Error('Account is not active');
  if (account.balance < amount) throw new Error('Insufficient funds');

  await appendEvent(`account-${accountId}`, 'MONEY_WITHDRAWN', { amount }, account.version);
}

// ── API ──
app.post('/accounts/:id/deposit', async (req, res) => {
  await deposit(req.params.id, req.body.amount);
  const account = await BankAccount.load(req.params.id);
  res.json({ balance: account.balance });
});

app.get('/accounts/:id', async (req, res) => {
  const account = await BankAccount.load(req.params.id);
  res.json({ balance: account.balance, status: account.status });
});

// BONUS: get account state at ANY point in time
app.get('/accounts/:id/history', async (req, res) => {
  const events = await getEvents(`account-${req.params.id}`);

  // Replay events up to a specific date
  const asOfDate = req.query.asOf ? new Date(req.query.asOf) : new Date();
  const account = new BankAccount();
  const history = [];

  for (const event of events) {
    if (new Date(event.created_at) > asOfDate) break;
    account.apply(event);
    history.push({
      type: event.event_type,
      data: event.data,
      balanceAfter: account.balance,
      at: event.created_at,
    });
  }

  res.json({ currentBalance: account.balance, history });
});
```

### Snapshots — Performance Optimisation

```
Problem: Account has 10,000 events. Loading = replaying all 10,000. Slow.

Solution: Periodically save a SNAPSHOT (the computed state).
  Load snapshot (version 9900) → replay only events 9901-10000 → fast!
```

```javascript
// Save snapshot every 100 events
async function saveSnapshot(accountId, account) {
  await pool.query(
    `INSERT INTO snapshots (stream_id, version, data)
     VALUES ($1, $2, $3)
     ON CONFLICT (stream_id) DO UPDATE SET version = $2, data = $3`,
    [`account-${accountId}`, account.version, JSON.stringify({ balance: account.balance, status: account.status })]
  );
}

// Load with snapshot
static async load(accountId) {
  const snapshot = await pool.query(
    'SELECT * FROM snapshots WHERE stream_id = $1', [`account-${accountId}`]
  );

  const account = new BankAccount();
  account.id = accountId;

  let fromVersion = 0;
  if (snapshot.rows.length > 0) {
    const data = snapshot.rows[0].data;
    account.balance = data.balance;
    account.status = data.status;
    account.version = snapshot.rows[0].version;
    fromVersion = snapshot.rows[0].version;
  }

  // Only replay events AFTER the snapshot
  const events = await pool.query(
    'SELECT * FROM event_store WHERE stream_id = $1 AND version > $2 ORDER BY version',
    [`account-${accountId}`, fromVersion]
  );

  for (const event of events.rows) {
    account.apply(event);
  }

  return account;
}
```

---

## CQRS + Event Sourcing Together

```
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│   Command (Write)                    Query (Read)                │
│   ┌─────────┐                        ┌────────────────┐         │
│   │ Validate │                        │ Read-Optimised │         │
│   │ Business │                        │ View (SQL/     │         │
│   │ Rules    │                        │ Elasticsearch) │         │
│   └────┬─────┘                        └───────▲────────┘         │
│        │                                      │                  │
│        ▼                                      │                  │
│   ┌──────────┐     ┌──────────┐     ┌────────┴────────┐         │
│   │  Append  │────►│  Event   │────►│   Projection    │         │
│   │  Event   │     │  Store   │     │   (builds read  │         │
│   └──────────┘     └──────────┘     │    model)       │         │
│                                      └─────────────────┘         │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘

Write side: validates + appends events
Event Store: immutable log of everything that happened
Projections: transform events into query-optimised views
Read side: fast queries on pre-built views
```

---

## When to Use / NOT Use

| Pattern | Use When | Don't Use When |
| --- | --- | --- |
| **CQRS alone** | Reads and writes are very different | Simple CRUD |
| **Event Sourcing alone** | Need full audit trail, time-travel | Simple data, no audit needed |
| **CQRS + ES** | Financial systems, compliance, complex domains | Blogs, landing pages, admin panels |

---

## Interview Scenarios

### "Design an accounting system"

> "**Event Sourcing** is perfect here. Every transaction is an immutable event: deposits, withdrawals, transfers. The current balance is computed by replaying events. This gives us a **complete audit trail** — regulators can see exactly what happened and when. I'd use **CQRS** to separate the write model (append events) from the read model (pre-computed account summaries, monthly statements). Snapshots every 1000 events for performance."

### "What's the downside of event sourcing?"

> "**Complexity** — it's harder to build, debug, and maintain. Replaying events for every read is slow without snapshots. **Schema evolution** is tricky — if event structure changes, old events still need to be readable. **Eventual consistency** between write and read models (read model lags behind by milliseconds). It's only worth it when you need the audit trail or time-travel capability."

### "Explain CQRS with a real example"

> "Think of Twitter. **Write side**: simple — user posts a tweet (INSERT into tweets table). **Read side**: complex — the home timeline needs to show tweets from 500 people you follow, sorted by relevance, with engagement counts. These are fundamentally different operations. With CQRS, the write model stores tweets simply. A projection builds pre-computed timelines for each user in a read-optimised store (like Redis sorted sets). Reading the timeline is O(1) — just fetch the pre-built feed."

---

## Key Takeaways

1. **CQRS**: Separate read model (denormalized, fast) from write model (normalized, consistent)
2. **Event Sourcing**: Store events, not state. Current state = replay all events.
3. **Together**: Events are the source of truth, projections build read views
4. **Audit trail**: Event sourcing gives you free, immutable audit logs
5. **Time travel**: Replay events up to any point in time to see past state
6. **Snapshots**: Cache the computed state every N events so you don't replay from zero
7. **Don't over-engineer**: 90% of apps are fine with a regular SQL table
