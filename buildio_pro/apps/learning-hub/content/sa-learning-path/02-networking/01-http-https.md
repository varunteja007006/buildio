# 2.1 — HTTP/HTTPS Deep Dive

> Every Node.js developer uses HTTP daily. An SA needs to understand it at the protocol level — because performance, security, and design decisions all live here.

---

## HTTP Fundamentals

HTTP (HyperText Transfer Protocol) is a **stateless, text-based, request-response protocol** over TCP/IP.

```
Client                                     Server
  │                                           │
  │── [TCP 3-way handshake] ─────────────────▶│
  │   SYN → SYN-ACK → ACK                     │
  │                                           │
  │── GET /api/users HTTP/1.1 ───────────────▶│
  │   Host: api.example.com                   │
  │   Authorization: Bearer eyJhbGc...        │
  │   Accept: application/json                │
  │                                           │
  │◀─ HTTP/1.1 200 OK ───────────────────────│
  │   Content-Type: application/json          │
  │   Content-Length: 245                     │
  │                                           │
  │   {"users": [...]}                        │
  │                                           │
```

### HTTP is Stateless — What That Means

Each request is completely independent. The server has NO memory of previous requests from the same client.

```js
// Server doesn't know WHO is making this request without the client telling it
app.get('/profile', (req, res) => {
  // Server must get identity from the request itself:
  // - Session cookie
  // - JWT in Authorization header
  // - API key in header
  // There's NO built-in "who are you?" mechanism in HTTP
});
```

---

## HTTP Methods (Verbs) — Semantics Matter

| Method | Idempotent | Safe | Use |
| --- | --- | --- | --- |
| GET | ✓ Yes | ✓ Yes | Retrieve resource |
| POST | ✗ No | ✗ No | Create resource / trigger action |
| PUT | ✓ Yes | ✗ No | Replace entire resource |
| PATCH | ✗ No | ✗ No | Partial update |
| DELETE | ✓ Yes | ✗ No | Remove resource |
| HEAD | ✓ Yes | ✓ Yes | GET without body (check existence) |
| OPTIONS | ✓ Yes | ✓ Yes | CORS preflight / capability check |

### Idempotent vs Safe — Why It Matters for Architecture

**Safe** = has no side effects (doesn't modify state)

**Idempotent** = calling N times same as calling once

```js
// Idempotent endpoint — safe to retry
app.put('/users/:id', async (req, res) => {
  // Calling this 5 times with same data = same result
  // Safe to retry on network failure
  await db.query(
    'UPDATE users SET name = $1, email = $2 WHERE id = $3',
    [req.body.name, req.body.email, req.params.id]
  );
  res.json({ ok: true });
});

// NON-idempotent — dangerous to retry!
app.post('/payments', async (req, res) => {
  // Calling this twice = charged twice!
  // Must handle idempotency manually:
  const idempotencyKey = req.headers['idempotency-key'];

  const existing = await cache.get(`payment:${idempotencyKey}`);
  if (existing) return res.json(JSON.parse(existing)); // Return cached result

  const result = await processPayment(req.body);
  await cache.setEx(`payment:${idempotencyKey}`, 86400, JSON.stringify(result));
  res.json(result);
});
```

---

## HTTP Status Codes — Know These Cold

### 2xx Success

| Code | Meaning | When to Use |
| --- | --- | --- |
| 200 | OK | General success |
| 201 | Created | POST that creates resource |
| 202 | Accepted | Async operation (processing continues) |
| 204 | No Content | DELETE, or PUT with no response body |

### 3xx Redirection

| Code | Meaning | When to Use |
| --- | --- | --- |
| 301 | Moved Permanently | URL changed forever (SEO-safe) |
| 302 | Found (Temporary) | Temporary redirect |
| 304 | Not Modified | Client cache is valid (use ETag) |
| 307 | Temporary Redirect | Like 302 but preserves HTTP method |
| 308 | Permanent Redirect | Like 301 but preserves HTTP method |

### 4xx Client Errors

| Code | Meaning | When to Use |
| --- | --- | --- |
| 400 | Bad Request | Malformed request, validation failure |
| 401 | Unauthorized | Missing or invalid authentication |
| 403 | Forbidden | Authenticated but not authorised |
| 404 | Not Found | Resource doesn't exist |
| 405 | Method Not Allowed | Wrong HTTP verb |
| 409 | Conflict | Duplicate, optimistic lock failure |
| 410 | Gone | Resource existed but deleted permanently |
| 422 | Unprocessable Entity | Request understood but semantic errors |
| 429 | Too Many Requests | Rate limit exceeded |

### 5xx Server Errors

| Code | Meaning | When to Use |
| --- | --- | --- |
| 500 | Internal Server Error | Unhandled exception |
| 501 | Not Implemented | Endpoint exists but not built yet |
| 502 | Bad Gateway | Upstream service failed |
| 503 | Service Unavailable | Overloaded or in maintenance |
| 504 | Gateway Timeout | Upstream service timed out |

```js
// Express error handler — proper status codes
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ error: 'Invalid token' });
  }
  if (err.code === '23505') { // PostgreSQL unique violation
    return res.status(409).json({ error: 'Resource already exists' });
  }
  // Don't leak internal errors to client
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});
```

---

## HTTP Headers — The Hidden Protocol Layer

### Request Headers (what client sends)

```http
GET /api/products HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOiJSUzI1NiJ9...  ← Authentication
Accept: application/json                         ← Content negotiation
Accept-Encoding: gzip, deflate, br              ← Compression preference
Accept-Language: en-US,en;q=0.9                 ← Localisation
Cache-Control: no-cache                         ← Caching directive
If-None-Match: "abc123"                         ← Conditional request (ETag)
If-Modified-Since: Wed, 21 Oct 2025 07:28:00    ← Conditional request
User-Agent: Mozilla/5.0...                      ← Client identification
X-Request-ID: 550e8400-e29b-41d4-a716-...       ← Correlation ID (tracing)
Content-Type: application/json                  ← Body type (for POST/PUT)
Content-Length: 128                             ← Body size
Origin: https://app.example.com                 ← CORS
```

### Response Headers (what server sends)

```http
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Encoding: gzip
Cache-Control: public, max-age=3600, s-maxage=86400  ← CDN caching
ETag: "abc123"                                        ← Content fingerprint
Last-Modified: Wed, 20 Mar 2026 10:00:00 GMT
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1742428800
Retry-After: 120                                      ← After 429/503
Strict-Transport-Security: max-age=31536000           ← HSTS
X-Content-Type-Options: nosniff                       ← Security
X-Frame-Options: DENY                                 ← Clickjacking prevention
Access-Control-Allow-Origin: https://app.example.com ← CORS
```

### Node.js Header Handling

```js
app.use((req, res, next) => {
  // Always set security headers (use Helmet.js in production)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

  // Correlation ID for distributed tracing
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('X-Request-ID', requestId);
  req.requestId = requestId;

  next();
});
```

---

## HTTP Versions — Evolution

### HTTP/1.1 (Most Common Still)

- **Persistent connections** (keep-alive by default)
- **Pipelining** (theoretical, rarely used)
- **Head-of-line blocking** — one slow request blocks others in same connection
- Text-based headers

### HTTP/2

- **Binary framing** (faster parsing)
- **Multiplexing** — multiple requests on ONE TCP connection simultaneously (eliminates head-of-line at HTTP layer)
- **Header compression** (HPACK)
- **Server Push** (send resources before client asks)
- **Requires HTTPS** in practice

```js
// Node.js HTTP/2 server
const http2 = require('http2');
const fs = require('fs');

const server = http2.createSecureServer({
  key: fs.readFileSync('server.key'),
  cert: fs.readFileSync('server.cert')
});

server.on('stream', (stream, headers) => {
  stream.respond({ ':status': 200, 'content-type': 'text/html' });
  stream.end('<h1>Hello HTTP/2</h1>');
});

server.listen(8443);
// In practice: put a reverse proxy (Nginx) in front that handles HTTP/2
// and speaks HTTP/1.1 internally to Node.js
```

### HTTP/3 (QUIC)

- **QUIC protocol** over UDP (not TCP)
- **No TCP head-of-line blocking** even at transport layer
- **0-RTT connection reuse** (much faster reconnect)
- **Connection migration** (works across network changes, e.g., WiFi → 4G)

---

## HTTPS — TLS Handshake

```
Client                          Server
  │                               │
  │── ClientHello ───────────────▶│
  │   (TLS version, cipher suites, random)
  │                               │
  │◀─ ServerHello ───────────────│
  │   (chosen cipher, server cert)
  │                               │
  │── Certificate verification ──▶│
  │   (trust chain, expiry check) │
  │                               │
  │── Key Exchange ──────────────▶│
  │   (asymmetric crypto to       │
  │    exchange symmetric key)    │
  │◀─ Key Exchange ──────────────│
  │                               │
  │── ChangeCipherSpec ──────────▶│
  │── Finished ─────────────────▶│
  │◀─ Finished ──────────────────│
  │                               │
  │ [Symmetric encryption begins] │
  │── GET /api/users ────────────▶│
```

### TLS Concepts Every SA Knows

**Certificate Chain (Trust):**

```
Root CA (trusted by OS/browser)
  └─ Intermediate CA
       └─ Your server certificate (example.com)
```

**SNI (Server Name Indication):** Allows one IP to host multiple HTTPS sites — the client announces which domain it wants in the TLS handshake BEFORE encryption begins, so server can serve the right cert.

**mTLS (Mutual TLS):** Both client AND server present certificates. Used for service-to-service auth (microservices, zero-trust networks).

```js
// Enforcing HTTPS in Node.js (redirect HTTP to HTTPS)
app.use((req, res, next) => {
  if (req.headers['x-forwarded-proto'] !== 'https') {
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  }
  next();
});
```

---

## Caching via HTTP Headers (Critical for Performance)

```
Request 1:  GET /logo.png
Response 1: 200 OK, ETag: "v1abc", Cache-Control: max-age=86400

Request 2 (1 hour later):
  GET /logo.png
  If-None-Match: "v1abc"        ← Client sends ETag back

Response 2: 304 Not Modified   ← Server says "still fresh, use your cache"
  (no body sent = bandwidth saved)
```

```js
app.get('/api/products', async (req, res) => {
  const products = await getProducts();
  const etag = crypto.createHash('md5').update(JSON.stringify(products)).digest('hex');

  // Check if client already has this version
  if (req.headers['if-none-match'] === etag) {
    return res.status(304).end(); // Not Modified — saves bandwidth
  }

  res.setHeader('ETag', etag);
  res.setHeader('Cache-Control', 'public, max-age=60'); // CDN can cache for 60s
  res.json(products);
});
```

---

## CORS — Cross-Origin Resource Sharing

```
Browser → GET https://api.example.com (from app on https://frontend.example.com)
        ← 403 or missing Access-Control-Allow-Origin header

Browser: BLOCKED!
```

```js
const cors = require('cors');

app.use(cors({
  origin: ['https://app.example.com', 'https://admin.example.com'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,  // Allow cookies
  maxAge: 86400       // How long to cache preflight response
}));

// Behind the scenes, CORS adds these response headers:
// Access-Control-Allow-Origin: https://app.example.com
// Access-Control-Allow-Methods: GET, POST, PUT, DELETE
// Access-Control-Allow-Credentials: true
```

**SA Note:** Never use `origin: '*'` with `credentials: true` — that's a security vulnerability (CORS misconfiguration is in OWASP Top 10).

---

→ Next: [Request Types: REST, GraphQL, gRPC, WebSocket](/sa-learning-path/02-networking/02-request-types)
