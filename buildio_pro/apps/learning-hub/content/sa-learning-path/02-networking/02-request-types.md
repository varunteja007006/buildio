# 2.2 — Request Types: REST, GraphQL, gRPC, WebSocket, SSE

> As an SA, you don't pick "the best" protocol — you pick the RIGHT one for each use case. Often you'll use all of these in the same system.

---

## Overview Table

| Protocol | Transport | Format | Best For | Avoid For |
| --- | --- | --- | --- | --- |
| REST | HTTP/1.1+ | JSON/XML | Public APIs, CRUD, external consumers | Real-time, chatty clients |
| GraphQL | HTTP/1.1+ | JSON | Complex frontends, flexible queries, BFF | Simple CRUDs, non-JS clients |
| gRPC | HTTP/2 | Protobuf (binary) | Internal microservice-to-microservice | Browser-direct (needs proxy) |
| WebSocket | WS (TCP) | Any | Real-time bidirectional, chat, games | Request-response patterns |
| SSE | HTTP/1.1 | Text/event-stream | Server-push only, live feeds | Bidirectional, binary |
| Webhooks | HTTP/1.1 | JSON | Event notifications to external systems | In-process communication |

---

## 1. REST (Representational State Transfer)

### Principles

- **Resource-oriented** — URLs represent nouns, not verbs
- **Stateless** — no server-side session
- **Uniform interface** — predictable HTTP verbs + status codes
- **HATEOAS** (rarely implemented) — responses include links to related actions

### REST Resource Design

```
GOOD (resource-oriented):          BAD (verb-based/RPC-style):
GET    /users/:id                  GET  /getUser?id=123
POST   /users                      POST /createUser
PUT    /users/:id                  POST /updateUser
DELETE /users/:id                  POST /deleteUser

GET    /orders/:id/items           GET  /getOrderItems?orderId=123
POST   /orders/:id/cancel          POST /cancelOrder  ← ACCEPTABLE: action on resource
```

### Node.js REST Example

```js
const express = require('express');
const router = express.Router();

// Collection
router.get('/users', async (req, res) => {
  const { page = 1, limit = 20, sort = 'created_at', order = 'desc' } = req.query;

  const offset = (page - 1) * limit;
  const { rows, rowCount } = await db.query(
    `SELECT id, name, email, created_at
     FROM users
     ORDER BY ${sort} ${order}
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  res.json({
    data: rows,
    meta: { page: Number(page), limit: Number(limit), total: rowCount }
  });
});

// Single resource
router.get('/users/:id', async (req, res) => {
  const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
});

// Create
router.post('/users', validateBody(userSchema), async (req, res) => {
  const { name, email } = req.body;
  const { rows } = await db.query(
    'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *',
    [name, email]
  );
  res.status(201).json(rows[0]);
});

// Update (full replace)
router.put('/users/:id', validateBody(userSchema), async (req, res) => {
  const { rows } = await db.query(
    'UPDATE users SET name = $1, email = $2, updated_at = NOW() WHERE id = $3 RETURNING *',
    [req.body.name, req.body.email, req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'User not found' });
  res.json(rows[0]);
});

// Partial update
router.patch('/users/:id', async (req, res) => {
  const allowed = ['name', 'email', 'bio'];
  const updates = Object.keys(req.body)
    .filter(k => allowed.includes(k))
    .reduce((acc, k) => ({ ...acc, [k]: req.body[k] }), {});

  if (!Object.keys(updates).length) {
    return res.status(400).json({ error: 'No valid fields to update' });
  }

  const setClause = Object.keys(updates)
    .map((k, i) => `${k} = $${i + 1}`)
    .join(', ');

  const { rows } = await db.query(
    `UPDATE users SET ${setClause}, updated_at = NOW() WHERE id = $${Object.keys(updates).length + 1} RETURNING *`,
    [...Object.values(updates), req.params.id]
  );

  res.json(rows[0]);
});

// Delete
router.delete('/users/:id', async (req, res) => {
  const { rowCount } = await db.query('DELETE FROM users WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ error: 'User not found' });
  res.status(204).end();
});
```

### REST Versioning Strategies

```js
// 1. URL versioning (most common, explicit)
app.use('/api/v1', v1Router);
app.use('/api/v2', v2Router);

// 2. Header versioning (cleaner URLs, harder to test in browser)
app.use((req, res, next) => {
  const version = req.headers['api-version'] || '1';
  req.apiVersion = parseInt(version);
  next();
});

// 3. Accept header versioning (most RESTful)
// Accept: application/vnd.myapi.v2+json
```

---

## 2. GraphQL

### When GraphQL Wins

- Frontend needs data from multiple resources in one request (avoids N+1 HTTP round trips)
- Different clients (mobile vs web) need different shapes of the same data
- Rapid frontend iteration without backend changes
- BFF (Backend-for-Frontend) pattern

### The Over-fetching / Under-fetching Problem GraphQL Solves

```
REST — always returns full user object:
GET /users/123
{
  id, name, email, bio, avatar, joinedAt, lastLogin,
  preferences, socialLinks, orderCount, ...  // Client only needed name + email!
}

GraphQL — client specifies exactly what it wants:
query {
  user(id: "123") {
    name
    email
  }
}
// Response only has name + email — no wasted bandwidth
```

### Node.js GraphQL Example (Apollo Server)

```js
const { ApolloServer, gql } = require('@apollo/server');
const { startStandaloneServer } = require('@apollo/server/standalone');

const typeDefs = gql`
  type User {
    id: ID!
    name: String!
    email: String!
    orders: [Order!]
  }

  type Order {
    id: ID!
    total: Float!
    status: String!
    createdAt: String!
  }

  type Query {
    user(id: ID!): User
    users(limit: Int, offset: Int): [User!]!
  }

  type Mutation {
    createUser(name: String!, email: String!): User!
    updateUser(id: ID!, name: String, email: String): User
  }
`;

const resolvers = {
  Query: {
    user: async (_, { id }) => {
      const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [id]);
      return rows[0];
    },
    users: async (_, { limit = 20, offset = 0 }) => {
      const { rows } = await db.query('SELECT * FROM users LIMIT $1 OFFSET $2', [limit, offset]);
      return rows;
    }
  },

  User: {
    // DataLoader prevents N+1 queries
    orders: async (user, _, { ordersLoader }) => {
      return ordersLoader.load(user.id);
    }
  },

  Mutation: {
    createUser: async (_, { name, email }) => {
      const { rows } = await db.query(
        'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING *',
        [name, email]
      );
      return rows[0];
    }
  }
};

const server = new ApolloServer({ typeDefs, resolvers });
```

### GraphQL Tradeoffs (SA Perspective)

```
PROS                              CONS
────                              ────
Flexible queries                  Caching is harder (POST requests)
Reduce over-fetching              Complex permissions (field-level)
Self-documenting (schema)         N+1 problem needs DataLoader
Single endpoint                   Not intuitive for file uploads
Great for mobile bandwidth        Overkill for simple CRUD APIs
```

---

## 3. gRPC (Google Remote Procedure Call)

### Why gRPC Exists

- REST over JSON is verbose and slow for internal service communication
- gRPC uses **Protocol Buffers (Protobuf)** — binary format, ~10x smaller than JSON
- Built on **HTTP/2** — multiplexing, streaming, compression

### When to Use gRPC

- Internal microservice-to-microservice communication
- Streaming large data between services
- Generated client SDKs from a schema (polyglot systems — Go, Java, Node.js)
- High RPS internal APIs where JSON overhead matters

### Node.js gRPC Example

```protobuf
// user.proto
syntax = "proto3";

package user;

service UserService {
  rpc GetUser (GetUserRequest) returns (User);
  rpc ListUsers (ListUsersRequest) returns (stream User);  // Server streaming
  rpc CreateUser (CreateUserRequest) returns (User);
}

message GetUserRequest { string id = 1; }
message ListUsersRequest { int32 limit = 1; }
message User {
  string id = 1;
  string name = 2;
  string email = 3;
}
message CreateUserRequest {
  string name = 1;
  string email = 2;
}
```

```js
// gRPC Server in Node.js
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const packageDef = protoLoader.loadSync('user.proto');
const proto = grpc.loadPackageDefinition(packageDef).user;

const server = new grpc.Server();

server.addService(proto.UserService.service, {
  getUser: async (call, callback) => {
    const { rows } = await db.query('SELECT * FROM users WHERE id = $1', [call.request.id]);
    if (!rows.length) {
      return callback({ code: grpc.status.NOT_FOUND, message: 'User not found' });
    }
    callback(null, rows[0]);
  },

  listUsers: async (call) => {
    // Server-side streaming — push each user as it arrives
    const result = await db.query('SELECT * FROM users LIMIT $1', [call.request.limit]);
    result.rows.forEach(user => call.write(user));
    call.end();
  }
});

server.bindAsync('0.0.0.0:50051', grpc.ServerCredentials.createInsecure(), () => {
  server.start();
});
```

### gRPC Streaming Types

```
1. Unary:           Client →(1 request)→ Server →(1 response)→ Client
2. Server Streaming: Client →(1 request)→ Server →(stream)→ Client
3. Client Streaming: Client →(stream)→ Server →(1 response)→ Client
4. Bidirectional:   Client ←(stream)→ Server (full duplex)
```

---

## 4. WebSockets

### When WebSockets Win

- Real-time bidirectional communication
- Chat applications
- Live collaboration (Google Docs style)
- Gaming
- Live dashboards with sub-second updates
- Financial tickers

```js
const { WebSocketServer } = require('ws');
const wss = new WebSocketServer({ port: 8080 });

// In-memory room management
const rooms = new Map(); // roomId → Set<WebSocket>

wss.on('connection', (ws, req) => {
  const userId = authenticateFromRequest(req); // Validate JWT from query param || header

  ws.userId = userId;
  ws.isAlive = true;

  ws.on('message', (rawData) => {
    const message = JSON.parse(rawData);

    switch (message.type) {
      case 'join_room':
        if (!rooms.has(message.roomId)) rooms.set(message.roomId, new Set());
        rooms.get(message.roomId).add(ws);
        ws.roomId = message.roomId;
        break;

      case 'chat_message':
        // Broadcast to all in room except sender
        const room = rooms.get(ws.roomId);
        if (room) {
          const payload = JSON.stringify({
            type: 'chat_message',
            from: ws.userId,
            text: message.text,
            timestamp: Date.now()
          });
          room.forEach(client => {
            if (client !== ws && client.readyState === WebSocket.OPEN) {
              client.send(payload);
            }
          });
        }
        break;
    }
  });

  ws.on('close', () => {
    const room = rooms.get(ws.roomId);
    if (room) room.delete(ws);
  });

  // Heartbeat — detect dead connections
  ws.on('pong', () => { ws.isAlive = true; });
});

// Cleanup dead connections every 30s
setInterval(() => {
  wss.clients.forEach(ws => {
    if (!ws.isAlive) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 30000);
```

### WebSocket at Scale (SA Problem)

Single server WebSockets don't scale — if user A is on Server 1 and user B is on Server 2, messages don't cross.

**Solution:** Use Redis Pub/Sub as a message broker:

```js
// On Server 1: User A sends message
await publisher.publish(`room:${roomId}`, JSON.stringify({ from: userA, text: msg }));

// Redis broadcasts to Server 2
// On Server 2: subscriber receives it and delivers to User B's WebSocket
```

---

## 5. Server-Sent Events (SSE)

### Why SSE Often Beats WebSocket for Server-Push

- Built on standard HTTP — works through proxies, firewalls
- Automatic reconnection built into browser API
- Simpler than WebSocket when you only need server-to-client
- Native support in browsers without libraries

```js
// SSE endpoint in Express
app.get('/events/notifications', authenticate, (req, res) => {
  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders(); // Send headers immediately

  // Send initial connection acknowledgment
  res.write('data: {"type":"connected"}\n\n');

  // Subscribe to user's events via EventEmitter or Redis
  const handler = (notification) => {
    res.write(`id: ${notification.id}\n`);
    res.write(`event: notification\n`);
    res.write(`data: ${JSON.stringify(notification)}\n\n`);
  };

  eventBus.on(`user:${req.user.id}:notification`, handler);

  // Cleanup on disconnect
  req.on('close', () => {
    eventBus.off(`user:${req.user.id}:notification`, handler);
  });
});

// Client (browser):
const evtSource = new EventSource('/events/notifications', { withCredentials: true });
evtSource.addEventListener('notification', (e) => {
  console.log(JSON.parse(e.data));
});
```

---

## 6. Webhooks — Outgoing Events

Your system notifies EXTERNAL systems when events occur.

```js
// Register a webhook (stored in DB)
app.post('/webhooks', authenticate, async (req, res) => {
  const webhook = await db.query(
    'INSERT INTO webhooks (user_id, url, secret, events) VALUES ($1, $2, $3, $4) RETURNING *',
    [req.user.id, req.body.url, generateSecret(), req.body.events]
  );
  res.status(201).json(webhook.rows[0]);
});

// Deliver webhook with HMAC signature (critical security)
async function deliverWebhook(webhook, event) {
  const payload = JSON.stringify(event);
  const signature = crypto
    .createHmac('sha256', webhook.secret)
    .update(payload)
    .digest('hex');

  try {
    await fetch(webhook.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Signature': `sha256=${signature}`,  // Consumer verifies this
        'X-Webhook-ID': crypto.randomUUID(),
        'X-Webhook-Timestamp': Date.now().toString()
      },
      body: payload,
      signal: AbortSignal.timeout(10000) // 10s timeout
    });
  } catch (err) {
    // Queue for retry with exponential backoff
    await scheduleRetry(webhook, event, attempt + 1);
  }
}
```

---

## SA Decision Matrix

```
                        ┌──────────────────────────────────────────┐
                        │       Who is the consumer?               │
                        ├──────────────────────────────────────────┤
                        │ Public API / 3rd party                   │
                        │  └─ REST (universal compatibility)       │
                        │                                          │
                        │ Internal microservices                   │
                        │  └─ gRPC (performance, type safety)      │
                        │                                          │
                        │ Browser frontend with complex queries    │
                        │  └─ GraphQL (flexibility)                │
                        │                                          │
                        │ Real-time, bidirectional (chat, game)    │
                        │  └─ WebSocket                            │
                        │                                          │
                        │ Server-to-client push (notifications)    │
                        │  └─ SSE (simpler, HTTP-native)           │
                        │                                          │
                        │ Notify external systems of events        │
                        │  └─ Webhooks                             │
                        └──────────────────────────────────────────┘
```

---

→ Next: [API Design Principles](/sa-learning-path/02-networking/03-api-design)
