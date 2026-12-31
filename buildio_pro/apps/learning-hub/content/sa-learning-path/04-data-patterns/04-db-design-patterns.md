# Database Design Patterns

> **Interview one-liner**: "Index for reads, partition for scale, shard for distribution, denormalize for speed."

---

## Indexing — The #1 Performance Tool

### How an Index Works (the Analogy)

```
WITHOUT index:  Book with no table of contents → read every page to find a topic
WITH index:     Jump to page 247 directly

WITHOUT index:  SELECT * FROM orders WHERE user_id = 42
                → DB scans ALL 10 million rows (Sequential Scan) → 3 seconds

WITH index:     CREATE INDEX idx_orders_user ON orders(user_id);
                → DB jumps to user 42's orders via B-tree → 2ms
```

### Index Types You Should Know

```sql
-- B-Tree (default) — equality and range queries
CREATE INDEX idx_products_price ON products(price);
-- Good for: WHERE price > 50 AND price < 100

-- Composite index — multiple columns
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
-- Good for: WHERE user_id = 42 AND status = 'pending'
-- Column ORDER matters! Left-to-right. user_id alone also uses this index.
-- BUT: WHERE status = 'pending' alone does NOT use this index.

-- Partial index — only index a subset
CREATE INDEX idx_active_orders ON orders(user_id) WHERE status = 'active';
-- Smaller index, faster queries for active orders only

-- Unique index — enforce uniqueness
CREATE UNIQUE INDEX idx_users_email ON users(email);
-- Also perfect for lookups

-- GIN index — full-text search, JSONB, arrays
CREATE INDEX idx_products_tags ON products USING GIN(tags);
-- Good for: WHERE tags @> '{electronics, portable}'
```

### The N+1 Query Problem (MUST KNOW)

```javascript
// BAD: N+1 — 1 query for orders + N queries for users
const orders = await pool.query('SELECT * FROM orders LIMIT 100');
for (const order of orders.rows) {
  // This runs 100 SEPARATE queries!
  const user = await pool.query('SELECT name FROM users WHERE id = $1', [order.user_id]);
}
// Total: 101 queries 😱

// GOOD: JOIN — 1 query for everything
const orders = await pool.query(`
  SELECT o.*, u.name as user_name
  FROM orders o
  JOIN users u ON o.user_id = u.id
  LIMIT 100
`);
// Total: 1 query ✅

// GOOD (Alternative): Batch load with IN
const orders = await pool.query('SELECT * FROM orders LIMIT 100');
const userIds = [...new Set(orders.rows.map(o => o.user_id))];
const users = await pool.query(
  'SELECT * FROM users WHERE id = ANY($1)', [userIds]
);
// Total: 2 queries ✅
```

**Interview line**: "The N+1 problem is the single most common performance bug in applications. Always JOIN or batch-load."

### EXPLAIN ANALYZE — How to Debug Slow Queries

```sql
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 42 AND status = 'pending';

-- Output:
-- Index Scan using idx_orders_user_status on orders
--   Index Cond: (user_id = 42 AND status = 'pending')
--   Rows Returned: 5
--   Execution Time: 0.05ms           ← Fast! Index used.

-- If you see "Seq Scan" → NO index used → slow
-- If you see "Index Scan" → Good
-- If Rows Returned is way more than expected → bad selectivity, wrong index
```

---

## Sharding — Splitting Data Across Databases

```
BEFORE (one DB):
  users table: 500 million rows → too big, writes are slow

AFTER (sharded by user_id):
  Shard 0 (user_id % 4 == 0): 125M rows
  Shard 1 (user_id % 4 == 1): 125M rows
  Shard 2 (user_id % 4 == 2): 125M rows
  Shard 3 (user_id % 4 == 3): 125M rows
  Each shard handles 1/4 the load → 4x throughput
```

### Sharding Strategies

| Strategy | How | Example |
| --- | --- | --- |
| **Hash-based** | `shard = hash(key) % N` | User 42 → shard 2 |
| **Range-based** | ID 1-100M → shard A, 100M-200M → shard B | Time ranges, alphabetical |
| **Geography** | US users → US shard, EU → EU shard | GDPR compliance, latency |
| **Tenant-based** | Each customer gets own shard | Multi-tenant SaaS |

```javascript
// Hash-based sharding in Node.js
const shards = [
  new Pool({ host: 'db-shard-0.internal' }),
  new Pool({ host: 'db-shard-1.internal' }),
  new Pool({ host: 'db-shard-2.internal' }),
  new Pool({ host: 'db-shard-3.internal' }),
];

function getShardForUser(userId) {
  return shards[userId % shards.length];
}

async function getUser(userId) {
  const shard = getShardForUser(userId);
  const { rows } = await shard.query('SELECT * FROM users WHERE id = $1', [userId]);
  return rows[0];
}

// Problem: cross-shard queries!
// "Show me all orders across ALL users" → must query ALL shards and merge
async function getAllOrders(limit) {
  const results = await Promise.all(
    shards.map(shard => shard.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT $1', [limit]))
  );
  return results
    .flatMap(r => r.rows)
    .sort((a, b) => b.created_at - a.created_at)
    .slice(0, limit);
}
```

**Interview line**: "Sharding gives horizontal write scaling but makes cross-shard queries expensive. I'd delay sharding until a single DB truly can't handle the load — read replicas and vertical scaling come first."

---

## Partitioning — Splitting Tables Within One DB

```
Sharding = data across multiple servers
Partitioning = data across multiple tables within ONE server
```

```sql
-- Range partition by date — SUPER common for logs, events, orders
CREATE TABLE events (
  id BIGSERIAL,
  event_type TEXT,
  payload JSONB,
  created_at TIMESTAMP NOT NULL
) PARTITION BY RANGE (created_at);

-- Each month gets its own partition
CREATE TABLE events_2024_01 PARTITION OF events
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
CREATE TABLE events_2024_02 PARTITION OF events
  FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

-- Queries automatically hit ONLY the relevant partition
SELECT * FROM events WHERE created_at >= '2024-01-15' AND created_at < '2024-01-20';
-- PostgreSQL only scans events_2024_01, skips all other months = FAST
```

**When to use**: Tables with 100M+ rows AND a natural partition key (date, tenant, region).

---

## Read Replicas — Scale Reads Without Sharding

```
                  ┌──► Read Replica 1 (handles SELECT queries)
Writes ──► Primary│
                  └──► Read Replica 2 (handles SELECT queries)

1 Primary handles writes. N replicas handle reads.
Replication lag: 10-100ms (data on replica is slightly behind)
```

```javascript
// Read/Write split in Node.js
const writePool = new Pool({ host: 'db-primary.internal' });
const readPool  = new Pool({ host: 'db-replica.internal' });

// All writes go to primary
async function createOrder(data) {
  return writePool.query('INSERT INTO orders (...) VALUES (...) RETURNING *', [...]);
}

// Reads go to replica (slightly stale, but 90% of queries)
async function getProducts(category) {
  return readPool.query('SELECT * FROM products WHERE category = $1', [category]);
}

// CRITICAL reads go to primary (need fresh data)
async function getOrderJustCreated(orderId) {
  // User just placed this order — replica might not have it yet!
  return writePool.query('SELECT * FROM orders WHERE id = $1', [orderId]);
}
```

**Interview line**: "Read replicas handle 80-90% of traffic (reads). The primary only needs to handle writes. This scales reads to handle millions of queries without sharding."

---

## Connection Pooling — Why It Matters

```
WITHOUT pooling:
  Each request → open TCP connection → TLS → authenticate → query → close
  1000 requests = 1000 connections = DB overwhelmed

WITH pooling:
  Start: open 20 connections
  Each request → grab idle connection → query → return to pool
  1000 requests = 20 connections reused = DB happy
```

```javascript
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  max: 20,                    // Max 20 connections (tune this!)
  idleTimeoutMillis: 30000,   // Close idle connections after 30s
  connectionTimeoutMillis: 5000, // Fail fast if can't connect in 5s
});

// Monitor pool to catch issues
pool.on('error', (err) => {
  console.error('DB pool error:', err.message);
});

// Check pool health
app.get('/health/db', async (req, res) => {
  const { totalCount, idleCount, waitingCount } = pool;
  res.json({
    total: totalCount,    // Active connections
    idle: idleCount,      // Available connections
    waiting: waitingCount, // Requests waiting for a connection
  });
  // If waiting > 0 consistently → need to increase max or optimize queries
});
```

**How to size the pool** (the formula):

```
max_connections = (CPU cores * 2) + number_of_disks

Example: 4 cores, 1 SSD
  max = (4 * 2) + 1 = 9 per app instance
  3 app instances × 9 = 27 total DB connections
  PostgreSQL default max_connections = 100 → plenty of room
```

---

## Denormalization — Trade Storage for Speed

```
NORMALIZED (textbook correct):
  users: {id, name, email}
  orders: {id, user_id, total}
  → JOIN needed for every order display

DENORMALIZED (faster reads):
  orders: {id, user_id, user_name, user_email, total}
  → No JOIN needed! Data is duplicated but reads are instant.
```

**When to denormalize**:

- Read-heavy systems (news feed, product listing)
- NoSQL databases (no JOINs available, embed everything)
- Materialized views for reporting

```sql
-- PostgreSQL Materialized View — denormalized read model
CREATE MATERIALIZED VIEW order_summary AS
  SELECT o.id, o.total, o.status, o.created_at,
         u.name as user_name, u.email as user_email,
         COUNT(oi.id) as item_count
  FROM orders o
  JOIN users u ON o.user_id = u.id
  JOIN order_items oi ON oi.order_id = o.id
  GROUP BY o.id, u.name, u.email;

-- Refresh periodically (not live, but fast reads)
REFRESH MATERIALIZED VIEW CONCURRENTLY order_summary;

-- Query is now instant — no JOINs
SELECT * FROM order_summary WHERE status = 'pending' ORDER BY created_at DESC;
```

---

## Transactions & Locking Patterns

### Optimistic Locking (no lock, detect conflict)

```javascript
// Uses a "version" column — check-and-set
async function updateProductStock(productId, quantity) {
  const { rows } = await pool.query(
    'SELECT stock, version FROM products WHERE id = $1', [productId]
  );
  const product = rows[0];

  if (product.stock < quantity) throw new Error('Not enough stock');

  // Try to update — only succeeds if version hasn't changed
  const result = await pool.query(
    `UPDATE products
     SET stock = stock - $1, version = version + 1
     WHERE id = $2 AND version = $3`,  // ← Optimistic lock check!
    [quantity, productId, product.version]
  );

  if (result.rowCount === 0) {
    // Someone else updated the row between our SELECT and UPDATE
    throw new Error('Concurrent modification — please retry');
  }
}
```

**Use when**: Low contention (conflict rare). E-commerce product updates.

### Pessimistic Locking (hold a real lock)

```javascript
// SELECT FOR UPDATE — lock the row until COMMIT
async function purchaseProduct(productId, quantity) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock the row — no one else can modify it until COMMIT
    const { rows } = await client.query(
      'SELECT * FROM products WHERE id = $1 FOR UPDATE',
      [productId]
    );

    if (rows[0].stock < quantity) {
      await client.query('ROLLBACK');
      throw new Error('Out of stock');
    }

    await client.query(
      'UPDATE products SET stock = stock - $1 WHERE id = $2',
      [quantity, productId]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

**Use when**: High contention (many users buying same product). Financial transactions.

---

## Interview Scenarios

### "Your product search is slow"

> "I'd check `EXPLAIN ANALYZE` on the query. Likely missing a **composite index** on the search columns. I'd add a **B-tree index** for exact matches and a **GIN index** for full-text search. If the table is huge (100M+), I'd **partition** by category or date. For frequently searched products, I'd add a **Redis cache** with 5-min TTL. For complex search (facets, fuzzy matching), I'd use **Elasticsearch** alongside PostgreSQL."

### "How would you handle 1 billion orders?"

> "**Partition** by month — queries are almost always time-bounded. **Read replicas** for reporting (heavy reads don't affect the primary). **Archive** old partitions to cold storage (S3). If write throughput is still the bottleneck, **shard** by customer_id. **Connection pooling** with PgBouncer. Index on (customer_id, created_at) for the most common query."

### "Optimistic vs pessimistic locking?"

> "**Optimistic** when conflicts are rare — uses a version column, no lock held, fast. If conflict detected on update, retry. **Pessimistic** when conflicts are common — `SELECT FOR UPDATE` locks the row, guarantees success, but blocks other transactions. For a ticket booking system where 100 users buy the last ticket, I'd use **pessimistic**. For a user updating their profile, **optimistic**."

---

## Quick Reference

| Pattern | What It Does | When |
| --- | --- | --- |
| **Index** | Speed up reads | Every table, every query path |
| **Read Replica** | Scale reads horizontally | When primary is read-bottlenecked |
| **Partitioning** | Split large tables | 100M+ rows with natural key (date) |
| **Sharding** | Split across servers | When single DB can't handle writes |
| **Connection Pool** | Reuse DB connections | Always (non-negotiable) |
| **Denormalization** | Trade storage for speed | Read-heavy, avoid JOINs |
| **Optimistic Lock** | Detect conflict on write | Low contention |
| **Pessimistic Lock** | Lock row during transaction | High contention, financial |
