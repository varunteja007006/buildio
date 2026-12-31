# 3.1 — Authentication Overview: All Types Compared

> Authentication answers: "Who are you?"  
> Authorization answers: "What are you allowed to do?"  
> An SA must design both — and they're different problems.

---

## Authentication vs Authorization vs Identity

```
Authentication (AuthN):  Proving who you are
  └─ "I am user john@example.com"
  └─ Evidence: password, biometric, hardware key

Authorization (AuthZ):   What you're allowed to do
  └─ "User john can read orders but not refund them"
  └─ Implemented via: RBAC, ABAC, ACLs, policies

Identity:                Who you are (attributes)
  └─ User ID, email, roles, tenant, claims
  └─ Stored in: JWT claims, session data, database
```

---

## All Authentication Methods at a Glance

| Method | Stateful? | Best For | Risk |
| --- | --- | --- | --- |
| Session + Cookie | Stateful (server) | Traditional web apps | Session hijacking if no HTTPS |
| JWT (Bearer Token) | Stateless (client) | SPAs, mobile, microservices | Token theft, can't revoke before expiry |
| OAuth 2.0 | Stateless (tokens) | Third-party access delegation | Complex setup, redirect issues |
| OpenID Connect | Stateless | Federated identity (SSO) | Token complexity |
| API Keys | Stateless | Server-to-server, developer APIs | Key theft means full access |
| Basic Auth | Stateless | Internal tools, simple scripts | Credentials on every request |
| mTLS | Stateless (certs) | Zero-trust, service mesh | Certificate management overhead |
| SAML | Stateful (cookies) | Enterprise SSO (legacy) | XML complexity, old spec |
| Magic Link | Stateful (short-lived) | Passwordless web apps | Email deliverability dependency |
| WebAuthn/Passkeys | Stateless | Modern passwordless | Browser/device dependency |

---

## Stateful vs Stateless Auth — Core Concept

### Stateful (Session-based)

```
Client                  Server
  │                       │
  ├── POST /login ────────▶│
  │                       │ Server creates session
  │                       │ session: { id: "abc", userId: 123, role: "admin" }
  │                       │ Stores in: Redis / DB
  │◀── Set-Cookie: sid=abc │
  │                       │
  ├── GET /profile ───────▶│
  │   Cookie: sid=abc     │ Looks up "abc" in session store
  │                       │ Retrieves: userId=123, role="admin"
  │◀── 200 OK ────────────│
```

**The server HOLDS the session state.** To validate: must hit session store.

**Revocation is instant** — delete session from store.

**Doesn't scale across servers without shared store (Redis).**

### Stateless (Token-based / JWT)

```
Client                  Server
  │                       │
  ├── POST /login ────────▶│
  │                       │ Creates JWT: { userId: 123, role: "admin", exp: +1h }
  │                       │ Signs with secret key
  │◀── { token: "eyJ..." } │
  │                       │
  ├── GET /profile ───────▶│
  │   Authorization:       │ Verifies JWT signature (no DB lookup!)
  │   Bearer eyJ...        │ Extracts: userId=123, role="admin"
  │◀── 200 OK ────────────│
```

**The token CONTAINS the state.** No server-side storage needed.

**Can't revoke before expiry** without adding a blocklist (which reintroduces state).

**Scales perfectly** — any server can validate with the same secret/public key.

---

## The Revocation Problem with JWT

This is a common SA interview question:

```
Problem: User logs out, or admin revokes a user's access.
         Their JWT is still valid until expiry (could be hours).

Solutions:

1. Short expiry (15 min) + Refresh Token (7 days)
   │ Access token expires quickly (small revocation window)
   │ Refresh token revocable in DB

2. JWT Blocklist in Redis
   │ On logout → store token in Redis TTL = token remaining lifetime
   │ On every auth → check blocklist (adds Redis lookup, partially stateful)

3. JWT + version claim
   │ Store token_version in user record
   │ JWT includes: { userId: 123, tokenVersion: 5 }
   │ On every auth → compare JWT tokenVersion vs DB tokenVersion
   │ Revoke all tokens: increment tokenVersion in DB
   │ (still requires DB lookup → partially stateful)
```

```js
// Access + Refresh token pattern in Node.js
const jwt = require('jsonwebtoken');

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;

function generateTokens(userId, role) {
  const accessToken = jwt.sign(
    { userId, role },
    ACCESS_TOKEN_SECRET,
    { expiresIn: '15m' }  // Short-lived
  );

  const refreshToken = jwt.sign(
    { userId },
    REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' }   // Long-lived, stored in httpOnly cookie
  );

  return { accessToken, refreshToken };
}

// Refresh endpoint
app.post('/auth/refresh', async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) return res.status(401).json({ error: 'No refresh token' });

  try {
    const decoded = jwt.verify(refreshToken, REFRESH_TOKEN_SECRET);

    // Check refresh token is in DB (allows revocation)
    const stored = await db.query(
      'SELECT * FROM refresh_tokens WHERE token = $1 AND user_id = $2 AND revoked = false',
      [refreshToken, decoded.userId]
    );

    if (!stored.rows.length) return res.status(401).json({ error: 'Invalid refresh token' });

    const user = await db.query('SELECT id, role FROM users WHERE id = $1', [decoded.userId]);
    const tokens = generateTokens(user.rows[0].id, user.rows[0].role);

    // Rotate refresh token (security: one-time use)
    await db.query('UPDATE refresh_tokens SET revoked = true WHERE token = $1', [refreshToken]);
    await db.query(
      'INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, NOW() + INTERVAL \'7 days\')',
      [decoded.userId, tokens.refreshToken]
    );

    // httpOnly cookie — JS can't access it (XSS protection)
    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({ accessToken: tokens.accessToken });
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});
```

---

## Authorization Models

### RBAC — Role-Based Access Control

```
Users have Roles → Roles have Permissions → Permissions grant access

User john → Role: admin → Permissions: [read:orders, write:orders, delete:orders]
User jane → Role: viewer → Permissions: [read:orders]
```

```js
// RBAC middleware
const permissions = {
  admin:   ['read:orders', 'write:orders', 'delete:orders', 'manage:users'],
  manager: ['read:orders', 'write:orders'],
  viewer:  ['read:orders']
};

function requirePermission(permission) {
  return (req, res, next) => {
    const userPermissions = permissions[req.user.role] || [];
    if (!userPermissions.includes(permission)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  };
}

app.delete('/orders/:id', authenticate, requirePermission('delete:orders'), handler);
```

### ABAC — Attribute-Based Access Control (More Flexible)

```
Access decision based on attributes of: User, Resource, Environment

Rule: "Users can only edit orders they own, unless they are admin"
```

```js
function canEditOrder(user, order) {
  if (user.role === 'admin') return true;
  if (order.userId === user.id) return true;
  if (user.role === 'manager' && user.teamId === order.teamId) return true;
  return false;
}

app.put('/orders/:id', authenticate, async (req, res) => {
  const order = await getOrder(req.params.id);
  if (!canEditOrder(req.user, order)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  // proceed
});
```

---

## Quick Decision Guide

```
Building a traditional server-rendered web app?
  └─ Session + Cookie (simple, works everywhere)

Building an SPA or mobile app with your own backend?
  └─ JWT (access) + Refresh Token (httpOnly cookie)

Need to let users log in with Google/GitHub/Microsoft?
  └─ OAuth 2.0 + OpenID Connect

Building an API for other developers to call?
  └─ API Keys

Microservices calling each other (zero trust)?
  └─ mTLS (service mesh: Istio/Consul) or short-lived JWTs

Enterprise client with existing SSO (Active Directory)?
  └─ SAML 2.0 or OIDC (SAML is legacy, prefer OIDC if possible)
```

---

→ Deep Dives:

- [Session Auth](/sa-learning-path/03-authentication/02-session-auth)
- [JWT Tokens](/sa-learning-path/03-authentication/03-jwt-tokens)
- [OAuth 2.0 & OIDC](/sa-learning-path/03-authentication/04-oauth2-oidc)
- [API Keys, mTLS, SAML](/sa-learning-path/03-authentication/05-apikeys-mtls-saml)
