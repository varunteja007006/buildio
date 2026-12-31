# How Does a Request Actually Work?

> The complete journey from typing a URL to seeing a response — every step a Solution Architect must understand.

---

## The Big Picture

```
You type: https://api.example.com/products

Browser → DNS → TCP Handshake → TLS Handshake → HTTP Request
         → Server → Application → DB → Response → Back to Browser
```

Every single one of those arrows is a place where:

- Things can **fail**
- You can add **resilience**
- You can add **performance optimisations**
- You make **architecture decisions**

---

## Step 1 — DNS Resolution (Finding the Address)

Before any data is sent, the browser needs the IP address. DNS is the phone book of the internet.

```
Browser Cache → OS Cache → Router Cache → ISP DNS → Root DNS → TLD DNS → Authoritative DNS
```

### What Actually Happens

```
1. Browser checks its own DNS cache (TTL based)
2. If miss → asks OS resolver (checks /etc/hosts first on Linux/Mac)
3. OS asks configured DNS server (usually your router or ISP)
4. If that doesn't know → it asks a Root DNS server
   (there are 13 root server clusters worldwide)
5. Root says "for .com, ask this TLD DNS server"
6. TLD (.com) server says "for example.com, ask THIS authoritative server"
7. Authoritative DNS returns the actual IP: 203.0.113.42
```

### Key DNS Record Types

| Record | Purpose | Example |
| --- | --- | --- |
| `A` | Domain → IPv4 | `api.example.com → 203.0.113.42` |
| `AAAA` | Domain → IPv6 |  |
| `CNAME` | Domain → Another Domain | `www → example.com` (alias) |
| `MX` | Mail server | For email routing |
| `TXT` | Arbitrary text | Used for domain verification, SPF |
| `NS` | Name servers | Who is authoritative for this domain |
| `SOA` | Start of Authority | Zone metadata |

### TTL (Time To Live) — The SA Tradeoff

```
High TTL (86400s = 1 day):
  ✅ Less DNS traffic, faster for users (cached everywhere)
  ❌ If you change IP, old IP is cached for a whole day

Low TTL (60s):
  ✅ Failover is fast — clients re-resolve quickly
  ❌ More DNS queries, more cost, slightly slower first request
```

> **SA Rule**: Before a planned migration or failover, lower TTL to 60s a day in advance. After, set it back to high.

### Multiple IPs (DNS Load Balancing)

```
api.example.com → [203.0.113.1, 203.0.113.2, 203.0.113.3]
```

DNS can return multiple A records. Different clients get different IPs (round-robin). This is the cheapest form of load balancing — but has no health checking. Dead servers still get traffic.

---

## Step 2 — TCP Connection (Reliable Transport)

Now the browser has the IP. It needs to establish a connection using **TCP** (Transmission Control Protocol).

### The TCP 3-Way Handshake

```
Client                          Server
  |                               |
  |-------- SYN ----------------> |   "I want to connect, my seq=1000"
  |                               |
  |<------- SYN-ACK ------------- |   "OK, my seq=2000, ack=1001"
  |                               |
  |-------- ACK ----------------> |   "Got it, ack=2001"
  |                               |
  |===== Connection Established ==|
```

**SYN** = Synchronize, **ACK** = Acknowledge

Why 3-way? To establish BOTH directions:

- Client proves it can send
- Server proves it can receive AND send
- Client proves it can receive

### Why TCP and Not UDP?

TCP guarantees:

- **Ordered delivery** — packet 3 doesn't arrive before packet 2
- **Reliability** — lost packets are retransmitted
- **Flow control** — sender doesn't overwhelm receiver
- **Congestion control** — backs off when network is congested

UDP is faster but unordered and unreliable — good for video streaming, DNS queries, games.

### TCP in Node.js

```javascript
const net = require('net');

// Raw TCP server (what HTTP is built on top of)
const server = net.createServer((socket) => {
  console.log('Client connected:', socket.remoteAddress);

  socket.on('data', (data) => {
    console.log('Received:', data.toString());
    socket.write('Hello from server\n');
  });

  socket.on('end', () => {
    console.log('Client disconnected');
  });
});

server.listen(3000, () => {
  console.log('TCP server on port 3000');
});
```

HTTP is just text formatted in a specific way, sent over a TCP socket.

### Connection Cost

Opening a new TCP connection costs:

- **1 round trip** (SYN/SYN-ACK/ACK)
- Plus TLS: another **1-2 round trips**
- Total: **~100-300ms** on a real network

This is why **connection pooling** exists — reuse existing connections instead of creating new ones.

```javascript
// pg connection pool — reuses TCP connections
const { Pool } = require('pg');
const pool = new Pool({
  max: 20,              // max 20 TCP connections kept open
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Each query reuses an existing connection from the pool
// No TCP handshake cost on repeat queries
const result = await pool.query('SELECT * FROM products');
```

---

## Step 3 — TLS Handshake (Encryption Setup)

For HTTPS, after TCP connects, TLS negotiation happens BEFORE any HTTP data is sent.

### TLS 1.3 Handshake (Modern — 1 Round Trip)

```
Client                              Server
  |                                   |
  |--- ClientHello -----------------> |
  |    (TLS version, cipher suites,   |
  |     random, key_share)            |
  |                                   |
  |<-- ServerHello + Certificate ---- |
  |    + EncryptedExtensions          |
  |    + Finished                     |
  |                                   |
  |--- Finished -------------------> |
  |                                   |
  |===== Encrypted HTTP starts =====|
```

TLS 1.3 requires only **1 round trip** (vs 1.3+ for TLS 1.2). For repeat connections, **0-RTT** is possible (session resumption).

### What TLS Provides

| Property | Meaning |
| --- | --- |
| **Confidentiality** | Data is encrypted — only sender/receiver can read it |
| **Integrity** | MAC (Message Authentication Code) detects tampering |
| **Authentication** | Server certificate proves you're talking to the right server |

### Certificate Chain of Trust

```
Your Browser trusts (built-in): DigiCert Root CA
  └── DigiCert Intermediate CA (signed by Root)
       └── example.com certificate (signed by Intermediate)
```

Your browser verifies the entire chain. If any link is broken or expired, you get a certificate warning.

---

## Step 4 — The HTTP Request

Now TCP is open and TLS is established. The browser sends an HTTP request:

```http
GET /products?category=electronics&limit=20 HTTP/1.1
Host: api.example.com
Accept: application/json
Accept-Encoding: gzip, br
Authorization: Bearer eyJhbGc...
Connection: keep-alive
User-Agent: Mozilla/5.0 ...
If-None-Match: "abc123"
```

### Anatomy of the Request

```
Method  Path                            Version
  |      |                                |
GET /products?category=electronics HTTP/1.1
             |
          Query String (key=value pairs)

Then headers:
Host: api.example.com       ← Required in HTTP/1.1
Authorization: Bearer ...   ← Auth token
If-None-Match: "abc123"     ← Conditional request (caching)
```

### HTTP/1.1 vs HTTP/2 vs HTTP/3

```
HTTP/1.1:
  - One request at a time per TCP connection
  - Head-of-line blocking: request 2 waits for request 1
  - Workaround: open 6 TCP connections per domain (browsers do this)
  - Text-based protocol

HTTP/2:
  - Multiple requests MULTIPLEXED over ONE TCP connection
  - Binary protocol (more efficient)
  - Header compression (HPACK)
  - Server Push (server can proactively send assets)
  - ✅ MUCH better for many small requests (APIs, assets)
  - ❌ TCP head-of-line blocking still exists at packet level

HTTP/3 (QUIC):
  - Runs over UDP instead of TCP
  - Built-in TLS 1.3
  - True multiplexing — one stream's packet loss doesn't affect others
  - Faster connection setup (0-RTT for repeat visits)
  - ✅ Best for high-latency/lossy networks (mobile)
```

---

## Step 5 — Server Processing

The request hits your Node.js application. Here's what happens:

```javascript
// Express.js processes the request through a middleware chain
app.use(requestLogger)      // 1. Log the request
app.use(rateLimiter)        // 2. Check rate limit
app.use(authenticate)       // 3. Verify JWT
app.use(router)             // 4. Route to handler
  → handler queries DB      // 5. Fetch data
  → handler queries cache   // 5a. Or from Redis cache
  → handler formats response// 6. Format JSON
app.use(errorHandler)       // 7. Handle any errors
```

### Node.js Event Loop — Why It Matters Here

```
Incoming Request
      |
      ▼
  Event Loop (single thread)
      |
      ├── Parse request headers/body
      |
      ├── [I/O] → DB query → Wait for response (non-blocking)
      |              ↑
      |         While waiting, other requests are handled!
      |
      ├── [I/O] → Redis cache → Wait (non-blocking)
      |
      └── Send response
```

Node.js handles thousands of concurrent requests with ONE thread because I/O is non-blocking. The thread is never "blocked" waiting for I/O — it handles other requests while waiting.

**When this breaks**: CPU-heavy work (hashing, image processing, data calculations) DOES block the thread because it's synchronous computation, not I/O.

```javascript
// BAD — blocks the event loop for ALL requests
app.get('/hash', (req, res) => {
  const hash = bcrypt.hashSync(data, 14); // Synchronous, blocks!
  res.json({ hash });
});

// GOOD — doesn't block
app.get('/hash', async (req, res) => {
  const hash = await bcrypt.hash(data, 14); // Async, non-blocking
  res.json({ hash });
});
```

---

## Step 6 — The Response Journey Back

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Encoding: gzip
Cache-Control: public, max-age=60
ETag: "abc123def"
X-Request-ID: 550e8400-e29b-41d4-a716-446655440000
Vary: Accept-Encoding

{
  "data": [...],
  "pagination": { "cursor": "..." }
}
```

The response travels back through:

```
Node.js App → (possibly reverse proxy/NGINX) → Internet → Client
```

Data is split into **TCP segments/packets** (~1460 bytes each) and sent. TCP ensures they all arrive and are reassembled in order.

---

## The Complete Flow Visualised

```
┌─────────────────────────────────────────────────────────────────┐
│                    COMPLETE REQUEST JOURNEY                      │
└─────────────────────────────────────────────────────────────────┘

USER                  DNS          TCP/TLS         YOUR SERVER
 │                     │              │                 │
 │ 1. Type URL          │              │                 │
 │─────────────────────►│              │                 │
 │                      │ DNS lookup   │                 │
 │ 2. Get IP ◄──────────│              │                 │
 │                      │              │                 │
 │ 3. Connect ──────────────────────► │                 │
 │    (TCP SYN/SYN-ACK/ACK)          │                 │
 │                                    │                 │
 │ 4. TLS handshake ──────────────── ►│                 │
 │    (negotiate encryption)          │                 │
 │                                    │                 │
 │ 5. HTTP GET /products ─────────────────────────────►│
 │                                                      │ Parse
 │                                                      │ Auth check
 │                                                      │ DB query
 │                                                      │ Build response
 │                                                      │
 │ 6. HTTP 200 OK ◄─────────────────────────────────── │
 │
 │ 7. Render page
```

---

## What Can Go Wrong at Each Step?

| Step | Failure | SA Solution |
| --- | --- | --- |
| DNS | DNS server down | Multiple DNS providers, low TTL |
| DNS | Wrong IP cached | Reduce TTL before changes |
| TCP | Connection refused | Server down → load balancer health check |
| TCP | Connection timeout | Connection timeout config, circuit breaker |
| TLS | Certificate expired | Auto-renewal (Let's Encrypt), monitoring |
| TLS | Wrong cert | SNI-aware proxies, wildcard certs |
| HTTP | Server overloaded | Rate limiting, autoscaling, queue |
| HTTP | Slow response | Caching, DB indexing, CDN |
| DB | Down | Read replicas, connection pooling, retry |
| App | Crash | Process manager (PM2), health checks, restarts |

---

## Keep-Alive: Reusing Connections

Without Keep-Alive:

```
Request 1: TCP open → TLS → HTTP → TCP close   (expensive!)
Request 2: TCP open → TLS → HTTP → TCP close   (expensive!)
```

With Keep-Alive (HTTP/1.1 default):

```
TCP open → TLS → HTTP request 1 → HTTP request 2 → HTTP request 3 → (idle timeout) → TCP close
            └──────────── Connection reused! ────────────────────┘
```

In Node.js:

```javascript
const https = require('https');
const http = require('http');

// When making requests to external APIs — reuse connections
const agent = new https.Agent({
  keepAlive: true,
  maxSockets: 50,           // Max concurrent connections
  keepAliveMsecs: 30000,    // Keep idle 30s before closing
});

// All requests through axiosInstance reuse the pool
const axios = require('axios');
const axiosInstance = axios.create({
  httpsAgent: agent,
  httpAgent: new http.Agent({ keepAlive: true }),
});

// WITHOUT an agent (bad for high-traffic services):
// Each axios.get() creates a new TCP connection!
```

---

## Practical: Trace a Request in Node.js

```javascript
// See EVERY step of an outgoing request
const https = require('https');

const req = https.get('https://api.github.com/users/octocat', {
  headers: { 'User-Agent': 'Node.js' }
}, (res) => {
  console.log('Status:', res.statusCode);
  console.log('Headers:', res.headers);

  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Body length:', data.length));
});

req.on('socket', (socket) => {
  socket.on('lookup', (err, address, family, host) => {
    console.log('DNS resolved:', host, '->', address);
  });
  socket.on('connect', () => {
    console.log('TCP connected');
  });
  socket.on('secureConnect', () => {
    console.log('TLS established, cipher:', socket.getCipher());
  });
});
```

---

## Key Takeaways for Architects

1. **DNS is invisible until it fails** — always monitor DNS propagation times on infrastructure changes
2. **TCP connections cost time** — connection pooling is non-optional for performance
3. **TLS is mandatory** — understand certificate management, rotation, and trust chains
4. **Every hop adds latency** — fewer hops = faster; CDNs exist to reduce distance
5. **Node.js is great for I/O-heavy work** — not for CPU-heavy work (use worker threads or separate service)
6. **Keep-Alive is free performance** — always configure HTTP agents with keepAlive=true for outbound calls
