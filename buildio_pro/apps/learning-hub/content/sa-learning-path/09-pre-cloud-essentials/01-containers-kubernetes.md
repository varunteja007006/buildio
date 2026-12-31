# Containers & Kubernetes for Architects

> **Interview one-liner**: "Containers = package your app with its dependencies so it runs the same everywhere. Kubernetes = orchestrate hundreds of those containers with auto-scaling, self-healing, and rolling deployments."

---

## Why Containers?

```
Before Containers (The "Works on my machine" era):
  Dev:   Node 18, Ubuntu, npm 9
  QA:    Node 16, CentOS, npm 7
  Prod:  Node 14, Amazon Linux, npm 6
  → Different behaviour everywhere. Debugging nightmares.

With Containers:
  Same image runs everywhere: dev, QA, staging, prod.
  Everything packaged: OS, Node version, node_modules, config.
  → "It works in the container" = "It works everywhere"
```

| Concept | VMs | Containers |
| --- | --- | --- |
| **Size** | GBs (full OS) | MBs (shared kernel) |
| **Startup** | Minutes | Seconds |
| **Isolation** | Hardware-level | Process-level |
| **Density** | ~10 VMs per host | ~100+ containers per host |
| **Use case** | Strong isolation, legacy apps | Microservices, fast scaling |

---

## Docker Essentials

### Dockerfile for Node.js (Production-Ready)

```dockerfile
# ✅ GOOD — Multi-stage build (small, secure image)

# Stage 1: Install dependencies
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Stage 2: Production image
FROM node:20-alpine
WORKDIR /app

# Security: run as non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# Copy only what's needed (node_modules + source)
COPY --from=builder /app/node_modules ./node_modules
COPY --chown=appuser:appgroup ./src ./src
COPY --chown=appuser:appgroup package.json ./

ENV NODE_ENV=production
EXPOSE 3000

# Use dumb-init to handle signals properly (graceful shutdown)
RUN apk add --no-cache dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "src/index.js"]
```

### Dockerfile Mistakes to Avoid

```dockerfile
# ❌ BAD — Large image, runs as root, no multi-stage
FROM node:20                 # 1GB image (Debian with extras)
WORKDIR /app
COPY . .                     # Copies entire repo, including .git
RUN npm install              # Dev dependencies too, uses cache inconsistently
CMD ["node", "src/index.js"] # Runs as root!

# ✅ GOOD patterns:
# - node:20-alpine         → ~180MB vs ~1GB
# - npm ci --only=production → Deterministic, no dev deps
# - Multi-stage build       → Only final artifacts in image
# - Non-root user           → If container is compromised, limited access
# - dumb-init / tini        → Proper signal handling for graceful shutdown
# - .dockerignore           → Exclude node_modules, .git, .env
```

### .dockerignore

```
node_modules
.git
.env
.env.*
*.md
tests
coverage
.github
```

---

## Docker Compose — Local Development

```yaml
# docker-compose.yml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=development
      - DATABASE_URL=postgresql://user:pass@db:5432/myapp
      - REDIS_URL=redis://cache:6379
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_started
    volumes:
      - ./src:/app/src  # Hot reload in development

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
      POSTGRES_DB: myapp
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U user"]
      interval: 5s
      timeout: 3s
      retries: 5

  cache:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  pgdata:
```

---

## Kubernetes — The Big Picture

```
What Kubernetes does:
  ✅ Auto-scales (add pods when CPU > 70%)
  ✅ Self-heals (restarts crashed containers)
  ✅ Rolling deployments (zero-downtime updates)
  ✅ Service discovery (pods find each other by name)
  ✅ Config management (ConfigMaps, Secrets)
  ✅ Load balancing (distributes traffic across pods)
```

### Kubernetes Architecture (MEMORISE THIS)

```
┌─────────────────────────────────────────────────────────┐
│ CONTROL PLANE (the brain)                               │
│  ┌────────────┐ ┌──────────┐ ┌──────────┐ ┌─────────┐  │
│  │ API Server │ │Scheduler │ │Controller│ │  etcd   │  │
│  │(all cmds   │ │(which    │ │Manager   │ │(cluster │  │
│  │ go here)   │ │ node?)   │ │(desired  │ │ state   │  │
│  │            │ │          │ │ = actual)│ │ store)  │  │
│  └────────────┘ └──────────┘ └──────────┘ └─────────┘  │
└─────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────┐  ┌─────────────────────┐
│ WORKER NODE 1       │  │ WORKER NODE 2       │
│  ┌───────────────┐  │  │  ┌───────────────┐  │
│  │Pod: api (x3)  │  │  │  │Pod: api (x3)  │  │
│  │  └─container  │  │  │  │  └─container  │  │
│  ├───────────────┤  │  │  ├───────────────┤  │
│  │Pod: worker(x2)│  │  │  │Pod: worker(x2)│  │
│  │  └─container  │  │  │  │  └─container  │  │
│  ├───────────────┤  │  │  ├───────────────┤  │
│  │ kubelet       │  │  │  │ kubelet       │  │
│  │ kube-proxy    │  │  │  │ kube-proxy    │  │
│  └───────────────┘  │  │  └───────────────┘  │
└─────────────────────┘  └─────────────────────┘
```

---

## Kubernetes Core Objects

### Pod — Smallest Deployable Unit

```yaml
# You rarely create pods directly. Use Deployments instead.
apiVersion: v1
kind: Pod
metadata:
  name: api-pod
spec:
  containers:
    - name: api
      image: myapp/api:1.2.3
      ports:
        - containerPort: 3000
      resources:
        requests:          # Minimum guaranteed
          cpu: "100m"      # 0.1 CPU cores
          memory: "128Mi"
        limits:            # Maximum allowed
          cpu: "500m"
          memory: "512Mi"
```

### Deployment — Manages Pod Replicas

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-deployment
spec:
  replicas: 3  # Always maintain 3 pods
  selector:
    matchLabels:
      app: api
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1        # Max 1 extra pod during update
      maxUnavailable: 0   # Zero downtime — never remove old until new is ready
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
        - name: api
          image: myapp/api:1.2.3
          ports:
            - containerPort: 3000
          resources:
            requests:
              cpu: "100m"
              memory: "128Mi"
            limits:
              cpu: "500m"
              memory: "512Mi"
          # Health checks — Kubernetes uses these to manage pods
          readinessProbe:
            httpGet:
              path: /health/ready
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /health/live
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 30
```

### Service — Internal Load Balancer

```yaml
apiVersion: v1
kind: Service
metadata:
  name: api-service
spec:
  selector:
    app: api  # Routes to all pods with label app=api
  ports:
    - port: 80         # The port other services use
      targetPort: 3000  # The pod's port
  type: ClusterIP      # Internal only (default)

# Other pods call: http://api-service/endpoint
# Kubernetes DNS resolves api-service → pod IPs with load balancing
```

### Service Types

| Type | Access | Use Case |
| --- | --- | --- |
| `ClusterIP` | Internal only | Service-to-service communication |
| `NodePort` | External via node IP:port | Testing, development |
| `LoadBalancer` | External via cloud LB | Production public APIs |
| `Ingress` | External via domain + path routing | Production (preferred) |

### ConfigMap & Secret

```yaml
# ConfigMap — non-sensitive configuration
apiVersion: v1
kind: ConfigMap
metadata:
  name: api-config
data:
  NODE_ENV: "production"
  LOG_LEVEL: "info"
  CACHE_TTL: "300"
---
# Secret — sensitive data (base64 encoded, use external-secrets in prod)
apiVersion: v1
kind: Secret
metadata:
  name: api-secrets
type: Opaque
data:
  DATABASE_URL: cG9zdGdyZXNxbDovL3VzZXI6cGFzc0BkYjo1NDMyL215YXBw  # base64
  JWT_SECRET: c3VwZXItc2VjcmV0LWtleQ==
```

### Ingress — Route External Traffic

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: api-ingress
  annotations:
    nginx.ingress.kubernetes.io/rate-limit: "100"
spec:
  tls:
    - hosts: [api.myapp.com]
      secretName: tls-secret
  rules:
    - host: api.myapp.com
      http:
        paths:
          - path: /api/v1
            pathType: Prefix
            backend:
              service:
                name: api-service
                port:
                  number: 80
          - path: /api/v2
            pathType: Prefix
            backend:
              service:
                name: api-v2-service
                port:
                  number: 80
```

---

## Auto-Scaling

### Horizontal Pod Autoscaler (HPA)

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-deployment
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70   # Scale up when CPU > 70%
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
```

---

## Health Checks in Node.js for K8s

```javascript
// /health/live — is the process alive?
app.get('/health/live', (req, res) => {
  res.status(200).json({ status: 'alive' });
});

// /health/ready — can it serve traffic?
app.get('/health/ready', async (req, res) => {
  try {
    await pool.query('SELECT 1');     // DB is connected
    await redis.ping();               // Redis is connected
    res.status(200).json({ status: 'ready' });
  } catch (err) {
    res.status(503).json({ status: 'not ready', error: err.message });
  }
});

// Why two endpoints?
// Liveness: If this fails → K8s RESTARTS the pod
// Readiness: If this fails → K8s STOPS sending traffic (but doesn't restart)
```

---

## Interview Scenarios

### "Why containers over VMs?"

> "**Containers share the host OS kernel**, so they're much smaller (MBs vs GBs) and start in seconds vs minutes. You can run 100+ containers per host vs ~10 VMs. For microservices, this means faster scaling, faster deployments, and consistent environments from dev to prod. VMs are still better when you need **strong isolation** (multi-tenant, different OS requirements)."

### "Walk me through a Kubernetes deployment."

> "A **Deployment** declares the desired state — image version, replica count, resource limits. When I push a new image, the Deployment uses a **rolling update** — it creates new pods with the new image, waits for readiness probes to pass, then terminates old pods. With `maxUnavailable: 0`, there's zero downtime. The **Service** load-balances across healthy pods. **HPA** auto-scales based on CPU/memory. If a pod crashes, the **controller manager** detects it and creates a replacement."

### "How do you decide resource limits?"

> "Start with **load testing** to find baseline. Set **requests** (guaranteed minimum) to the p50 usage — this is what the scheduler uses for placement. Set **limits** to the p99 peak — the ceiling. If requests are too low, pods get evicted under pressure. If limits are too high, you waste capacity. Monitor actual usage with Prometheus and adjust iteratively."

---

## Key Takeaways

1. **Containers** = consistent environment everywhere (dev=prod), lightweight, fast
2. **Multi-stage Dockerfile** = small images, no build tools in production
3. **Non-root user** in containers = reduced blast radius if compromised
4. **K8s Deployment** = replicas + rolling update + auto-restart
5. **Service** = internal DNS + load balancing between pods
6. **Readiness probe** = "can serve traffic?"; **Liveness probe** = "is process alive?"
7. **HPA** = auto-scale pods based on CPU/memory (or custom metrics)
8. **Resource requests** = guaranteed minimum; **limits** = maximum ceiling
