# Observability — Logs, Metrics, Traces

> **Interview one-liner**: "Observability = Logs + Metrics + Traces. Logs tell you WHAT happened. Metrics tell you HOW MUCH. Traces tell you WHERE (across services)."

---

## The Three Pillars (MEMORISE THIS)

```
LOGS:    "User 42 placed order 123 at 10:30:05"     → WHAT happened
METRICS: "p99 latency is 250ms, error rate is 0.5%"  → HOW MUCH is happening
TRACES:  "Request abc → API (50ms) → DB (30ms) → Cache (2ms)" → WHERE time was spent
```

| Pillar | Answers | Format | Volume | Cost |
| --- | --- | --- | --- | --- |
| **Logs** | What happened? Debug a specific event | Text/JSON | High | $$$ |
| **Metrics** | How is the system performing? | Numbers (counters, gauges) | Low | $ |
| **Traces** | Where did time go across services? | Span trees | Medium | $$ |

---

## Pillar 1: Structured Logging

### BAD Logs vs GOOD Logs

```
BAD:  "Error processing request"
      → Which request? Which user? What error? Useless at 3 AM.

GOOD: {"level":"error","msg":"Payment failed","requestId":"req_abc","userId":42,
       "orderId":"ord_123","error":"Card declined","errorCode":"card_declined",
       "duration":342,"timestamp":"2024-01-15T10:30:05.123Z"}
      → Search by requestId, userId, orderId. Correlate across services.
```

### Structured Logging in Node.js (Pino)

```javascript
const pino = require('pino');

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  redact: ['password', 'creditCard', 'ssn', 'req.headers.authorization'],
  serializers: { err: pino.stdSerializers.err },
});

// Request logger middleware — adds requestId to every log
app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.log = logger.child({ requestId, method: req.method, path: req.path });
  req.log.info('Request started');

  const start = Date.now();
  res.on('finish', () => {
    req.log.info({
      statusCode: res.statusCode,
      duration: Date.now() - start,
    }, 'Request completed');
  });

  next();
});

// In route handlers — context is automatic
app.post('/orders', async (req, res) => {
  req.log.info({ userId: req.user.id }, 'Creating order');

  try {
    const order = await createOrder(req.body);
    req.log.info({ orderId: order.id, total: order.total }, 'Order created');
    res.json(order);
  } catch (err) {
    req.log.error({ err, userId: req.user.id }, 'Order creation failed');
    throw err;
  }
});
```

### Log Levels — When to Use What

| Level | When | Example |
| --- | --- | --- |
| `fatal` | App is about to crash | Uncaught exception, out of memory |
| `error` | Operation failed, needs attention | Payment declined, DB connection lost |
| `warn` | Something unexpected, but handled | Rate limit approached, slow query |
| `info` | Normal business operations | Order created, user logged in |
| `debug` | Developer debugging detail | Cache hit/miss, SQL query text |
| `trace` | Very fine-grained debug | Function entry/exit |

**Production**: `info` level. **Debugging**: `debug`. Never `trace` in production.

---

## Pillar 2: Metrics (Prometheus Style)

### The 4 Metric Types

```
COUNTER:  Only goes up. "Total requests served: 1,234,567"
GAUGE:    Goes up and down. "Current memory usage: 512MB"
HISTOGRAM: Distribution of values. "Request latency: p50=10ms, p99=200ms"
SUMMARY:  Like histogram, pre-computed percentiles on client side
```

### Metrics in Node.js (prom-client)

```javascript
const promClient = require('prom-client');

// Collect default Node.js metrics (memory, CPU, event loop lag)
promClient.collectDefaultMetrics({ prefix: 'app_' });

// Custom metrics
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
});

const httpRequestTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

const activeConnections = new promClient.Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
});

// Middleware to record metrics
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer();
  activeConnections.inc();

  res.on('finish', () => {
    const route = req.route?.path || req.path;
    const labels = { method: req.method, route, status_code: res.statusCode };

    end(labels);  // Record duration
    httpRequestTotal.inc(labels);  // Increment counter
    activeConnections.dec();
  });

  next();
});

// Prometheus scrape endpoint
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});
```

### The RED Method — What to Measure for Services

```
R — Rate:     requests per second
E — Errors:   errors per second
D — Duration: latency distribution (p50, p95, p99)

These 3 metrics tell you 90% of what you need to know about any service.
```

### The USE Method — What to Measure for Resources

```
U — Utilisation: % of resource capacity being used (CPU at 75%)
S — Saturation:  how much work is waiting (queue depth, connection waiters)
E — Errors:      resource errors (disk full, connection refused)

Apply to: CPU, Memory, Disk, Network, DB connections, Thread pool
```

---

## Pillar 3: Distributed Tracing (OpenTelemetry)

### The Problem Traces Solve

```
Request is slow. But which service is the bottleneck?

Without traces:
  "Checkout took 3 seconds" → Is it auth? inventory? payment? DB? No idea.

With traces:
  Trace ID: abc123
  ├── API Gateway:        5ms
  ├── Auth Service:       15ms
  ├── Order Service:      20ms
  │   ├── DB Query:       12ms
  │   └── Redis Cache:    2ms
  ├── Payment Service:    2800ms  ← HERE'S THE BOTTLENECK!
  └── Email Service:      50ms
  Total: 2892ms
```

### OpenTelemetry in Node.js

```javascript
// tracing.js — run BEFORE any other imports
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');

const sdk = new NodeSDK({
  traceExporter: new OTLPTraceExporter({
    url: 'http://otel-collector:4318/v1/traces',
  }),
  instrumentations: [
    getNodeAutoInstrumentations({
      // Auto-instruments: HTTP, Express, pg, ioredis, fetch
      '@opentelemetry/instrumentation-http': { enabled: true },
      '@opentelemetry/instrumentation-express': { enabled: true },
      '@opentelemetry/instrumentation-pg': { enabled: true },
      '@opentelemetry/instrumentation-ioredis': { enabled: true },
    }),
  ],
  serviceName: 'order-service',
});

sdk.start();
// Now ALL HTTP requests, DB queries, and Redis calls are automatically traced!
```

### Custom Spans

```javascript
const { trace } = require('@opentelemetry/api');

app.post('/orders', async (req, res) => {
  const tracer = trace.getTracer('order-service');

  // Create a custom span for business logic
  await tracer.startActiveSpan('process-order', async (span) => {
    try {
      span.setAttribute('user.id', req.user.id);
      span.setAttribute('order.item_count', req.body.items.length);

      const order = await createOrder(req.body);
      span.setAttribute('order.id', order.id);
      span.setAttribute('order.total', order.total);

      res.json(order);
    } catch (err) {
      span.recordException(err);
      span.setStatus({ code: 2, message: err.message });  // ERROR status
      throw err;
    } finally {
      span.end();
    }
  });
});
```

---

## The Observability Stack

```
Application → Logs, Metrics, Traces
     │
     ▼
Collection Layer:
  Logs    → Fluentd/Filebeat → Elasticsearch
  Metrics → Prometheus scrapes /metrics endpoint
  Traces  → OpenTelemetry Collector → Jaeger/Tempo

Visualisation:
  Logs    → Kibana (search logs by requestId, userId)
  Metrics → Grafana dashboards (charts, alerts)
  Traces  → Jaeger UI (waterfall view of request flow)

Alerting:
  Grafana/PagerDuty → alert when error rate > 1% or p99 > 500ms
```

### Correlation — Connecting the Three Pillars

```javascript
// The SAME request ID appears in ALL three:
// Log:    {"requestId": "abc-123", "msg": "Payment failed"}
// Metric: http_errors_total{requestId="abc-123"} → (counter increments)
// Trace:  Trace abc-123 → shows payment service took 5s then timed out

// This is why correlation IDs are critical
app.use((req, res, next) => {
  req.requestId = req.headers['x-request-id'] || crypto.randomUUID();
  res.setHeader('x-request-id', req.requestId);
  // Now EVERY log, metric, and trace shares this ID
  next();
});
```

---

## Alerting — What to Alert On

```
ALERT (wake someone up):
  ✅ Error rate > 5% for 5 minutes
  ✅ p99 latency > 2 seconds for 5 minutes
  ✅ Service completely down (health check failing)
  ✅ Disk > 90% full
  ✅ Database replication lag > 30 seconds
  ✅ DLQ depth growing (failed jobs accumulating)

WARN (investigate during business hours):
  ⚠️ Error rate > 1%
  ⚠️ p95 latency > 500ms
  ⚠️ CPU > 70% sustained
  ⚠️ Error budget 80% consumed

DON'T ALERT (noise):
  ❌ Single request failed (normal)
  ❌ CPU spike for 10 seconds (auto-scaling handles it)
  ❌ One pod restarted (Kubernetes handles it)
```

---

## Interview Scenarios

### "How would you debug a slow request in production?"

> "I'd use the **request ID** from the response header to search across all three pillars. 1) **Traces**: find the trace in Jaeger — the waterfall view shows exactly where time was spent (was it DB? payment API? network?). 2) **Logs**: search for that request ID to see any errors or warnings. 3) **Metrics**: check if this was an isolated incident or a pattern (p99 spike on the dashboard). This three-pillar approach usually identifies the root cause within minutes."

### "What metrics would you monitor for a microservices system?"

> "**RED method** per service: Rate (requests/sec), Errors (error rate), Duration (p50/p95/p99). **USE method** per resource: CPU utilisation, memory saturation, connection pool errors. Plus business metrics: orders/minute, signup conversion rate, payment success rate. I'd build a Grafana dashboard with these metrics and set alerts on SLO breaches."

---

## Key Takeaways

1. **Logs = WHAT** (events), **Metrics = HOW MUCH** (numbers), **Traces = WHERE** (flow across services)
2. **Structured JSON logs** — no `console.log("error happened")`
3. **RED method** for services (Rate, Errors, Duration)
4. **USE method** for resources (Utilisation, Saturation, Errors)
5. **Correlation IDs** (requestId) connect logs, metrics, and traces together
6. **OpenTelemetry** is the standard — auto-instruments HTTP, DB, Redis
7. **Alert on symptoms** (error rate, latency), not causes (CPU, memory)
