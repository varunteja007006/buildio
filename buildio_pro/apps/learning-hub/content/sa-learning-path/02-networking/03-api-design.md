# 2.3 — API Design Principles

> Good API design is an SA core skill. A poorly designed API costs teams months of refactoring.

---

## Principles of Good API Design

### 1. Predictability — No Surprises

```
GET  /users         → array of users
GET  /users/:id     → single user (or 404)
POST /users         → creates, returns 201 + created object
PUT  /users/:id     → full replace, returns 200 + updated object

Every endpoint follows the same contract → developers can predict behavior
```

### 2. Resource-Oriented (Nouns, Not Verbs)

```
BAD:  POST /api/activateUser
BAD:  GET  /api/getUsersByEmailDomain?domain=gmail.com

GOOD: POST /users/:id/activate           ← action ON a resource
GOOD: GET  /users?emailDomain=gmail.com  ← filtered collection
```

### 3. Consistent Naming

```js
// Pick one convention and stick to it
{
  // camelCase (JS world default)
  "userId": 123,
  "firstName": "John",
  "createdAt": "2026-03-20T10:00:00Z"
}

// Or snake_case (PostgreSQL, Python world)
{
  "user_id": 123,
  "first_name": "John",
  "created_at": "2026-03-20T10:00:00Z"
}
```

### 4. Pagination — ALWAYS

Never return unbounded collections:

```js
// Cursor-based (better for large/live data)
GET /users?cursor=eyJpZCI6MTIzfQ==&limit=20

// Response:
{
  "data": [...],
  "cursor": {
    "next": "eyJpZCI6MTQzfQ==",  // opaque cursor
    "hasMore": true
  }
}

// Offset-based (simpler, gets inaccurate with live inserts)
GET /users?page=2&limit=20

// Response:
{
  "data": [...],
  "meta": {
    "page": 2,
    "limit": 20,
    "total": 1543,
    "totalPages": 78
  }
}
```

```js
// Cursor pagination implementation in Node.js + PostgreSQL
app.get('/users', async (req, res) => {
  const { cursor, limit = 20 } = req.query;

  let whereClause = '';
  let params = [parseInt(limit) + 1]; // Fetch one extra to know if there's more

  if (cursor) {
    const { id } = JSON.parse(Buffer.from(cursor, 'base64').toString());
    whereClause = 'WHERE id > $2';
    params.push(id);
  }

  const { rows } = await db.query(
    `SELECT id, name, email FROM users ${whereClause} ORDER BY id LIMIT $1`,
    params
  );

  const hasMore = rows.length > limit;
  const data = rows.slice(0, limit);

  const nextCursor = hasMore
    ? Buffer.from(JSON.stringify({ id: data[data.length - 1].id })).toString('base64')
    : null;

  res.json({ data, cursor: { next: nextCursor, hasMore } });
});
```

### 5. Filtering, Sorting, Searching

```
GET /orders?status=pending&userId=123
GET /products?minPrice=10&maxPrice=100&category=electronics
GET /users?sort=name&order=asc
GET /users?search=john           ← full-text search
GET /orders?createdAfter=2026-01-01&createdBefore=2026-03-01
```

```js
// Flexible filtering builder (safe against SQL injection)
function buildUserQuery(filters) {
  const conditions = [];
  const params = [];
  let paramIndex = 1;

  if (filters.status) {
    conditions.push(`status = $${paramIndex++}`);
    params.push(filters.status);
  }

  if (filters.search) {
    conditions.push(`(name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`);
    params.push(`%${filters.search}%`);
    paramIndex++;
  }

  if (filters.createdAfter) {
    conditions.push(`created_at >= $${paramIndex++}`);
    params.push(new Date(filters.createdAfter));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const allowedSort = ['name', 'email', 'created_at'];
  const sort = allowedSort.includes(filters.sort) ? filters.sort : 'created_at';
  const order = filters.order === 'asc' ? 'ASC' : 'DESC';

  return {
    sql: `SELECT * FROM users ${whereClause} ORDER BY ${sort} ${order}`,
    params
  };
}
```

### 6. Consistent Error Responses

Don't return different error shapes from different endpoints. Pick a format and stick to it:

```js
// RFC 7807 Problem Details (recommended standard)
{
  "type": "https://api.example.com/errors/validation",
  "title": "Validation Error",
  "status": 422,
  "detail": "The request body contains invalid fields",
  "instance": "/api/users",
  "errors": [
    { "field": "email", "message": "Must be a valid email address" },
    { "field": "name", "message": "Required" }
  ],
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}

// Simple alternative (also fine):
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request body contains invalid fields",
    "details": [
      { "field": "email", "message": "Must be a valid email address" }
    ]
  },
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

```js
// Centralized error classes + handler
class AppError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

class ValidationError extends AppError {
  constructor(errors) {
    super('Validation failed', 422, 'VALIDATION_ERROR');
    this.errors = errors;
  }
}

class NotFoundError extends AppError {
  constructor(resource) {
    super(`${resource} not found`, 404, 'NOT_FOUND');
  }
}

// Error middleware
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.errors && { details: err.errors })
      },
      requestId: req.requestId
    });
  }

  console.error({ err, requestId: req.requestId });
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    requestId: req.requestId
  });
});
```

### 7. API Versioning

```js
// Recommended: URL versioning (most explicit, easiest to test)
app.use('/api/v1', v1Routes);
app.use('/api/v2', v2Routes);

// Deprecation headers (give consumers time to migrate)
app.use('/api/v1', (req, res, next) => {
  res.setHeader('Deprecation', 'true');
  res.setHeader('Sunset', 'Sun, 31 Dec 2026 23:59:59 GMT');
  res.setHeader('Link', '</api/v2/users>; rel="successor-version"');
  next();
});
```

---

## Rate Limiting

Essential for every public API. Without it you WILL get DDoS'd or accidentally hammered by misbehaving clients.

```js
const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');

// Global limit
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 1000,
  standardHeaders: true,     // Return RateLimit-* headers
  legacyHeaders: false,
  store: new RedisStore({ client: redisClient }),
  keyGenerator: (req) => req.user?.id || req.ip,  // Per user or per IP
  handler: (req, res) => {
    res.status(429).json({
      error: { code: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests' },
      retryAfter: Math.ceil(req.rateLimit.resetTime / 1000)
    });
  }
});

// Stricter limit for auth endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,  // Only 10 login attempts per 15 minutes
  skipSuccessfulRequests: true
});

app.use('/api', globalLimiter);
app.use('/api/auth/login', authLimiter);
```

---

## Input Validation (Security & Reliability)

Never trust input. This is OWASP Top 10 territory.

```js
const Joi = require('joi');

const createUserSchema = Joi.object({
  name: Joi.string().min(1).max(100).required().trim(),
  email: Joi.string().email().max(255).required().lowercase(),
  age: Joi.number().integer().min(0).max(150).optional(),
  role: Joi.string().valid('user', 'admin').default('user')  // Allowlist, not blocklist!
});

function validateBody(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,    // Report ALL errors, not just first
      stripUnknown: true    // Remove any fields not in schema
    });

    if (error) {
      const details = error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message
      }));
      return next(new ValidationError(details));
    }

    req.body = value; // Use the sanitised/coerced value
    next();
  };
}

app.post('/users', validateBody(createUserSchema), async (req, res, next) => {
  try {
    // req.body is now validated — safe to use
    const { rows } = await db.query(
      'INSERT INTO users (name, email, role) VALUES ($1, $2, $3) RETURNING *',
      [req.body.name, req.body.email, req.body.role]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});
```

---

## API Documentation with OpenAPI / Swagger

Industry standard. Every SA should insist on this:

```yaml
# openapi.yaml
openapi: 3.0.3
info:
  title: User Service API
  version: 1.0.0

paths:
  /users:
    get:
      summary: List users
      parameters:
        - name: page
          in: query
          schema: { type: integer, default: 1 }
        - name: limit
          in: query
          schema: { type: integer, default: 20, maximum: 100 }
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items: { $ref: '#/components/schemas/User' }

components:
  schemas:
    User:
      type: object
      properties:
        id: { type: integer }
        name: { type: string }
        email: { type: string, format: email }
        createdAt: { type: string, format: date-time }

  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

---

## Idempotency Keys (Critical for Financial APIs)

```js
// Middleware for idempotent endpoints
async function idempotencyMiddleware(req, res, next) {
  const key = req.headers['idempotency-key'];
  if (!key || key.length > 128) {
    return res.status(400).json({ error: 'Valid Idempotency-Key header required' });
  }

  const cacheKey = `idempotency:${req.user.id}:${key}`;
  const existing = await cache.get(cacheKey);

  if (existing) {
    const { statusCode, body } = JSON.parse(existing);
    return res.status(statusCode).json(body);
  }

  // Wrap res.json to capture and cache response
  const originalJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 500) {
      cache.setEx(cacheKey, 86400, JSON.stringify({ statusCode: res.statusCode, body }));
    }
    return originalJson(body);
  };

  next();
}

app.post('/payments', authenticate, idempotencyMiddleware, processPayment);
```

---

→ Next: [DNS, CDN, Load Balancing](/sa-learning-path/02-networking/04-dns-cdn-lb)
