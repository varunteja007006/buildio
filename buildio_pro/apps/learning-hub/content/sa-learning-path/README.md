# Solution Architect Learning Path

> Tailored for a 12-year Node.js engineer refreshing core concepts before diving into NFRs & Google Cloud.

---

## Learning Philosophy

You already *know* Node.js. This curriculum uses that knowledge as the lens to understand **why** architectural decisions are made — not just what they are.

---

## Curriculum Map

```
Phase 1 → Fundamentals (System Design Thinking)
Phase 2 → Networking & Communication
Phase 3 → Authentication & Security
Phase 4 → Data & Storage Patterns
Phase 5 → Architecture Patterns
Phase 6 → Hands-On Node.js App (with PostgreSQL)
Phase 7 → Cheatsheets & Interview Prep
Phase 8 → NFRs & Observability
Phase 9 → Pre-Cloud Essentials
```

---

## Modules

### Phase 1 — Fundamentals

| # | Topic | File |
| --- | --- | --- |
| 1.1 | System Design Basics & Thinking | [01-fundamentals/01-system-design-basics.md](/sa-learning-path/01-fundamentals/01-system-design-basics) |
| 1.2 | CAP Theorem (with Node.js context) | [01-fundamentals/02-cap-theorem.md](/sa-learning-path/01-fundamentals/02-cap-theorem) |
| 1.3 | Scalability — Vertical vs Horizontal | [01-fundamentals/03-scalability.md](/sa-learning-path/01-fundamentals/03-scalability) |
| 1.4 | ACID vs BASE | [01-fundamentals/04-acid-vs-base.md](/sa-learning-path/01-fundamentals/04-acid-vs-base) |

### Phase 2 — Networking & Communication

| # | Topic | File |
| --- | --- | --- |
| 2.0 | How a Request Works — DNS → TCP → TLS → HTTP | [02-networking/00-how-a-request-works.md](/sa-learning-path/02-networking/00-how-a-request-works) |
| 2.1 | HTTP/HTTPS Deep Dive | [02-networking/01-http-https.md](/sa-learning-path/02-networking/01-http-https) |
| 2.2 | Request Types: REST, GraphQL, gRPC, WebSocket | [02-networking/02-request-types.md](/sa-learning-path/02-networking/02-request-types) |
| 2.3 | API Design Principles | [02-networking/03-api-design.md](/sa-learning-path/02-networking/03-api-design) |
| 2.4 | DNS, CDN, Load Balancing | [02-networking/04-dns-cdn-lb.md](/sa-learning-path/02-networking/04-dns-cdn-lb) |
| 2.5 | Proxy vs Reverse Proxy (NGINX, API Gateway, Service Mesh) | [02-networking/05-proxy-reverse-proxy.md](/sa-learning-path/02-networking/05-proxy-reverse-proxy) |
| 2.6 | Handling Downtime & Request Resilience | [02-networking/06-handling-downtime.md](/sa-learning-path/02-networking/06-handling-downtime) |

### Phase 3 — Authentication & Security

| # | Topic | File |
| --- | --- | --- |
| 3.1 | Auth Overview — All Types Compared | [03-authentication/01-auth-overview.md](/sa-learning-path/03-authentication/01-auth-overview) |
| 3.2 | Session-based Auth (Cookies) | [03-authentication/02-session-auth.md](/sa-learning-path/03-authentication/02-session-auth) |
| 3.3 | JWT & Token-based Auth | [03-authentication/03-jwt-tokens.md](/sa-learning-path/03-authentication/03-jwt-tokens) |
| 3.4 | OAuth 2.0 & OpenID Connect | [03-authentication/04-oauth2-oidc.md](/sa-learning-path/03-authentication/04-oauth2-oidc) |
| 3.5 | API Keys, mTLS, SAML | [03-authentication/05-apikeys-mtls-saml.md](/sa-learning-path/03-authentication/05-apikeys-mtls-saml) |

### Phase 4 — Data & Storage Patterns

| # | Topic | File |
| --- | --- | --- |
| 4.1 | SQL vs NoSQL — When to use what | [04-data-patterns/01-sql-vs-nosql.md](/sa-learning-path/04-data-patterns/01-sql-vs-nosql) |
| 4.2 | Caching Strategies | [04-data-patterns/02-caching.md](/sa-learning-path/04-data-patterns/02-caching) |
| 4.3 | Message Queues & Event Streaming | [04-data-patterns/03-message-queues.md](/sa-learning-path/04-data-patterns/03-message-queues) |
| 4.4 | Database Design Patterns | [04-data-patterns/04-db-design-patterns.md](/sa-learning-path/04-data-patterns/04-db-design-patterns) |

### Phase 5 — Architecture Patterns

| # | Topic | File |
| --- | --- | --- |
| 5.1 | Monolith vs Microservices vs Modular Monolith | [05-architecture-patterns/01-monolith-vs-microservices.md](/sa-learning-path/05-architecture-patterns/01-monolith-vs-microservices) |
| 5.2 | Event-Driven Architecture | [05-architecture-patterns/02-event-driven.md](/sa-learning-path/05-architecture-patterns/02-event-driven) |
| 5.3 | CQRS & Event Sourcing | [05-architecture-patterns/03-cqrs-event-sourcing.md](/sa-learning-path/05-architecture-patterns/03-cqrs-event-sourcing) |
| 5.4 | Resilience Patterns (Circuit Breaker, Retry, Saga) | [05-architecture-patterns/04-resilience-patterns.md](/sa-learning-path/05-architecture-patterns/04-resilience-patterns) |

### Phase 6 — Hands-On

| # | Topic | File |
| --- | --- | --- |
| 6.1 | Node.js + PostgreSQL App (Auth, REST, Patterns) | `06-hands-on/nodejs-app/README.md` |

### Phase 7 — Cheatsheets

| # | Topic | File |
| --- | --- | --- |
| 7.1 | System Design Interview Checklist | [07-cheatsheets/system-design-checklist.md](/sa-learning-path/07-cheatsheets/system-design-checklist) |
| 7.2 | SA Core Concepts Quick Reference | [07-cheatsheets/sa-quick-reference.md](/sa-learning-path/07-cheatsheets/sa-quick-reference) |

### Phase 8 — NFRs & Observability

| # | Topic | File |
| --- | --- | --- |
| 8.1 | Non-Functional Requirements Framework | [08-nfrs-observability/01-nfr-framework.md](/sa-learning-path/08-nfrs-observability/01-nfr-framework) |
| 8.2 | Performance Design & Latency Budgets | [08-nfrs-observability/02-performance-design.md](/sa-learning-path/08-nfrs-observability/02-performance-design) |
| 8.3 | Availability, Reliability & Disaster Recovery | [08-nfrs-observability/03-availability-reliability.md](/sa-learning-path/08-nfrs-observability/03-availability-reliability) |
| 8.4 | Observability — Logs, Metrics, Traces | [08-nfrs-observability/04-observability.md](/sa-learning-path/08-nfrs-observability/04-observability) |
| 8.5 | Security Architecture (OWASP, STRIDE, Zero Trust) | [08-nfrs-observability/05-security-architecture.md](/sa-learning-path/08-nfrs-observability/05-security-architecture) |

### Phase 9 — Pre-Cloud Essentials

| # | Topic | File |
| --- | --- | --- |
| 9.1 | Containers & Kubernetes | [09-pre-cloud-essentials/01-containers-kubernetes.md](/sa-learning-path/09-pre-cloud-essentials/01-containers-kubernetes) |
| 9.2 | API Gateway & Service Mesh | [09-pre-cloud-essentials/02-api-gateway-service-mesh.md](/sa-learning-path/09-pre-cloud-essentials/02-api-gateway-service-mesh) |
| 9.3 | CI/CD & Deployment Strategies | [09-pre-cloud-essentials/03-cicd-for-architects.md](/sa-learning-path/09-pre-cloud-essentials/03-cicd-for-architects) |
| 9.4 | Architecture Decision Records (ADRs) | [09-pre-cloud-essentials/04-adr-documentation.md](/sa-learning-path/09-pre-cloud-essentials/04-adr-documentation) |

---

## How to Use This Workspace

1. **Start with Phase 1** — It reframes how you think, not what you code.
2. **Each module** has concepts + Node.js code examples side by side.
3. **Phase 6** is the practical app — all the concepts above applied in one working project.
4. **Phase 7** is your quick-access revision kit.
5. **Phase 8** covers NFRs & observability — essential for SA interviews.
6. **Phase 9** bridges the gap to cloud — containers, CI/CD, and documentation skills.

> Every file includes **interview one-liners**, **"what to say" scenarios**, and **key takeaways** designed to stick under pressure.

> Next up → [Start with System Design Basics](/sa-learning-path/01-fundamentals/01-system-design-basics)
