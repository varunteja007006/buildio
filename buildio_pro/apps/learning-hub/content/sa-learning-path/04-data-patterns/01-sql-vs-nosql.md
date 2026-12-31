# SQL vs NoSQL — When to Use What

> **Interview one-liner**: "SQL when relationships and consistency matter. NoSQL when scale, flexibility, or specific access patterns matter."

---

## The 30-Second Interview Answer

```
SQL (PostgreSQL, MySQL):
  ✅ Structured data with relationships (users → orders → products)
  ✅ ACID transactions (banking, inventory, anything where "half-done" = disaster)
  ✅ Complex queries (JOINs, aggregations, reporting)
  ❌ Hard to horizontally scale writes

NoSQL (MongoDB, DynamoDB, Redis, Cassandra):
  ✅ Massive write throughput (IoT, logs, clickstream)
  ✅ Flexible schema (evolving data, each record can differ)
  ✅ Specific access patterns (key-value lookup, time-series, document)
  ❌ No JOINs (you denormalize — data is duplicated)
  ❌ Weaker consistency (eventual, not immediate)
```

---

## The Decision Tree (MEMORISE THIS for interviews)

```
START HERE
    │
    ▼
Do you need ACID transactions across multiple tables?
    ├── YES → SQL (PostgreSQL)
    │
    ▼
Is your data highly relational? (users → orders → products → reviews)
    ├── YES → SQL (PostgreSQL)
    │
    ▼
Do you need flexible schema? (each document can be different)
    ├── YES → Document DB (MongoDB / DynamoDB)
    │
    ▼
Is it simple key → value lookups at massive speed?
    ├── YES → Key-Value (Redis / DynamoDB)
    │
    ▼
Is it time-series data? (metrics, logs, IoT sensor readings)
    ├── YES → Time-Series DB (TimescaleDB / InfluxDB / Cassandra)
    │
    ▼
Is it a social graph? (friends, followers, recommendations)
    ├── YES → Graph DB (Neo4j / Amazon Neptune)
    │
    ▼
Do you need full-text search?
    ├── YES → Search Engine (Elasticsearch / OpenSearch)
    │
    ▼
Default → SQL (PostgreSQL) — it handles 90% of use cases well
```

---

## Types of NoSQL — Remember the 4 Categories

### 1. Document Store (MongoDB, DynamoDB, Firestore)

```
Think: "JSON in a database"

{
  "_id": "order_123",
  "user": { "name": "Alice", "email": "alice@example.com" },
  "items": [
    { "product": "Laptop", "price": 999, "qty": 1 },
    { "product": "Mouse", "price": 29, "qty": 2 }
  ],
  "total": 1057,
  "status": "shipped"
}
```

**Best for**: Product catalogs (each product has different attributes), content management, user profiles, e-commerce orders.

**Node.js example**:

```javascript
// MongoDB — flexible schema, nested documents
const { MongoClient } = require('mongodb');
const client = new MongoClient('mongodb://localhost:27017');
const db = client.db('shop');

// Each product can have completely different fields!
await db.collection('products').insertMany([
  { name: 'Laptop', cpu: 'M2', ram: '16GB', screen: '14"' },
  { name: 'T-Shirt', size: 'L', color: 'blue', material: 'cotton' },
  // ^ No schema enforcement — this is the flexibility
]);

// Rich queries on nested data
const orders = await db.collection('orders')
  .find({ 'items.product': 'Laptop', status: 'shipped' })
  .sort({ createdAt: -1 })
  .limit(10)
  .toArray();
```

### 2. Key-Value Store (Redis, DynamoDB, Memcached)

```
Think: "A giant hash map"

key: "session:abc123"  →  value: { userId: 42, role: "admin" }
key: "cache:product:99" →  value: { name: "Laptop", price: 999 }
key: "rate:192.168.1.1" →  value: 47  (request count)
```

**Best for**: Sessions, caching, rate limiting, feature flags, leaderboards.

**Node.js example**:

```javascript
const Redis = require('ioredis');
const redis = new Redis();

// Session store — O(1) lookup, no DB query needed
await redis.setex('session:abc123', 3600, JSON.stringify({
  userId: 42, role: 'admin', loginAt: Date.now()
}));

const session = JSON.parse(await redis.get('session:abc123'));

// Rate limiting — dead simple
const key = `rate:${userIp}`;
const count = await redis.incr(key);
if (count === 1) await redis.expire(key, 60); // 60s window
if (count > 100) throw new Error('Rate limited');

// Leaderboard — sorted set, O(log N)
await redis.zadd('leaderboard', 9500, 'player1');
await redis.zadd('leaderboard', 8700, 'player2');
const top10 = await redis.zrevrange('leaderboard', 0, 9, 'WITHSCORES');
```

### 3. Wide-Column Store (Cassandra, ScyllaDB, HBase)

```
Think: "Rows with different columns, optimised for WRITES"

RowKey: "sensor_001:2024-01-15"
  → timestamp: "10:00:01" | temp: 22.5 | humidity: 45
  → timestamp: "10:00:02" | temp: 22.6 | humidity: 44
  → timestamp: "10:00:03" | temp: 22.7 | humidity: 46
```

**Best for**: IoT data, time-series, audit logs, messaging (Discord uses Cassandra), Netflix viewing history.

**Interview fact**: Cassandra can handle 1M+ writes/second across a cluster. It's AP in CAP theorem (availability + partition tolerance, eventual consistency).

### 4. Graph Database (Neo4j, Amazon Neptune)

```
Think: "Nodes and edges — relationships ARE the data"

(Alice)-[:FOLLOWS]->(Bob)
(Alice)-[:PURCHASED]->(Laptop)
(Bob)-[:REVIEWED]->(Laptop)
(Alice)-[:FRIENDS_WITH]->(Charlie)
```

**Best for**: Social networks, recommendation engines ("people who bought X also bought Y"), fraud detection (ring of suspicious accounts), knowledge graphs.

---

## SQL vs NoSQL — Side by Side Comparison

| Aspect | SQL (PostgreSQL) | NoSQL (MongoDB/DynamoDB) |
| --- | --- | --- |
| **Schema** | Fixed (ALTER TABLE to change) | Flexible (add fields anytime) |
| **Relationships** | JOINs — first class | Embed or duplicate data |
| **Transactions** | ACID across tables | Limited (single document usually) |
| **Scaling writes** | Vertical (bigger server) | Horizontal (add servers) |
| **Scaling reads** | Read replicas | Built-in sharding |
| **Query language** | SQL (powerful, standard) | Varies (MQL, PartiQL, etc.) |
| **Best for** | Relational, transactional | High-volume, flexible, specific patterns |

---

## Interview Scenarios — What to Say

### "Design a banking system"

> "**SQL (PostgreSQL)** — money transfers need ACID transactions. I need `BEGIN`, move money from account A to B, `COMMIT`. If anything fails, `ROLLBACK`. I can't afford eventual consistency — a user shouldn't see a wrong balance even for a second. Read replicas for balance checks, primary for writes."

### "Design a product catalog for Amazon"

> "**Document DB (DynamoDB or MongoDB)** — each product category has different attributes: electronics have CPU/RAM, clothing has size/color. A rigid SQL schema would need 100 nullable columns. A document DB lets each product define its own fields. I'd use DynamoDB for the scale Amazon needs — single-digit ms reads at any volume."

### "Design a chat app like WhatsApp"

> "**Cassandra** for message storage — massive write throughput, messages are append-only (time-series pattern). The access pattern is 'get messages for conversation X, sorted by time' — perfect for Cassandra's partition key design. **Redis** for online presence and typing indicators (key-value, ephemeral). **PostgreSQL** for user accounts and settings (relational, ACID)."

### "Design a social network feed"

> "**Multi-database approach**: PostgreSQL for users/friendships (relational). Redis for timeline cache (fast reads). Elasticsearch for post search. This is called **polyglot persistence** — the right DB for each job."

---

## Polyglot Persistence — The SA Answer

Real systems use MULTIPLE databases:

```
┌──────────────────────────────────────────────────────┐
│  E-Commerce Platform                                  │
│                                                       │
│  PostgreSQL     → Users, Orders, Payments (ACID)     │
│  Redis          → Sessions, Cache, Rate Limits       │
│  Elasticsearch  → Product Search                      │
│  MongoDB        → Product Catalog (flexible schema)   │
│  Cassandra      → Click Analytics, Event Logs        │
│  S3             → Product Images, PDFs               │
│                                                       │
│  Each DB chosen for its SPECIFIC access pattern       │
└──────────────────────────────────────────────────────┘
```

**Interview line**: "As a solution architect, I wouldn't pick one database for everything. I'd identify the access patterns first, then pick the best tool for each pattern. This is polyglot persistence."

---

## Node.js Code: PostgreSQL vs MongoDB Compare

```javascript
// ─── PostgreSQL (structured, relational) ───
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Create — rigid schema
await pool.query(
  'INSERT INTO products (name, price, category) VALUES ($1, $2, $3)',
  ['Laptop', 999, 'electronics']
);

// Read with JOIN — relationships!
const result = await pool.query(`
  SELECT o.id, o.total, u.name, u.email
  FROM orders o
  JOIN users u ON o.user_id = u.id
  WHERE o.status = 'pending'
  ORDER BY o.created_at DESC
  LIMIT 20
`);

// Transaction — all or nothing
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query('UPDATE accounts SET balance = balance - $1 WHERE id = $2', [100, fromId]);
  await client.query('UPDATE accounts SET balance = balance + $1 WHERE id = $2', [100, toId]);
  await client.query('COMMIT');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
}

// ─── MongoDB (flexible, document) ───
const { MongoClient } = require('mongodb');
const client = new MongoClient(process.env.MONGO_URL);
const db = client.db('shop');

// Create — no schema, any fields
await db.collection('products').insertOne({
  name: 'Laptop',
  price: 999,
  specs: { cpu: 'M2', ram: '16GB' },  // Nested — no separate table
  tags: ['electronics', 'portable'],    // Arrays built-in
});

// Read — no JOINs, data is embedded
const orders = await db.collection('orders').find({
  'user.email': 'alice@example.com',  // Query nested field
  status: 'pending',
}).sort({ createdAt: -1 }).limit(20).toArray();
// Notice: user data is EMBEDDED in order, not in a separate collection
// This means: fast reads, BUT user data is duplicated in every order
```

---

## Key Takeaways (Interview Cheat)

1. **Default to PostgreSQL** — it handles 90% of cases and you know it
2. **Use Redis alongside any DB** — caching and sessions are always needed
3. **NoSQL when**: massive writes, flexible schema, or a specific access pattern (time-series, graph, key-value)
4. **Never say "NoSQL is better than SQL"** — they solve DIFFERENT problems
5. **Polyglot persistence** = use multiple DBs, each for its strength
6. **The SA answer is always about access patterns** — "what queries will we run?" drives the choice
