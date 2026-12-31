# 1.2 — CAP Theorem

> The single most important theorem in distributed systems. Every database you've ever used makes a choice here.

---

## What is CAP Theorem?

Formulated by Eric Brewer (2000), proven by Gilbert & Lynch (2002):

> **In any distributed system, you can only guarantee 2 of these 3 properties simultaneously:**

```
         Consistency (C)
              △
             / \
            /   \
           /     \
          /       \
         ▼─────────▼
   Availability (A) ─── Partition Tolerance (P)
```

| Property | Definition |
| --- | --- |
| **Consistency (C)** | Every read receives the most recent write (or an error). All nodes see the same data at the same time. |
| **Availability (A)** | Every request gets a response (not necessarily the most recent data). The system never refuses to respond. |
| **Partition Tolerance (P)** | The system continues operating even when network messages between nodes are lost or delayed. |

---

## The Critical Insight: P is NOT Optional

In a real distributed system, **network partitions WILL happen** (network cables fail, switches drop packets, data centers disconnect).

Therefore: **You must always choose P**, and then decide between C and A when a partition occurs.

The real choice is:

- **CP (Consistency + Partition Tolerance)** → When a partition occurs, refuse to answer rather than give stale data
- **AP (Availability + Partition Tolerance)** → When a partition occurs, answer with potentially stale data rather than fail

---

## Real Database Examples

### CP Databases (Choose Consistency)

```
PostgreSQL (with synchronous replication)
MySQL (with synchronous replication)
MongoDB (in strong consistency mode)
Redis (in cluster mode, certain operations)
HBase, Zookeeper
```

**Behaviour during partition:** Returns an error / times out rather than returning stale data.

**Use when:** Financial transactions, inventory systems, anything where stale data = real damage.

### AP Databases (Choose Availability)

```
Cassandra
DynamoDB (default)
CouchDB
MongoDB (in eventual consistency mode)
Riak
```

**Behaviour during partition:** Returns potentially stale data but always responds.

**Use when:** Social media feeds, product recommendations, DNS, anything where "slightly old" data is acceptable.

---

## Node.js Code Illustrating the Trade-off

### AP Pattern — Return stale data from cache (availability wins)

```js
const redis = require('redis');
const { Pool } = require('pg');

const cache = redis.createClient();
const db = new Pool({ connectionString: process.env.DATABASE_URL });

// AP approach: cache-first, stale is OK for product listings
async function getProducts() {
  try {
    const cached = await cache.get('products:all');
    if (cached) {
      return JSON.parse(cached); // Might be stale, but system stays available
    }
  } catch (cacheError) {
    // Cache is partitioned/down — still serve from DB (availability priority)
    console.warn('Cache unavailable, falling back to DB', cacheError.message);
  }

  const result = await db.query('SELECT * FROM products LIMIT 100');
  await cache.setEx('products:all', 60, JSON.stringify(result.rows));
  return result.rows;
}
```

### CP Pattern — Fail fast rather than return stale data (consistency wins)

```js
// CP approach: bank balance must be consistent
async function getAccountBalance(accountId) {
  // We ONLY read from primary (leader) — never from replicas
  // If primary is unreachable, we throw an error rather than
  // return a potentially stale replica value

  const primary = getPrimaryConnection(); // direct to primary DB

  try {
    const result = await primary.query(
      'SELECT balance FROM accounts WHERE id = $1 FOR UPDATE',
      [accountId]
    );
    return result.rows[0].balance;
  } catch (err) {
    // Partition or failure — throw error, do NOT fall back to replica
    throw new Error('Account service temporarily unavailable. Please retry.');
    // This is the CP trade-off: unavailable > inconsistent
  }
}
```

---

## PACELC — The Extension to CAP

CAP only describes behaviour **during a partition**. PACELC adds:

> If no Partition (else): trade-off between Latency (L) and Consistency (C)

```
PAC ELC
│   │└─ Latency vs Consistency (normal operation)
│   └── Else (no partition)
└── Partition, Availability, Consistency (during partition)
```

| Database | Partition Choice | Normal Operation Choice |
| --- | --- | --- |
| DynamoDB | AP | EL (low latency, eventual consistency) |
| PostgreSQL | CP | EC (consistent reads, higher latency) |
| Cassandra | AP | EL (tunable) |
| MongoDB | CP or AP | EC or EL (configurable) |

---

## Consistency Models (Spectrum)

Not all consistency is binary. There's a spectrum:

```
STRONG ←──────────────────────────────────────────────→ WEAK

Strong      Linearizable    Sequential    Causal    Eventual
Consistency Consistency     Consistency   Consistency Consistency
│           │               │             │           │
│           │               │             │           └── S3, DNS
│           │               │             └── DynamoDB (with options)
│           │               └── Most RDBMS reads
│           └── Single-node Redis
└── Serializable SQL transactions (PostgreSQL SERIALIZABLE)
```

### Eventual Consistency in Practice (Node.js)

```js
// User updates their profile picture
// Write goes to primary DB
await db.query('UPDATE users SET avatar_url = $1 WHERE id = $2', [newUrl, userId]);

// Replicas might lag 50-200ms
// If another service reads from replica IMMEDIATELY after:
const user = await replicaDb.query('SELECT avatar_url FROM users WHERE id = $1', [userId]);
// user.rows[0].avatar_url might still be the OLD url — this is eventual consistency

// The system will EVENTUALLY be consistent, but not immediately
// For most profile pic updates, this is totally acceptable
```

---

## AS an SA: When Does This Decision Matter?

### Use CP (Strong Consistency) when:

- Financial transactions (debit/credit)
- Inventory management (don't oversell)
- Authentication tokens / sessions
- Order processing
- Any "exactly once" operation

### Use AP (Eventual Consistency) when:

- Social media feeds
- Product recommendations
- Analytics counters (approximate is fine)
- User preferences
- Search indexes
- CDN-served content

### Mixed (most real systems)

Real systems use **both**:

```
Orders Service     → PostgreSQL (CP) — can't oversell
Product Catalog    → DynamoDB (AP)  — price staleness OK
User Sessions      → Redis (CP)     — consistency critical
Activity Feed      → Cassandra (AP) — eventual fine
Search             → Elasticsearch  — AP, eventual index
```

---

## Key Takeaway

> CAP is not a constraint that limits you — it's a **language for making explicit decisions**. When you say "we use Cassandra here", you're saying "for this use case, availability matters more than immediate consistency".

An SA who can't explain why they chose a database in CAP terms hasn't thought it through.

---

→ Next: [Scalability](/sa-learning-path/01-fundamentals/03-scalability)
