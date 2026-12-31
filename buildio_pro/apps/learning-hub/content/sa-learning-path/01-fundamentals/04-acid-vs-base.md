# 1.4 — ACID vs BASE

> Understanding these two consistency models helps you choose the right database — and explain your choice to stakeholders.

---

## ACID — Strong Guarantees (Relational DBs)

ACID is a set of properties that guarantee database transactions are processed reliably.

### A — Atomicity

**"All or nothing"**

A transaction either **fully completes** or **fully reverts**. There is no partial state.

```js
// Classic bank transfer — atomic by design
const client = await db.connect();
try {
  await client.query('BEGIN');

  // Debit account A
  await client.query(
    'UPDATE accounts SET balance = balance - $1 WHERE id = $2',
    [100, 'account-A']
  );

  // Credit account B
  await client.query(
    'UPDATE accounts SET balance = balance + $1 WHERE id = $2',
    [100, 'account-B']
  );

  await client.query('COMMIT');
  // Both happen or neither happens — Atomicity!

} catch (err) {
  await client.query('ROLLBACK');
  // If ANYTHING fails above, BOTH operations are rolled back
  // Account A never loses money if Account B credit fails
  throw err;
} finally {
  client.release();
}
```

### C — Consistency

**"Data always moves from one valid state to another"**

Every transaction must leave the database in a valid state with respect to all defined rules (foreign keys, constraints, triggers).

```sql
-- Consistency enforcement via constraints
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),  -- FK constraint
  total DECIMAL CHECK (total >= 0),           -- Check constraint
  status VARCHAR NOT NULL DEFAULT 'pending'
);

-- If user_id doesn't exist, INSERT is rejected → Consistency maintained
-- If total is negative, INSERT is rejected → Consistency maintained
```

### I — Isolation

**"Concurrent transactions don't interfere with each other"**

PostgreSQL Isolation Levels:

| Level | Dirty Read | Non-Repeatable Read | Phantom Read |
| --- | --- | --- | --- |
| READ UNCOMMITTED | Possible | Possible | Possible |
| READ COMMITTED *(PG default)* | Prevented | Possible | Possible |
| REPEATABLE READ | Prevented | Prevented | Possible |
| SERIALIZABLE | Prevented | Prevented | Prevented |

```js
// Example: Double-spend prevention with SERIALIZABLE isolation
async function processPayment(userId, amount) {
  const client = await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE');

    const { rows } = await client.query(
      'SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE',
      [userId]
    );

    if (rows[0].balance < amount) {
      throw new Error('Insufficient funds');
    }

    await client.query(
      'UPDATE wallets SET balance = balance - $1 WHERE user_id = $2',
      [amount, userId]
    );

    await client.query('COMMIT');
    // Even with 100 concurrent requests for same user,
    // Serializable isolation prevents double-spend

  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

### D — Durability

**"Committed transactions survive crashes"**

Once you get a commit acknowledgment, data is persisted — even if the server crashes immediately after.

PostgreSQL uses Write-Ahead Logging (WAL) — every change is written to a log file before being applied to the data file. On crash recovery, it replays the log.

```js
// After this resolves successfully, data is durable
await client.query('COMMIT');
// PostgreSQL has flushed to WAL on disk — crash-safe
```

---

## BASE — Relaxed Guarantees (NoSQL / Distributed DBs)

BASE is the counterpart to ACID, used in NoSQL databases:

| Letter | Meaning |
| --- | --- |
| **B**asically Available | The system guarantees availability, but it might be stale |
| **S**oft State | The state of the system may change over time, even without input |
| **E**ventually Consistent | The system will eventually become consistent |

### Basically Available

```js
// Cassandra / DynamoDB style — always responds
const dynamodb = new AWS.DynamoDB.DocumentClient();

async function getUserProfile(userId) {
  // This will ALWAYS return something (even during partial outage)
  // It might return slightly old data during a partition
  const result = await dynamodb.get({
    TableName: 'UserProfiles',
    Key: { userId },
    ConsistentRead: false // AP mode — might be stale, never fails
  }).promise();

  return result.Item;
}
```

### Soft State

The system doesn't need to remain consistent — it's acceptable to have temporary inconsistency during synchronisation.

```
User updates their bio on Server 1 at T=0ms
Server 1 starts replicating to Server 2 and Server 3
At T=100ms, Server 2 still has old bio (soft state — not yet synced)
At T=150ms, all servers have new bio (eventual consistency achieved)
```

### Eventually Consistent

```js
// Shopping cart example — eventual consistency is fine
// User adds item to cart → write to DynamoDB
// If two tabs add items simultaneously, the final cart
// might merge both additions eventually

async function addToCart(userId, itemId) {
  await dynamodb.update({
    TableName: 'Carts',
    Key: { userId },
    UpdateExpression: 'ADD items :item',
    ExpressionAttributeValues: { ':item': dynamodb.createSet([itemId]) }
  }).promise();
  // This uses DynamoDB's set add — eventual conflicts resolve correctly
}
```

---

## ACID vs BASE Side-by-Side

```
          ACID                        BASE
          ────                        ────
Database  PostgreSQL, MySQL           Cassandra, DynamoDB, MongoDB
          Oracle, SQL Server          CouchDB, Riak

Trades    Availability, Performance   Consistency (temporarily)

Good for  Financial transactions      Social feeds
          Order processing            Product catalogs
          User authentication         Analytics
          Inventory (strict)          Recommendations
          Healthcare records          Click tracking

Scaling   Harder to scale             Built for horizontal scale
```

---

## BASE Consistency Patterns in Node.js

### Pattern 1: Read-Your-Writes Consistency

After a write, the user should see their OWN write immediately:

```js
async function updateUserBio(userId, newBio) {
  // Write to primary
  await primaryDb.query('UPDATE users SET bio = $1 WHERE id = $2', [newBio, userId]);

  // Invalidate or update cache for this specific user
  await cache.del(`user:${userId}`); // Force next read to hit primary

  // Or use sticky routing: next N requests from this user → primary
  await cache.set(`user:${userId}:read_primary_until`, Date.now() + 5000);
}

async function getUser(userId) {
  const readPrimary = await cache.get(`user:${userId}:read_primary_until`);

  if (readPrimary && Date.now() < parseInt(readPrimary)) {
    return primaryDb.query('SELECT * FROM users WHERE id = $1', [userId]);
  }

  return replicaDb.query('SELECT * FROM users WHERE id = $1', [userId]);
}
```

### Pattern 2: Monotonic Reads

A user should never see data go backwards in time:

```js
// Store a version/timestamp with cached data
async function getUserProfile(userId, clientVersion = 0) {
  const cached = await cache.get(`user:${userId}`);

  if (cached) {
    const parsed = JSON.parse(cached);
    if (parsed.version >= clientVersion) {
      return parsed; // This read is at least as new as what client has seen
    }
  }

  // Fetch fresh if would go backwards
  const fresh = await db.query('SELECT *, updated_at FROM users WHERE id = $1', [userId]);
  await cache.setEx(`user:${userId}`, 300, JSON.stringify({
    ...fresh.rows[0],
    version: fresh.rows[0].updated_at.getTime()
  }));
  return fresh.rows[0];
}
```

---

## Choosing ACID vs BASE: The SA Decision

```
Is the operation financial or inventory-critical?
  ├─ YES → ACID (PostgreSQL) — data loss/corruption = business loss
  └─ NO → Continue...
     │
     Can the user tolerate seeing data that's 1-2 seconds old?
     ├─ NO → ACID
     └─ YES → Continue...
               │
               Does the system need to remain available during DB failures?
               ├─ YES → BASE (AP database)
               └─ NO → ACID is fine
```

---

## Two-Phase Commit (2PC) — Distributed ACID

What if you need ACID guarantees ACROSS multiple databases?

```
Coordinator Node         Participant 1        Participant 2
      │                      (Orders DB)         (Inventory DB)
      │
      ├─── Phase 1: PREPARE ──────▶ "Can you commit?" ──────▶ "Can you commit?"
      │◀── "YES, I'm ready" ───────                 ◀────── "YES, I'm ready"
      │
      ├─── Phase 2: COMMIT ───────▶ "COMMIT" ────────────▶ "COMMIT"
      │
      └─── DONE: Both committed atomically
```

2PC is **slow and blocking** — this is why microservices typically use the **Saga Pattern** instead (covered in Phase 5).

---

## Summary

|  | ACID | BASE |
| --- | --- | --- |
| Consistency | Strong & immediate | Eventual |
| Availability | May sacrifice during partition | Always available |
| Performance | Slower (locking, coordination) | Higher throughput |
| Scale | Vertical first | Horizontal native |
| Use case | Transactions, critical data | Scale, speed, availability |

---

→ Next: [HTTP/HTTPS Deep Dive](/sa-learning-path/02-networking/01-http-https)

→ Or: [Scalability Review](/sa-learning-path/01-fundamentals/03-scalability)
