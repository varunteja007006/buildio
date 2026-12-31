# Non-Functional Requirements (NFR) Framework

> **Interview one-liner**: "Functional requirements define WHAT the system does. Non-functional requirements define HOW WELL it does it — performance, availability, scalability, security, cost."

---

## The NFR Categories (MEMORISE THESE 8)

| NFR | Question It Answers | Example Target |
| --- | --- | --- |
| **Performance** | How fast? | p99 latency < 200ms |
| **Availability** | How often is it up? | 99.95% uptime |
| **Scalability** | How much load? | 10,000 concurrent users |
| **Reliability** | Does it lose data? | Zero data loss, RPO = 0 |
| **Security** | Is it safe? | SOC2 compliant, encrypted at rest |
| **Maintainability** | Can we change it? | Deploy in < 30 min, rollback in < 5 |
| **Observability** | Can we see what's happening? | < 5 min to detect issues |
| **Cost** | How much does it cost to run? | < $5,000/month infrastructure |

---

## How to Define NFRs (The SA Skill)

### BAD NFR (vague):

```
"The system should be fast"
"High availability is required"
"Must be secure"
```

### GOOD NFR (specific, measurable):

```
Performance:
  - API response time: p50 < 50ms, p95 < 150ms, p99 < 300ms
  - Page load time: < 2 seconds on 3G networks
  - Database query time: < 20ms for indexed queries

Availability:
  - 99.95% uptime (21.9 minutes downtime/month allowed)
  - Planned maintenance window: Sunday 2-4 AM UTC

Scalability:
  - Support 10,000 concurrent users at launch
  - Scale to 100,000 within 6 months
  - Handle 5,000 orders per minute during peak

Reliability:
  - RPO (Recovery Point Objective): 5 minutes (max data loss)
  - RTO (Recovery Time Objective): 15 minutes (max downtime)
  - Zero data loss for financial transactions

Security:
  - All data encrypted at rest (AES-256) and in transit (TLS 1.3)
  - SOC2 Type II compliance
  - GDPR compliant data handling
```

---

## The NFR Conversation Template (Interview Gold)

When designing a system, ask these BEFORE writing code:

```
1. PERFORMANCE
   "What's the acceptable response time?"
   "How many requests per second at peak?"
   "Are there batch processing needs?"

2. AVAILABILITY
   "What uptime is required? (99.9%? 99.99%?)"
   "Is 24/7 operation required?"
   "Is there a maintenance window?"

3. SCALABILITY
   "How many users today? In 1 year? In 3 years?"
   "What are peak traffic patterns? (Black Friday, lunch hour)"
   "Read-heavy or write-heavy?"

4. RELIABILITY
   "What happens if we lose data? (RPO)"
   "How quickly must we recover? (RTO)"
   "Is idempotency required?"

5. SECURITY
   "What compliance frameworks? (SOC2, HIPAA, PCI-DSS, GDPR)"
   "Who should have access to what?"
   "What data is sensitive?"

6. COST
   "What's the infrastructure budget?"
   "Build vs buy decisions?"
   "Is serverless an option to reduce cost?"
```

**Interview line**: "Before designing any architecture, I'd establish NFRs with stakeholders. A 99.9% availability requirement leads to a completely different architecture than 99.99% — the cost and complexity increase exponentially."

---

## The Availability Math (MEMORISE THIS)

| SLA | Downtime/Year | Downtime/Month | Architecture Required |
| --- | --- | --- | --- |
| 99% | 3.65 days | 7.3 hours | Single server, manual recovery |
| 99.9% | 8.76 hours | 43.8 minutes | Load balancer + 2 instances |
| 99.95% | 4.38 hours | 21.9 minutes | Multi-AZ, auto-failover |
| 99.99% | 52.6 minutes | 4.38 minutes | Multi-region, auto-everything |
| 99.999% | 5.26 minutes | 26 seconds | Active-active multi-region |

```
99.9% → $1,000/month → 2 servers, 1 LB
99.99% → $10,000/month → Multi-AZ, RDS multi-AZ, auto-scaling
99.999% → $100,000/month → Multi-region, global load balancer, full redundancy

Each additional "9" ≈ 10x cost increase
```

---

## Quantifying Trade-offs — The SA Superpower

### Example: "Should we add caching?"

```
WITHOUT cache:
  - DB handles all reads: 5,000 queries/sec × 20ms = 100 seconds of DB time/sec
  - DB cost: $500/month (powerful instance needed)
  - Response time: p50 = 25ms, p99 = 150ms

WITH Redis cache (95% hit rate):
  - DB handles: 250 queries/sec (95% served by cache)
  - Redis cost: $50/month
  - DB cost: $200/month (smaller instance)
  - Response time: p50 = 3ms, p99 = 30ms

Decision: Adding cache costs $50/month but saves $300/month on DB
          AND improves p99 from 150ms to 30ms. Easy YES.
```

---

## Interview Scenarios

### "Design a system for an e-commerce company"

> First I'd establish NFRs: "How many daily orders? What's the acceptable checkout response time? What uptime SLA do we commit to? Any compliance requirements (PCI-DSS for payments)? Expected growth?" Based on answers:  
> - 99.95% availability → Multi-AZ deployment, auto-failover DB  
> - p99 < 500ms checkout → Redis caching, CDN for assets, DB indexing  
> - PCI-DSS → Payment tokenization, encrypt card data, audit logs  
> - 10x growth in 1 year → Horizontal auto-scaling, message queues for async

### "The business says they need 99.999% uptime"

> "I'd explain the cost implications: 99.999% means less than 5 minutes downtime per year. That requires active-active multi-region, global load balancing, and zero-downtime deployments. The infrastructure cost is roughly 10-50x compared to 99.9%. I'd ask: 'What's the cost of downtime per minute?' If it's $100K/minute (stock exchange), then 99.999% is justified. If it's $50/minute (internal tool), 99.9% is the right choice."

---

## Key Takeaways

1. **NFRs first, architecture second** — NFRs DRIVE the architecture decisions
2. **Make NFRs measurable** — "fast" is meaningless, "p99 < 200ms" is actionable
3. **Each '9' of availability ≈ 10x cost** — push back when 99.99% isn't needed
4. **Quantify trade-offs** — always compare cost vs benefit with numbers
5. **Ask the business** — SAs translate business needs into technical requirements
