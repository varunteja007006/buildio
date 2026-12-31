# API Gateway & Service Mesh

> **Interview one-liner**: "API Gateway = front door for external clients (auth, rate limit, routing). Service Mesh = internal traffic cop for service-to-service communication (mTLS, retries, observability)."

---

## API Gateway vs Service Mesh — The Quick Comparison

```
                  Internet
                     │
              ┌──────▼──────┐
              │ API GATEWAY  │  ← North-South traffic (external → internal)
              │ Auth, Rate   │
              │ Limit, Route │
              └──────┬──────┘
                     │
         ┌───────────┼───────────┐
         │           │           │
    ┌────▼────┐ ┌────▼────┐ ┌───▼─────┐
    │ Svc A   │ │ Svc B   │ │ Svc C   │
    │ +sidecar│◄►│+sidecar│◄►│+sidecar │  ← East-West traffic (internal)
    └─────────┘ └─────────┘ └─────────┘
         SERVICE MESH (mTLS, retry, trace)
```

| Feature | API Gateway | Service Mesh |
| --- | --- | --- |
| **Traffic** | North-South (external → internal) | East-West (service ↔ service) |
| **Auth** | API keys, OAuth, JWT validation | mTLS (mutual identity) |
| **Rate limiting** | Per-client/tier throttling | Per-service circuit breaking |
| **Routing** | URL path → service mapping | Service-to-service routing rules |
| **Observability** | Request logging, analytics | Distributed tracing, per-hop metrics |
| **Who manages** | Platform/API team | Platform/infra team |
| **Examples** | Kong, AWS API Gateway, Apigee | Istio, Linkerd, Consul Connect |

---

## API Gateway — Deep Dive

### What It Does (7 Core Functions)

```
1. ROUTING:        /api/orders → order-service
                   /api/users  → user-service

2. AUTHENTICATION: Validate JWT, API key before request reaches your service

3. RATE LIMITING:  Free tier: 100 req/min. Pro: 1000 req/min

4. TRANSFORMATION: Add headers, rewrite paths, convert XML→JSON

5. CACHING:        Cache GET responses (reduce backend load)

6. AGGREGATION:    Combine multiple service calls into one response (BFF)

7. LOAD BALANCING: Distribute requests across service instances
```

### API Gateway Patterns

#### Pattern 1: Simple Reverse Proxy

```
Client → Gateway → Service A
                 → Service B
                 → Service C

# Kong example (declarative config)
services:
  - name: order-service
    url: http://order-service:3000
    routes:
      - paths: ["/api/v1/orders"]
        methods: ["GET", "POST"]
    plugins:
      - name: rate-limiting
        config:
          minute: 100
          policy: redis
      - name: jwt
```

#### Pattern 2: BFF (Backend for Frontend)

```
Mobile App  → Mobile BFF Gateway  → Services
Web App     → Web BFF Gateway     → Services
Partner API → Partner API Gateway → Services

Each client type gets its own gateway that:
- Returns exactly the data that client needs
- Aggregates calls (mobile wants fewer HTTP requests)
- Handles client-specific auth flows
```

```javascript
// BFF Gateway — aggregates for mobile client
app.get('/api/mobile/dashboard', async (req, res) => {
  // Mobile needs all data in ONE request (save battery, reduce latency)
  const [user, orders, notifications] = await Promise.all([
    fetch('http://user-service/users/' + req.user.id),
    fetch('http://order-service/orders?userId=' + req.user.id + '&limit=5'),
    fetch('http://notification-service/notifications?userId=' + req.user.id + '&unread=true'),
  ]);

  res.json({
    user: await user.json(),
    recentOrders: await orders.json(),
    unreadNotifications: await notifications.json(),
  });
});
```

#### Pattern 3: API Gateway with Versioning

```
/api/v1/orders → order-service (legacy)
/api/v2/orders → order-service-v2 (new)

# Canary routing: 90% → v1, 10% → v2
# Migrate gradually, rollback instantly
```

### Popular API Gateways

| Gateway | Best For | Key Differentiator |
| --- | --- | --- |
| **Kong** | Self-hosted, plugin ecosystem | Lua plugins, PostgreSQL/Cassandra backed |
| **AWS API Gateway** | AWS-native, serverless | Lambda integration, pay-per-request |
| **Apigee** | Enterprise, API products | Developer portal, monetisation |
| **NGINX** | High performance, simple | Raw speed, Lua scripting |
| **Envoy** | Cloud-native, service mesh edge | gRPC support, xDS dynamic config |

---

## Service Mesh — Deep Dive

### The Sidecar Pattern (How It Works)

```
Without Service Mesh:
  Order Service ──HTTP──► Payment Service
  (Your code handles: retries, timeouts, mTLS, tracing, circuit breaking)

With Service Mesh:
  Order Service → Envoy Proxy ──mTLS──► Envoy Proxy → Payment Service
  (Sidecar handles all cross-cutting concerns. Your code just makes HTTP calls.)

Every pod gets a sidecar proxy (Envoy) that intercepts ALL traffic.
Your application code doesn't need:
  ❌ Retry logic
  ❌ Circuit breaker libraries
  ❌ mTLS certificate management
  ❌ Distributed tracing instrumentation
  ❌ Load balancing code
```

### Service Mesh Architecture (Istio)

```
┌─────────────────────────────────────────────┐
│ CONTROL PLANE (istiod)                      │
│  ┌──────┐  ┌────────┐  ┌───────────────┐   │
│  │Pilot │  │ Citadel│  │    Galley     │   │
│  │config│  │ certs  │  │ configuration │   │
│  │push  │  │ mTLS   │  │  validation   │   │
│  └──────┘  └────────┘  └───────────────┘   │
└─────────────────────────────────────────────┘
               │ pushes config
               ▼
┌─────────────────┐     ┌─────────────────┐
│ Pod A           │     │ Pod B           │
│ ┌─────────────┐ │     │ ┌─────────────┐ │
│ │ App         │ │     │ │ App         │ │
│ │ Container   │ │     │ │ Container   │ │
│ └──────┬──────┘ │     │ └──────┬──────┘ │
│ ┌──────▼──────┐ │mTLS │ ┌──────▼──────┐ │
│ │ Envoy Proxy │◄├─────►│ │ Envoy Proxy │ │
│ │ (sidecar)   │ │     │ │ (sidecar)   │ │
│ └─────────────┘ │     │ └─────────────┘ │
└─────────────────┘     └─────────────────┘
```

### Service Mesh Capabilities

```yaml
# 1. Traffic Management — Canary deployment
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: order-service
spec:
  hosts:
    - order-service
  http:
    - route:
        - destination:
            host: order-service
            subset: v1
          weight: 90   # 90% of traffic → v1
        - destination:
            host: order-service
            subset: v2
          weight: 10   # 10% of traffic → v2 (canary)
```

```yaml
# 2. Resilience — Retries & Circuit Breaking
apiVersion: networking.istio.io/v1alpha3
kind: VirtualService
metadata:
  name: payment-service
spec:
  hosts: [payment-service]
  http:
    - route:
        - destination:
            host: payment-service
      retries:
        attempts: 3
        perTryTimeout: 2s
        retryOn: 5xx,reset,connect-failure
      timeout: 10s
---
apiVersion: networking.istio.io/v1alpha3
kind: DestinationRule
metadata:
  name: payment-service
spec:
  host: payment-service
  trafficPolicy:
    connectionPool:
      http:
        maxConnections: 100
        maxRequestsPerConnection: 10
    outlierDetection:       # Circuit breaker
      consecutiveErrors: 5
      interval: 30s
      baseEjectionTime: 30s
```

```yaml
# 3. Security — mTLS everywhere
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default
  namespace: production
spec:
  mtls:
    mode: STRICT   # All traffic in namespace MUST be mTLS
```

---

## When to Use What?

### Decision Matrix

```
JUST AN API GATEWAY when:
  ✅ < 10 services
  ✅ Simple routing needs
  ✅ Main concern is external traffic management
  ✅ Team is small, don't need mesh complexity

ADD A SERVICE MESH when:
  ✅ 20+ services communicating with each other
  ✅ Need uniform mTLS, retries, circuit breaking
  ✅ Need traffic shifting for canary deployments
  ✅ Need detailed service-to-service observability
  ✅ Zero-trust internal networking required

BOTH TOGETHER (most common in production):
  API Gateway handles: external auth, rate limiting, routing
  Service Mesh handles: internal mTLS, retries, tracing, circuit breaking
```

### Alternatives to Full Service Mesh

| Approach | Complexity | Best For |
| --- | --- | --- |
| **Application libraries** (e.g., cockatiel for circuit breaker) | Low | < 5 services |
| **API Gateway only** (Kong, NGINX) | Medium | < 15 services |
| **Lightweight mesh** (Linkerd) | Medium | 15-50 services, simpler ops |
| **Full mesh** (Istio) | High | 50+ services, enterprise requirements |

---

## Interview Scenarios

### "When would you introduce an API Gateway?"

> "As soon as I have **2+ services that external clients need to reach**. The gateway handles cross-cutting concerns — auth, rate limiting, routing — so individual services don't need to. It also provides a single entry point, which simplifies client integration and security. For a monolith, an API gateway is still useful for rate limiting and SSL termination."

### "When would you add a service mesh?"

> "When we have **20+ services** and the cross-cutting concerns become painful to manage in application code. Without a mesh, every service needs its own retry logic, circuit breaker, mTLS setup, and tracing instrumentation — that's duplicated infrastructure code across every team. A mesh moves all of that to the infrastructure layer (sidecar proxy), so app developers just make HTTP calls and the mesh handles the rest. **But** I'd evaluate Linkerd first before Istio — it's simpler and covers 80% of needs."

### "What's the difference between an API Gateway and a reverse proxy?"

> "An API Gateway IS a reverse proxy, but with more intelligence. A **reverse proxy** (NGINX) routes requests and does basic load balancing. An **API Gateway** (Kong) adds auth, rate limiting, request transformation, analytics, developer portals, and API versioning. Think of it as a reverse proxy with an API management brain on top."

---

## Key Takeaways

1. **API Gateway** = North-South (external traffic): auth, rate limit, routing
2. **Service Mesh** = East-West (internal traffic): mTLS, retries, circuit breaking, tracing
3. **BFF pattern** = separate gateways per client type (mobile, web, partner)
4. **Sidecar proxy** = Envoy intercepts all traffic, your code stays clean
5. **Start simple** — API Gateway alone until 20+ services, then evaluate mesh
6. **Linkerd** for simplicity, **Istio** for full control
7. In production, use **both** together — gateway at the edge, mesh inside
