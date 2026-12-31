# Resilience Patterns — The Complete Set

> **Interview one-liner**: "Resilience means the system keeps working when things fail. Circuit breaker, retry, saga, bulkhead, timeout — pick the right pattern for each failure mode."

---

## The Resilience Patterns Cheatsheet (MEMORISE THIS TABLE)

| Pattern | What It Does | Analogy |
| --- | --- | --- |
| **Retry** | Try again if it fails | "The call dropped, dial again" |
| **Circuit Breaker** | Stop calling a dead service | "The fuse blew, stop sending current" |
| **Timeout** | Don't wait forever | "If they don't answer in 10 rings, hang up" |
| **Bulkhead** | Isolate failure to one area | "Ship compartment floods but others stay dry" |
| **Saga** | Distributed transaction with undo | "I booked flight + hotel; hotel failed, cancel flight" |
| **Fallback** | Use a backup when primary fails | "Main road closed, take the detour" |
| **Rate Limiter** | Don't overwhelm a service | "Only 100 people in the store at a time" |
| **Idempotency** | Safe to repeat the same action | "Pressing elevator button twice = still goes to floor 3" |

---

## 1. Retry with Exponential Backoff + Jitter

```
Retry 1: wait 1s + random(0-500ms)
Retry 2: wait 2s + random(0-500ms)
Retry 3: wait 4s + random(0-500ms)
Give up.

WHY jitter? Without it, 1000 clients retry at the EXACT same time → thundering herd
```

```javascript
async function withRetry(fn, { maxAttempts = 3, baseDelay = 1000 } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxAttempts) throw err;

      // Don't retry client errors (4xx)
      if (err.status >= 400 && err.status < 500) throw err;

      const delay = baseDelay * Math.pow(2, attempt - 1);
      const jitter = delay * 0.25 * Math.random();
      await new Promise(r => setTimeout(r, delay + jitter));
    }
  }
}

// Usage
const user = await withRetry(() =>
  axios.get('https://user-service/users/42')
);
```

**Rule**: Only retry on **transient** failures (network timeout, 500, 502, 503). NEVER retry 400, 401, 404 — those won't fix themselves.

---

## 2. Circuit Breaker

```
States:  CLOSED → OPEN → HALF-OPEN → (success) → CLOSED
                                     → (failure) → OPEN

CLOSED:    Everything fine, requests flow through
OPEN:      Service is down, REJECT immediately (don't wait for timeout)
HALF-OPEN: Try ONE request. If it works → CLOSED. If not → OPEN.
```

```javascript
// Simple circuit breaker (interview-ready version)
class CircuitBreaker {
  constructor(fn, { threshold = 5, timeout = 30000 } = {}) {
    this.fn = fn;
    this.state = 'CLOSED';     // CLOSED | OPEN | HALF_OPEN
    this.failures = 0;
    this.threshold = threshold;  // Failures before opening
    this.timeout = timeout;      // Ms before trying again
    this.nextAttempt = 0;
  }

  async call(...args) {
    if (this.state === 'OPEN') {
      if (Date.now() < this.nextAttempt) {
        throw new Error('Circuit is OPEN — service unavailable');
      }
      this.state = 'HALF_OPEN';  // Time to test
    }

    try {
      const result = await this.fn(...args);
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err;
    }
  }

  onSuccess() {
    this.failures = 0;
    this.state = 'CLOSED';
  }

  onFailure() {
    this.failures++;
    if (this.failures >= this.threshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.timeout;
    }
  }
}

// Usage
const paymentBreaker = new CircuitBreaker(
  (data) => axios.post('https://payment-api.com/charge', data),
  { threshold: 3, timeout: 30000 }
);

app.post('/checkout', async (req, res) => {
  try {
    const result = await paymentBreaker.call(req.body.payment);
    res.json(result);
  } catch (err) {
    if (err.message.includes('Circuit is OPEN')) {
      res.status(503).json({ error: 'Payment service temporarily unavailable. Try again shortly.' });
    } else {
      res.status(500).json({ error: 'Payment failed' });
    }
  }
});
```

---

## 3. Saga Pattern — Distributed Transactions

```
Problem: Booking a trip requires 3 services:
  1. Flight Service: book flight
  2. Hotel Service: book hotel
  3. Car Service: book car

If hotel booking fails AFTER flight was booked → need to UNDO the flight booking.
You can't use a DB transaction across 3 different services.

Solution: SAGA — a sequence of local transactions with compensating actions.
```

```
FORWARD: book flight → book hotel → book car → SUCCESS

If hotel fails:
  COMPENSATE: cancel flight (reverse of step 1) → FAILED

If car fails:
  COMPENSATE: cancel hotel (reverse) → cancel flight (reverse) → FAILED
```

```javascript
// Saga implementation
class TripBookingSaga {
  constructor() {
    this.completedSteps = [];
  }

  async execute(tripData) {
    try {
      // Step 1: Book flight
      const flight = await flightService.book(tripData.flight);
      this.completedSteps.push({
        name: 'flight',
        compensate: () => flightService.cancel(flight.bookingId),
      });

      // Step 2: Book hotel
      const hotel = await hotelService.book(tripData.hotel);
      this.completedSteps.push({
        name: 'hotel',
        compensate: () => hotelService.cancel(hotel.bookingId),
      });

      // Step 3: Book car
      const car = await carService.book(tripData.car);
      this.completedSteps.push({
        name: 'car',
        compensate: () => carService.cancel(car.bookingId),
      });

      return { status: 'confirmed', flight, hotel, car };

    } catch (err) {
      // COMPENSATE: undo everything in reverse order
      console.error('Saga failed at step, compensating...', err.message);

      for (const step of this.completedSteps.reverse()) {
        try {
          console.log(`Compensating: ${step.name}`);
          await step.compensate();
        } catch (compensateErr) {
          // Compensation failed! Log for manual intervention
          console.error(`CRITICAL: Compensation failed for ${step.name}:`, compensateErr.message);
          // Alert ops team, add to manual review queue
        }
      }

      return { status: 'failed', error: err.message };
    }
  }
}

// Usage
app.post('/trips', async (req, res) => {
  const saga = new TripBookingSaga();
  const result = await saga.execute(req.body);

  if (result.status === 'failed') {
    return res.status(422).json(result);
  }
  res.status(201).json(result);
});
```

**Interview line**: "Sagas replace distributed transactions. Each step has a compensating action — an undo. If step 3 fails, I run compensations for steps 2 and 1 in reverse. It's eventually consistent but avoids 2-phase commit."

---

## 4. Bulkhead — Isolate Failures

```
WITHOUT bulkhead:
  All endpoints share 1 thread pool (20 connections)
  Slow /reports uses all 20 → /login has 0 → Login fails for everyone!

WITH bulkhead:
  /critical (login, checkout) → pool of 10
  /standard (products, search) → pool of 8
  /background (reports, exports) → pool of 2
  Reports can't starve login.
```

```javascript
// Bulkhead with separate connection pools
const pools = {
  critical: new Pool({ max: 10, connectionTimeoutMillis: 3000 }),
  standard: new Pool({ max: 8, connectionTimeoutMillis: 5000 }),
  background: new Pool({ max: 3, connectionTimeoutMillis: 30000 }),
};

// Critical path — never starved
app.post('/checkout', async (req, res) => {
  const result = await pools.critical.query('...');
});

// Background — limited, can't steal from critical
app.get('/reports/monthly', async (req, res) => {
  const result = await pools.background.query('...');
});
```

---

## 5. Timeout — Don't Wait Forever

```
WITHOUT timeout:
  Your API → calls Payment Service → Payment hangs for 5 minutes → your API hangs
  → Thread pool full → ALL your APIs stop responding → cascading failure

WITH timeout:
  Your API → calls Payment Service → 5 seconds, no response → TIMEOUT → error response
  → Thread pool stays healthy → other APIs keep working
```

```javascript
// Always set timeouts on external calls
const axios = require('axios');

// Global default timeout
const client = axios.create({
  timeout: 5000,  // 5 seconds — ALWAYS SET THIS
});

// Per-request timeout for different criticality
async function getUser(userId) {
  return client.get(`/users/${userId}`, { timeout: 3000 });  // Fast call
}

async function generateReport(params) {
  return client.post('/reports', params, { timeout: 30000 }); // Slow call, higher timeout
}

// Database query timeout
const result = await pool.query({
  text: 'SELECT * FROM large_table WHERE complex_condition = $1',
  values: [param],
  // statement_timeout: cancel query after 10s
});

// Set at pool level
const pool = new Pool({
  connectionTimeoutMillis: 5000,  // Max wait for a free connection
  statement_timeout: 10000,       // Max query execution time
});
```

**Rule**: Every outbound call MUST have a timeout. Default of 5s for APIs, 30s for background tasks.

---

## 6. Fallback — Graceful Degradation

```
Primary fails → use a fallback instead of crashing

Examples:
  - Redis down → query DB directly (slower but works)
  - Recommendation engine down → show "popular products" instead
  - Payment processor down → queue payment for retry
```

```javascript
async function getRecommendations(userId) {
  try {
    // Primary: ML recommendation service
    const recs = await recommendationService.getForUser(userId);
    return recs;
  } catch (err) {
    console.warn('Recommendation service failed, using fallback');

    // Fallback 1: cached recommendations
    const cached = await redis.get(`recs:${userId}`);
    if (cached) return JSON.parse(cached);

    // Fallback 2: popular products (always available from DB)
    const { rows } = await pool.query(
      'SELECT * FROM products ORDER BY sales_count DESC LIMIT 10'
    );
    return rows;
  }
}
```

---

## 7. Rate Limiter — Protect Yourself

```
Without rate limiting:
  Attacker sends 100,000 requests/second → your server dies

With rate limiting:
  After 100 requests/minute → 429 Too Many Requests
```

```javascript
// Token bucket — the simplest algorithm to explain in interviews
class TokenBucket {
  constructor(capacity, refillRate) {
    this.capacity = capacity;      // Max tokens
    this.tokens = capacity;        // Current tokens
    this.refillRate = refillRate;   // Tokens added per second
    this.lastRefill = Date.now();
  }

  consume() {
    this.refill();
    if (this.tokens <= 0) return false;  // Rate limited
    this.tokens--;
    return true;  // Allowed
  }

  refill() {
    const now = Date.now();
    const elapsed = (now - this.lastRefill) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + elapsed * this.refillRate);
    this.lastRefill = now;
  }
}

// In practice, use express-rate-limit with Redis store
const rateLimit = require('express-rate-limit');
const RedisStore = require('rate-limit-redis');

app.use('/api/', rateLimit({
  store: new RedisStore({ sendCommand: (...args) => redis.call(...args) }),
  windowMs: 60 * 1000,   // 1 minute
  max: 100,              // 100 requests per minute per IP
  message: { error: 'Too many requests, slow down' },
  keyGenerator: (req) => req.user?.id || req.ip,  // Per user if logged in
}));
```

---

## Combining Patterns — Real Architecture

```javascript
// The "production-grade" external service call
async function chargePayment(data) {
  // Layer 1: Circuit Breaker — don't call if service is known dead
  return paymentBreaker.call(async () => {

    // Layer 2: Timeout — don't wait forever
    return withTimeout(5000, async () => {

      // Layer 3: Retry — try again on transient failure
      return withRetry(async () => {

        // Layer 4: The actual call
        const result = await axios.post('https://payment-api.com/charge', data);
        return result.data;

      }, { maxAttempts: 2, baseDelay: 1000 });
    });
  });
}

// Layer 5: Fallback at the API level
app.post('/checkout', async (req, res) => {
  try {
    const result = await chargePayment(req.body);
    res.json(result);
  } catch (err) {
    // Fallback: queue for later processing
    await paymentQueue.add('retry-payment', req.body);
    res.status(202).json({
      status: 'processing',
      message: 'Payment will be processed shortly'
    });
  }
});
```

**Order of patterns** (outside → inside):

```
Fallback → Circuit Breaker → Timeout → Retry → Actual Call
```

---

## Interview Scenarios

### "A downstream service starts responding slowly. What happens?"

> "My **timeout** (5s) catches it first — requests don't hang. If enough timeouts occur, my **circuit breaker** opens — all calls fail fast without waiting. Users get a **fallback** response. The circuit breaker **half-opens** after 30s and tests one request. If the service recovered, the circuit closes and traffic resumes."

### "Design resilience for an e-commerce checkout"

> "**Saga** for the checkout flow (reserve inventory → charge payment → create order). **Circuit breaker** around the payment provider. **Retry** for transient payment failures. **Idempotency key** so a retried charge doesn't double-bill. **Bulkhead** so checkout has its own connection pool. **Timeout** of 10s for the entire checkout. **Queue** the confirmation email — don't block checkout for email sending."

### "What's the difference between retry and circuit breaker?"

> "**Retry** is for transient failures — 'try again, it might work.' **Circuit breaker** is for systemic failures — 'stop trying, the service is dead.' Retry without circuit breaker is dangerous: 10,000 users all retrying against a dead service makes things worse. They work together: circuit breaker stops the bleeding, retry handles the occasional hiccup."

---

## The Resilience Decision Matrix

```
Is the failure TRANSIENT (network blip, brief spike)?
  → Retry with exponential backoff

Is the downstream service COMPLETELY DOWN?
  → Circuit Breaker → Fallback

Is the service SLOW (not down, just overloaded)?
  → Timeout (so your threads don't block)
  → Bulkhead (so other services aren't affected)

Is the operation a MULTI-SERVICE TRANSACTION?
  → Saga with compensating actions

Is the operation RETRYABLE without side effects?
  → Idempotency key + Retry
```
