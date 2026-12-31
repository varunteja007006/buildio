# Proxy vs Reverse Proxy

> Two completely different things that share a confusing name. Understanding both is essential for system design interviews and real architecture.

---

## First: What Is a Proxy?

A **proxy** sits BETWEEN the client and the internet. It acts on behalf of the CLIENT.

```
WITHOUT proxy:
  Your Laptop ─────────────────────────────► api.example.com

WITH forward proxy:
  Your Laptop ──► Proxy Server ────────────► api.example.com
                  (acts as you)
```

**The server sees the proxy's IP, not yours.**

---

## Forward Proxy (Usually just called "Proxy")

```
┌─────────────────────────────────────────────────────────────┐
│  CORPORATE NETWORK                                           │
│                                                              │
│  Employee 1 ─┐                                              │
│  Employee 2 ─┼──► Forward Proxy ──► Internet (filtered)     │
│  Employee 3 ─┘                                              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### What a Forward Proxy Does

| Use Case | How |
| --- | --- |
| **Content filtering** | Block social media, adult sites in corporate networks |
| **Anonymity** | Server can't see the real client IP (VPNs work like this) |
| **Bypass geo-restrictions** | Proxy in another country for you |
| **Caching** | Corporate proxy caches npm packages, docker images (saves bandwidth) |
| **Logging & auditing** | See exactly which sites employees visit |
| **Access control** | Only allow certain domains |

### Node.js as a Forward Proxy (Concept)

```javascript
const http = require('http');
const { URL } = require('url');

// Very simple forward proxy — DO NOT use in production
// This illustrates the concept only
const server = http.createServer((clientReq, clientRes) => {
  const targetUrl = new URL(clientReq.url);

  console.log(`Proxying: ${clientReq.method} ${targetUrl.href}`);

  // Forward the request to the actual target
  const proxyReq = http.request({
    hostname: targetUrl.hostname,
    port: targetUrl.port || 80,
    path: targetUrl.pathname + targetUrl.search,
    method: clientReq.method,
    headers: {
      ...clientReq.headers,
      host: targetUrl.hostname,  // Replace host header
    },
  }, (proxyRes) => {
    // Stream response back to client
    clientRes.writeHead(proxyRes.statusCode, proxyRes.headers);
    proxyRes.pipe(clientRes);
  });

  clientReq.pipe(proxyReq);
});

server.listen(8080, () => {
  console.log('Forward proxy on port 8080');
});
```

---

## Reverse Proxy

A **reverse proxy** sits in FRONT of your servers. It acts on behalf of the SERVER.

```
WITHOUT reverse proxy:
  Client ───────────────────────────────► Your Node.js App :3000

WITH reverse proxy:
  Client ──► Reverse Proxy :443 ────────► Your Node.js App :3000
             (looks like your server)     (hidden from internet)
```

**The client sees the proxy, not your actual server. The proxy's IP is your public IP.**

```
┌──────────────────────────────────────────────────────────────┐
│  YOUR INFRASTRUCTURE                                          │
│                                                               │
│                      ┌──► App Server 1 :3000                 │
│                      │                                        │
│  Internet ──► NGINX ─┼──► App Server 2 :3000                 │
│              (Reverse │                                        │
│               Proxy)  └──► App Server 3 :3000                 │
│                                                               │
│  Clients only see NGINX. App servers are NOT directly exposed │
└──────────────────────────────────────────────────────────────┘
```

### What a Reverse Proxy Does

| Capability | Detail |
| --- | --- |
| **SSL Termination** | Handles TLS — your app receives plain HTTP internally |
| **Load Balancing** | Spreads requests across multiple app instances |
| **Request Routing** | `/api/` → backend, `/` → frontend, `/images/` → CDN |
| **Caching** | Cache static assets or API responses at the proxy level |
| **Compression** | gzip/brotli compression before sending to client |
| **Security** | Rate limiting, IP blocking, WAF, hide internal structure |
| **Health Checks** | Remove unhealthy backends from rotation automatically |
| **Buffering** | Buffer slow client uploads so app isn't blocked |
| **Logging** | Centralised access logs |

---

## NGINX as a Reverse Proxy (The Industry Standard)

NGINX config is the thing you'll see everywhere:

```nginx
# /etc/nginx/nginx.conf

events {}

http {
  # Define your backend servers (upstream = your app servers)
  upstream nodejs_app {
    least_conn;                     # Load balancing: send to server with fewest connections
    server 127.0.0.1:3000;          # App instance 1
    server 127.0.0.1:3001;          # App instance 2
    server 127.0.0.1:3002;          # App instance 3

    keepalive 32;                   # Keep 32 connections to backend warm
  }

  # Redirect all HTTP to HTTPS
  server {
    listen 80;
    server_name api.example.com;
    return 301 https://$host$request_uri;
  }

  # Main HTTPS server
  server {
    listen 443 ssl http2;
    server_name api.example.com;

    # SSL / TLS termination happens HERE
    ssl_certificate     /etc/ssl/example.com.crt;
    ssl_certificate_key /etc/ssl/example.com.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # Security headers added by proxy (not app)
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=100r/s;
    limit_req zone=api burst=50 nodelay;

    # Main proxy pass
    location / {
      proxy_pass http://nodejs_app;   # Forward to upstream

      # Tell the app who the real client is
      proxy_set_header X-Real-IP        $remote_addr;
      proxy_set_header X-Forwarded-For  $proxy_add_x_forwarded_for;
      proxy_set_header X-Forwarded-Proto $scheme;
      proxy_set_header Host             $host;

      # Timeouts
      proxy_connect_timeout  5s;
      proxy_read_timeout     60s;
      proxy_send_timeout     60s;
    }

    # Static assets served directly by NGINX (never hits Node.js)
    location /static/ {
      root /var/www;
      expires 1y;
      add_header Cache-Control "public, immutable";
    }
  }
}
```

### Why Node.js Needs `trust proxy`

When behind NGINX, the client IP in `req.ip` would be the NGINX server's IP (127.0.0.1), not the real user IP. You need:

```javascript
// In Express — tells Express to trust the X-Forwarded-For header
// set by NGINX
app.set('trust proxy', 1);

// Now req.ip gives you the real client IP
app.get('/info', (req, res) => {
  console.log(req.ip);  // Real user IP (from X-Forwarded-For)
  res.json({ yourIp: req.ip });
});
```

> **Security**: Only set `trust proxy` if you're actually behind a proxy. Without a proxy, users can spoof `X-Forwarded-For` to bypass IP-based rate limiting.

---

## Load Balancing Algorithms (Inside the Reverse Proxy)

```
                   ┌──► Server A (handling 5 requests)
Client Requests ──►│
   via Proxy        ├──► Server B (handling 2 requests)
                   └──► Server C (handling 8 requests)
```

| Algorithm | How It Works | Best For |
| --- | --- | --- |
| **Round Robin** | 1→A, 2→B, 3→C, 4→A... | Equal capacity servers, similar request cost |
| **Least Connections** | Always pick server with fewest active requests | Variable request duration (long-polling, uploads) |
| **IP Hash** | `hash(clientIP) % serverCount` | Need same user to hit same server (session stickiness) |
| **Weighted Round Robin** | Server A gets 3x traffic, B gets 1x | Different server capacities |
| **Least Response Time** | Send to fastest server | Heterogeneous servers |
| **Random** | Pick any server randomly | Simple, surprisingly effective |

```nginx
upstream backend {
  # Round Robin (default — no directive needed)
  server 10.0.0.1:3000;
  server 10.0.0.2:3000;

  # OR: Least Connections
  least_conn;

  # OR: IP Hash (sticky sessions)
  ip_hash;

  # OR: Weighted (server A gets 3x traffic)
  server 10.0.0.1:3000 weight=3;
  server 10.0.0.2:3000 weight=1;
}
```

---

## Health Checks — Making Load Balancing Reliable

```nginx
upstream backend {
  server 10.0.0.1:3000;
  server 10.0.0.2:3000;
  server 10.0.0.3:3000 backup;   # Only used if others fail

  # Mark a server down after 3 failures
  # Stop sending for 30 seconds, then retry
}
```

In your Node.js app, you must have a health endpoint:

```javascript
// src/routes/health.js
router.get('/health/ready', async (req, res) => {
  try {
    // Check DB connection
    await pool.query('SELECT 1');

    // Check Redis
    await redis.ping();

    res.status(200).json({ status: 'ready' });
  } catch (err) {
    // Return 503 — NGINX will stop sending traffic here
    res.status(503).json({ status: 'not ready', error: err.message });
  }
});
```

NGINX health check config:

```nginx
upstream backend {
  server 10.0.0.1:3000;
  server 10.0.0.2:3000;

  # Active health checks (NGINX Plus / paid feature)
  # healthcheck interval=5s fails=3 passes=2 uri=/health/ready;
}

# For open-source NGINX, use passive health checks:
server {
  location / {
    proxy_pass http://backend;

    # After 3 failures, pause this server for 30s
    proxy_next_upstream error timeout http_500 http_502 http_503;
    proxy_next_upstream_tries 2;
  }
}
```

---

## API Gateway — A Smarter Reverse Proxy

An API Gateway is a reverse proxy with **extra features** specifically for APIs:

```
                                    ┌──► User Service
                                    │
Client ──► API Gateway ─────────────┼──► Product Service
                                    │
                                    └──► Order Service
```

| Feature | NGINX (Basic) | API Gateway |
| --- | --- | --- |
| SSL termination | ✅ | ✅ |
| Load balancing | ✅ | ✅ |
| Rate limiting | ✅ basic | ✅ Advanced (per user, per plan) |
| Authentication | ❌ | ✅ (JWT, OAuth validation) |
| Request transformation | ❌ | ✅ (rewrite, add headers, modify body) |
| Analytics/metrics | ❌ | ✅ |
| API versioning | Manual | ✅ |
| Circuit breaker | ❌ | ✅ |

Popular choices:

- **Kong** (open source, very popular)
- **AWS API Gateway** (managed, pay per request)
- **NGINX Plus** (paid NGINX)
- **Traefik** (Kubernetes-native)
- **Envoy** (Istio's proxy, service mesh)

---

## Service Mesh — Reverse Proxies for Microservices

In microservices, every service talks to other services. A **service mesh** puts a sidecar proxy next to every service:

```
┌─────────────────────────────────────────────────────────┐
│ Service A                                                │
│  ┌─────────┐      ┌─────────────┐                       │
│  │  App    │◄────►│  Envoy      │─────────────────────► │
│  │ (Node)  │      │  Sidecar    │                       │
│  └─────────┘      └─────────────┘                       │
└─────────────────────────────────────────────────────────┘
                                                          │
                            ┌─────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────┐
│ Service B                                                │
│  ┌─────────────┐    ┌─────────┐                         │
│  │  Envoy      │◄──►│  App    │                         │
│  │  Sidecar    │    │ (Node)  │                         │
│  └─────────────┘    └─────────┘                         │
└─────────────────────────────────────────────────────────┘
```

The sidecar handles: mTLS (encryption), retries, circuit breaking, metrics — so the app code doesn't need to.

---

## In Node.js: Building a Simple Reverse Proxy

```javascript
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();

// Route /api/* requests to User Service
app.use('/api/users', createProxyMiddleware({
  target: 'http://user-service:3001',
  changeOrigin: true,
  pathRewrite: { '^/api/users': '/users' },
  on: {
    error: (err, req, res) => {
      res.status(502).json({ error: 'User service unavailable' });
    },
  },
}));

// Route /api/products/* to Product Service
app.use('/api/products', createProxyMiddleware({
  target: 'http://product-service:3002',
  changeOrigin: true,
  pathRewrite: { '^/api/products': '/products' },
}));

app.listen(3000, () => {
  console.log('API Gateway on port 3000');
});
```

---

## Comparison: Forward vs Reverse Proxy

```
FORWARD PROXY                    REVERSE PROXY
─────────────────────────────────────────────────────
Client-side                      Server-side
Clients know about it            Clients don't know about it
Hides CLIENT from server         Hides SERVERS from clients
Used by: VPNs, content           Used by: NGINX, CDNs,
  filters, corporate IT            load balancers, API gateways
Server sees proxy's IP           Client sees proxy's IP
Example: Squid proxy             Example: NGINX, Cloudflare
```

---

## Real Architecture: What a Production Setup Looks Like

```
Internet
   │
   ▼
Cloudflare (CDN + DDoS protection + WAF)
   │
   ▼
Load Balancer (AWS ALB / GCP Cloud Load Balancer)
[Checks health, terminates SSL, distributes traffic]
   │
   ├──► NGINX Pod 1 (optional second layer proxy)
   ├──► NGINX Pod 2
   └──► NGINX Pod 3
         │
         ├──► Node.js App Pod 1 :3000
         ├──► Node.js App Pod 2 :3000
         └──► Node.js App Pod 3 :3000
                  │
                  ├──► PostgreSQL Primary (writes)
                  ├──► PostgreSQL Replica (reads)
                  └──► Redis Cluster (cache)
```

Each layer adds:

- Resilience (if NGINX pod 1 dies, request goes to pod 2)
- Security (DDoS at Cloudflare, WAF blocks attacks before they hit your code)
- Performance (CDN caches static assets at edge, near users)

---

## Key Takeaways for Architects

1. **Forward proxy** = client-side, server doesn't see your IP (VPN, corporate filtering)
2. **Reverse proxy** = server-side, client doesn't see your servers (NGINX, CDN, load balancer)
3. **Never expose Node.js directly to the internet** — always put NGINX/LB in front
4. **SSL terminates at the proxy** — your Node.js app receives plain HTTP internally
5. **Set `trust proxy` in Express** when behind NGINX, to get real client IPs
6. **Health checks are mandatory** — without them, load balancer sends traffic to dead servers
7. **API Gateway = reverse proxy with authentication, rate limiting, analytics built in**
8. **Service mesh = sidecar proxy per service** — handles cross-service concerns so your code doesn't have to
