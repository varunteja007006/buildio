# CI/CD for Architects — Deployment Strategies & Pipelines

> **Interview one-liner**: "CI ensures every commit is buildable and testable. CD ensures every build can be deployed safely. The architect's job is choosing the right deployment strategy — blue-green for safety, canary for risk reduction, rolling for efficiency."

---

## CI/CD Pipeline — The Full Picture

```
Developer pushes code
    │
    ▼
┌──────────────────────────── CI ────────────────────────────┐
│ 1. Lint & Format Check                                     │
│ 2. Unit Tests (fast, isolated)                             │
│ 3. Integration Tests (DB, Redis, APIs)                     │
│ 4. Security Scan (SAST: Snyk, SonarQube)                  │
│ 5. Build Docker Image                                      │
│ 6. Push to Container Registry                              │
└────────────────────────────────────────────────────────────┘
    │
    ▼
┌──────────────────────────── CD ────────────────────────────┐
│ 7. Deploy to Staging (auto)                                │
│ 8. Run Smoke Tests & E2E Tests                             │
│ 9. Manual Approval Gate (for production)                   │
│ 10. Deploy to Production (strategy: blue-green/canary)     │
│ 11. Post-deploy Health Check & Monitoring                  │
│ 12. Auto-rollback if error rate spikes                     │
└────────────────────────────────────────────────────────────┘
```

---

## Deployment Strategies (MEMORISE ALL 4)

### 1. Rolling Update (Default in Kubernetes)

```
Time 0: [v1] [v1] [v1] [v1]    ← All running v1
Time 1: [v2] [v1] [v1] [v1]    ← Replace 1 at a time
Time 2: [v2] [v2] [v1] [v1]
Time 3: [v2] [v2] [v2] [v1]
Time 4: [v2] [v2] [v2] [v2]    ← All running v2

✅ No extra infrastructure needed
✅ Gradual — easy on resources
❌ Mixed versions running simultaneously (API compatibility!)
❌ Slow rollback (roll forward another version)
```

### 2. Blue-Green Deployment

```
BLUE (current v1) ← Load balancer sending 100% traffic
GREEN (new v2)    ← Idle, waiting

Step 1: Deploy v2 to GREEN environment
Step 2: Run smoke tests on GREEN
Step 3: Switch load balancer: GREEN gets 100% traffic
Step 4: BLUE becomes idle (keep for quick rollback)

If v2 has issues → switch load balancer back to BLUE (instant rollback!)

✅ Instant rollback (just switch the LB)
✅ Zero downtime, zero mixed versions
❌ 2x infrastructure cost (both environments running)
❌ Database migrations need careful planning (both versions use same DB)
```

### 3. Canary Deployment

```
Step 1: [v1][v1][v1][v1][v1]  100% v1
Step 2: [v2][v1][v1][v1][v1]   5% → v2 (canary), 95% → v1
Step 3: Monitor error rate, latency, business metrics
Step 4: [v2][v2][v1][v1][v1]  20% → v2 (if metrics look good)
Step 5: [v2][v2][v2][v2][v2] 100% → v2 (fully rolled out)

If canary metrics are bad → remove canary pod, 100% stays on v1

✅ Lowest risk — real traffic validates before full rollout
✅ Can catch issues that staging missed
❌ More complex setup (traffic splitting, metric monitoring)
❌ Need automated metric comparison
```

### 4. Feature Flags (Deploy ≠ Release)

```
Code is deployed to ALL users, but new feature is hidden behind a flag.

const isOrderV2Enabled = featureFlags.isEnabled('order-v2', {
  userId: req.user.id,
  tier: req.user.tier,
});

if (isOrderV2Enabled) {
  return handleOrderV2(req, res);  // New code path
} else {
  return handleOrderV1(req, res);  // Old code path
}

✅ Deploy code anytime, release feature when ready
✅ Target specific users (beta users, internal, 1% of traffic)
✅ Instant "rollback" — just toggle the flag
❌ Tech debt if flags aren't cleaned up
❌ Increased code complexity (two paths)
```

### Strategy Decision Matrix

| Strategy | Downtime | Rollback Speed | Cost | Risk | Best For |
| --- | --- | --- | --- | --- | --- |
| **Rolling** | None | Slow (re-deploy) | Low | Medium | Default, stateless services |
| **Blue-Green** | None | Instant (switch LB) | High (2x) | Low | Critical services, databases |
| **Canary** | None | Fast (remove canary) | Medium | Lowest | User-facing services, high traffic |
| **Feature Flag** | None | Instant (toggle) | Low | Lowest | New features, A/B testing |

---

## GitHub Actions — CI Pipeline Example

```yaml
# .github/workflows/ci.yml
name: CI Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_USER: test
          POSTGRES_PASSWORD: test
          POSTGRES_DB: testdb
        ports: ['5432:5432']
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
      redis:
        image: redis:7-alpine
        ports: ['6379:6379']

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - run: npm ci

      - name: Lint
        run: npm run lint

      - name: Unit Tests
        run: npm test -- --coverage

      - name: Integration Tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://test:test@localhost:5432/testdb
          REDIS_URL: redis://localhost:6379

  security:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Security Audit
        run: npm audit --audit-level=high
      - name: SAST Scan
        uses: snyk/actions/node@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}

  build:
    needs: [test, security]
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Build Docker Image
        run: docker build -t myapp/api:${{ github.sha }} .

      - name: Push to Registry
        run: |
          echo "${{ secrets.DOCKER_PASSWORD }}" | docker login -u "${{ secrets.DOCKER_USERNAME }}" --password-stdin
          docker push myapp/api:${{ github.sha }}
```

---

## GitOps — Infrastructure as Code, Git as Source of Truth

```
Traditional CD:                    GitOps:
  CI builds image                   CI builds image
  CI pushes to registry             CI pushes to registry
  CI triggers deploy                CI updates manifest in Git
  (CI has cluster access!)          ArgoCD detects change
                                    ArgoCD pulls & deploys
                                    (Only ArgoCD has cluster access)

GitOps benefits:
  ✅ Git history = deployment history
  ✅ PR-based deployments (review infra changes)
  ✅ Auto-sync: cluster always matches Git
  ✅ CI system never needs cluster credentials
```

### ArgoCD Example

```yaml
# argocd-application.yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: api-service
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/myorg/k8s-manifests
    targetRevision: main
    path: production/api-service
  destination:
    server: https://kubernetes.default.svc
    namespace: production
  syncPolicy:
    automated:
      prune: true       # Remove resources deleted from Git
      selfHeal: true    # Revert manual cluster changes
    syncOptions:
      - CreateNamespace=true
```

---

## Database Migrations in CI/CD

```
The HARD PROBLEM:
  Blue-Green means BOTH v1 and v2 access the SAME database.
  → Migration must be backward-compatible!

Expand-Contract Pattern:
  Phase 1 (Expand): Add new column, keep old column working
  Phase 2 (Deploy): New code writes to BOTH columns
  Phase 3 (Migrate): Backfill old data into new column
  Phase 4 (Contract): Remove old column (after all services use new column)
```

```javascript
// Migration: rename "email" to "contact_email"
// DON'T: ALTER TABLE users RENAME COLUMN email TO contact_email;
//        → v1 code breaks immediately!

// DO: Expand-Contract (safe for blue-green / canary)
// Step 1: Add new column
await pool.query('ALTER TABLE users ADD COLUMN contact_email VARCHAR(255)');

// Step 2: Write to both (in application code)
await pool.query(
  'UPDATE users SET email = $1, contact_email = $1 WHERE id = $2',
  [email, userId]
);

// Step 3: Backfill (one-time script)
await pool.query('UPDATE users SET contact_email = email WHERE contact_email IS NULL');

// Step 4: After all services use contact_email, drop old column
await pool.query('ALTER TABLE users DROP COLUMN email');
```

---

## Environment Strategy

```
┌─────────┐    ┌─────────┐    ┌──────────┐    ┌────────────┐
│   Dev   │ →  │   QA    │ →  │ Staging  │ →  │ Production │
│         │    │         │    │          │    │            │
│Auto     │    │Auto     │    │Auto      │    │Manual gate │
│deploy   │    │deploy   │    │deploy    │    │or canary   │
│on push  │    │on merge │    │on tag    │    │            │
│         │    │         │    │          │    │            │
│Mocks OK │    │Test DBs │    │Prod-like │    │Real data   │
│Dev data │    │Seed data│    │Copy of   │    │Real traffic│
│         │    │         │    │prod data │    │            │
└─────────┘    └─────────┘    └──────────┘    └────────────┘

Key rules:
  ✅ Staging should mirror Production (same infra, same config)
  ✅ Feature branches deploy to Dev automatically
  ✅ main branch deploys to Staging automatically
  ✅ Production requires manual approval OR automated canary
  ✅ Every environment has its own secrets (never share!)
```

---

## Interview Scenarios

### "How would you set up CI/CD for microservices?"

> "Each service has its **own pipeline** — independent build, test, deploy. CI runs lint, unit tests, integration tests with containerised dependencies (Postgres, Redis in Docker), then a security scan. On merge to main, the image is built with the Git SHA as the tag and pushed to a registry. For CD, I'd use **GitOps with ArgoCD** — CI updates the Kubernetes manifest in a config repo, and ArgoCD auto-syncs to the cluster. **Canary deployment** for user-facing services, **rolling updates** for internal services."

### "How do you handle zero-downtime deployments?"

> "Three things: 1) **Rolling update or blue-green** — never stop old pods before new ones are ready (readiness probes). 2) **Backward-compatible DB migrations** using the expand-contract pattern — never rename or drop columns in a single step. 3) **Graceful shutdown** — on SIGTERM, stop accepting new requests, finish in-flight requests, close DB connections, then exit. With these three, you get true zero-downtime."

### "What deployment strategy would you choose?"

> "**Rolling update** as the default — it's simple and resource-efficient. **Blue-green** if I need instant rollback (critical services like payments). **Canary** for high-traffic user-facing services where I want real traffic validation. **Feature flags** for new features I want to release gradually (A/B testing). In practice, most teams use a combination."

---

## Key Takeaways

1. **Rolling** = gradual, simple, default; **Blue-Green** = instant rollback; **Canary** = lowest risk; **Feature Flag** = decouple deploy from release
2. **DB migrations** must be backward-compatible — use expand-contract pattern
3. **GitOps** (ArgoCD/Flux) = Git is the single source of truth for deployments
4. **Each microservice** = its own independent CI/CD pipeline
5. **Staging must mirror production** — same infra, same config
6. **Security scanning** in CI (Snyk, npm audit, SonarQube) — shift left
7. **Graceful shutdown** + readiness probes = zero-downtime deployments
