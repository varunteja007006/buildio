# API Keys, mTLS & SAML

> **Interview one-liner**: "API keys for simple service-to-service. mTLS for zero-trust mutual authentication. SAML for enterprise SSO with legacy identity providers."

---

## API Keys — The Simplest Auth

```
Client sends: Authorization: Api-Key sk_live_abc123def456
Server checks: Is this key valid? What permissions does it have?
```

### How API Keys Work

```
1. Developer creates an API key in your dashboard
2. You store the HASH (never plaintext) with metadata:
   { hash: sha256("sk_live_abc123"), owner: "acme-corp", scopes: ["read:products"], rateLimit: 1000 }
3. Client sends the key in a header
4. Server hashes incoming key, looks it up, checks permissions
```

```javascript
const crypto = require('crypto');

// Generate API key (on creation)
function generateApiKey() {
  const prefix = 'sk_live_';
  const key = crypto.randomBytes(32).toString('hex');
  return prefix + key;
  // Returns: sk_live_a1b2c3d4e5f6...  (display ONCE to user, then never again)
}

// Store HASH only
async function createApiKey(ownerId, scopes) {
  const plainKey = generateApiKey();
  const hash = crypto.createHash('sha256').update(plainKey).digest('hex');

  await pool.query(
    'INSERT INTO api_keys (key_hash, owner_id, scopes, created_at) VALUES ($1, $2, $3, NOW())',
    [hash, ownerId, JSON.stringify(scopes)]
  );

  return plainKey;  // Show to user ONCE. Never stored in plaintext.
}

// Verify API key (middleware)
async function authenticateApiKey(req, res, next) {
  const key = req.headers['x-api-key'] || req.headers['authorization']?.replace('Api-Key ', '');

  if (!key) return res.status(401).json({ error: 'API key required' });

  const hash = crypto.createHash('sha256').update(key).digest('hex');
  const { rows } = await pool.query(
    'SELECT * FROM api_keys WHERE key_hash = $1 AND revoked = false',
    [hash]
  );

  if (rows.length === 0) return res.status(401).json({ error: 'Invalid API key' });

  req.apiKey = rows[0];
  next();
}

// Scope check
function requireScope(scope) {
  return (req, res, next) => {
    if (!req.apiKey.scopes.includes(scope)) {
      return res.status(403).json({ error: `Missing scope: ${scope}` });
    }
    next();
  };
}

// Usage
app.get('/api/products', authenticateApiKey, requireScope('read:products'), async (req, res) => {
  // ...
});
```

### API Key Best Practices

| Practice | Why |
| --- | --- |
| Store only the hash | If DB is leaked, keys are useless |
| Prefix keys (`sk_live_`, `sk_test_`) | Developers can identify key type easily |
| Scope/permission per key | Least privilege — read-only key can't write |
| Rate limit per key | Prevent abuse |
| Key rotation | Allow creating new key before revoking old |
| Show key ONCE | After creation, never display again |

### When to Use API Keys

```
✅ Service-to-service calls (your backend calling Stripe, Twilio)
✅ Public APIs with rate limits (Google Maps API)
✅ Simple integrations (webhooks, third-party access)

❌ End-user authentication (use JWT/sessions instead)
❌ Browser-side requests (keys visible in source code!)
❌ High-security operations (use OAuth or mTLS)
```

---

## mTLS — Mutual TLS (Machine-to-Machine)

### Regular TLS vs mTLS

```
REGULAR TLS (one-way):
  Client verifies Server's certificate
  "I know I'm talking to the right server"
  Server has NO IDEA who the client is

mTLS (two-way):
  Client verifies Server's certificate ← same as regular
  Server ALSO verifies Client's certificate ← new!
  "I know I'm talking to the right server AND the server knows who I am"
```

```
Regular TLS:                    mTLS:
Client ──────► Server           Client ◄─────► Server
"Are you legit?"                "Are you legit?"
         ← cert ─┘             "Are YOU legit?"
"Yes, here's my cert"          Both verify each other
```

### When mTLS Is Used

```
✅ Service-to-service in microservices (Kubernetes pods talking to each other)
✅ Zero-trust networks (every connection authenticated, no implicit trust)
✅ Financial/healthcare systems (regulatory requirement)
✅ Service mesh (Istio/Envoy handle mTLS automatically for all services)

❌ Browser traffic (users don't have client certificates)
❌ Public APIs (too complex for third-party developers)
```

### mTLS in Node.js

```javascript
const https = require('https');
const fs = require('fs');
const path = require('path');

// ── SERVER: requires client certificate ──
const server = https.createServer({
  key: fs.readFileSync(path.join(__dirname, 'certs/server.key')),
  cert: fs.readFileSync(path.join(__dirname, 'certs/server.crt')),
  ca: fs.readFileSync(path.join(__dirname, 'certs/ca.crt')),  // CA that signed client certs
  requestCert: true,      // Ask client for a certificate
  rejectUnauthorized: true, // Reject if client cert is invalid
}, (req, res) => {
  // Client certificate is verified by TLS layer BEFORE this code runs
  const clientCert = req.socket.getPeerCertificate();
  console.log('Authenticated client:', clientCert.subject.CN);
  // CN = Common Name, e.g., "order-service" or "payment-service"

  res.writeHead(200);
  res.end(JSON.stringify({ message: 'Authenticated', client: clientCert.subject.CN }));
});

server.listen(443);

// ── CLIENT: sends its certificate ──
const options = {
  hostname: 'api.internal.example.com',
  port: 443,
  method: 'GET',
  path: '/data',
  key: fs.readFileSync(path.join(__dirname, 'certs/client.key')),
  cert: fs.readFileSync(path.join(__dirname, 'certs/client.crt')),
  ca: fs.readFileSync(path.join(__dirname, 'certs/ca.crt')),
};

const req = https.request(options, (res) => {
  // Request succeeds only if BOTH sides trust each other
});
```

### mTLS in Service Mesh (What You'd Really Use)

```
Without service mesh:
  Every service needs mTLS code → 50 services × mTLS config = nightmare

With service mesh (Istio):
  Sidecar proxy (Envoy) handles mTLS automatically
  Your app code has ZERO changes — it talks plain HTTP to localhost
  Envoy encrypts everything between pods transparently

  Pod A                              Pod B
  ┌────────────┬──────────┐          ┌──────────┬────────────┐
  │ App (HTTP) │ Envoy    │◄══mTLS══►│ Envoy    │ App (HTTP) │
  │ port 3000  │ sidecar  │          │ sidecar  │ port 3000  │
  └────────────┴──────────┘          └──────────┴────────────┘
```

**Interview line**: "For mTLS in microservices, I wouldn't implement it per-service. I'd use a **service mesh like Istio** which injects sidecar proxies that handle mTLS transparently. Zero code changes in the application."

---

## SAML — Enterprise SSO

### What SAML Is

```
SAML = Security Assertion Markup Language
Used by: Large enterprises with existing identity providers (Active Directory, Okta, Ping)
Think: "I log in once at my company portal → I can access Salesforce, Jira, Slack, your app"
```

### The SAML Flow (SP-Initiated)

```
1. User visits your app (Service Provider / SP)
2. Your app redirects to company's Identity Provider (IdP) — Okta, AD FS
3. User logs in at the IdP (or is already logged in — SSO!)
4. IdP creates a SAML Assertion (XML document signed by IdP)
5. IdP redirects user back to your app with the assertion
6. Your app validates the signature → trusts the assertion → user is logged in
```

```
User → Your App (SP) → "Not logged in" → Redirect to IdP
                                          ↓
User → IdP (Okta) → Login → "Here's who they are" (SAML assertion)
                                          ↓
User → Your App (SP) → Validate assertion → Create session → Logged in!
```

### SAML vs OAuth 2.0 vs OIDC

| Aspect | SAML | OAuth 2.0 | OIDC |
| --- | --- | --- | --- |
| **Format** | XML | JSON | JSON |
| **Era** | 2005 (enterprise) | 2012 (APIs) | 2014 (identity) |
| **Use case** | Enterprise SSO | API authorization | Modern SSO + identity |
| **Token** | SAML Assertion (XML) | Access Token | ID Token (JWT) |
| **Mobile** | ❌ Painful | ✅ | ✅ |
| **Complexity** | High (XML signatures) | Medium | Medium |
| **Still used?** | YES in enterprise | YES | YES |

**Interview line**: "SAML is the legacy enterprise SSO standard. It works with XML-based assertions. For new applications, I'd prefer OIDC (OpenID Connect) — same concept but uses JSON/JWT instead of XML. But many enterprise clients ONLY support SAML, so you need to support it too."

### SAML in Node.js (using passport-saml)

```javascript
const passport = require('passport');
const SamlStrategy = require('passport-saml').Strategy;

passport.use(new SamlStrategy({
  entryPoint: 'https://idp.company.com/sso/saml',  // IdP login URL
  issuer: 'https://your-app.com',                   // Your SP identifier
  callbackUrl: 'https://your-app.com/auth/saml/callback',
  cert: process.env.IDP_CERTIFICATE,                // IdP's public cert (to verify assertions)
}, (profile, done) => {
  // profile contains: nameID (email), attributes (name, role, groups)
  const user = {
    email: profile.nameID,
    name: profile['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
    groups: profile['http://schemas.xmlsoap.org/claims/Group'],
  };
  return done(null, user);
}));

// Initiate SAML login
app.get('/auth/saml/login', passport.authenticate('saml'));

// Handle IdP callback
app.post('/auth/saml/callback',
  passport.authenticate('saml', { failureRedirect: '/login' }),
  (req, res) => {
    // User authenticated via SAML — create session
    req.session.user = req.user;
    res.redirect('/dashboard');
  }
);

// SAML metadata endpoint (IdP needs this to configure trust)
app.get('/auth/saml/metadata', (req, res) => {
  res.type('application/xml');
  res.send(strategy.generateServiceProviderMetadata());
});
```

---

## Comparison Table — Which Auth for What

```
┌────────────────────────┬─────────────┬──────────┬──────┬───────┐
│ Scenario               │ API Key     │ mTLS     │ SAML │ JWT   │
├────────────────────────┼─────────────┼──────────┼──────┼───────┤
│ Third-party API access │ ✅ Simple   │          │      │       │
│ Service-to-service     │ ✅ Simple   │ ✅ Best  │      │       │
│ Zero-trust infra       │             │ ✅       │      │       │
│ Enterprise SSO         │             │          │ ✅   │       │
│ SPA / Mobile app       │             │          │      │ ✅    │
│ Microservices user auth│             │          │      │ ✅    │
│ Legacy enterprise      │             │          │ ✅   │       │
│ Modern web app SSO     │             │          │      │ ✅OIDC│
└────────────────────────┴─────────────┴──────────┴──────┴───────┘
```

---

## Interview Scenarios

### "A client wants to integrate with your API. What auth do you recommend?"

> "For **server-to-server** integration: **API keys** with scoped permissions and rate limiting. Simple to implement, easy for developers. For **user-level access** (acting on behalf of a user): **OAuth 2.0** with authorization code flow. The client gets a token that represents the user, with specific scopes."

### "How would you secure service-to-service communication in Kubernetes?"

> "**mTLS via service mesh** (Istio). Every pod gets a sidecar proxy that handles certificate issuance, rotation, and mTLS negotiation automatically. Applications communicate over plain HTTP internally — the mesh encrypts everything. This is zero-trust networking: even if an attacker compromises one pod, they can't impersonate another service because they don't have the right certificate."

### "A Fortune 500 client requires SAML SSO integration. How?"

> "I'd implement a **SAML Service Provider** in our app. The client's IdP (Active Directory/Okta) sends us signed SAML assertions. We validate the XML signature using the IdP's public certificate, extract the user identity (email, groups, roles), and create a session. I'd use `passport-saml` for Node.js. The tricky part is mapping their group names to our permission model — I'd make that configurable per tenant."

---

## Key Takeaways

1. **API Keys**: Simple, good for server-to-server, store only the HASH, scope permissions
2. **mTLS**: Both sides present certificates. Use in zero-trust/service mesh. Don't implement manually — use Istio/Envoy
3. **SAML**: Legacy enterprise SSO (XML-based). Still required by many large clients. For new apps, prefer OIDC
4. **Choose based on context**: API keys for simplicity, mTLS for security, SAML for enterprise compatibility, JWT/OIDC for modern apps
