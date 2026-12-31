# 3.3 — JWT Tokens: Deep Dive

> JWT (JSON Web Token) is the most common auth mechanism in modern Node.js APIs. Understanding it deeply — including its vulnerabilities — is essential for an SA.

---

## JWT Structure

A JWT is three base64url-encoded segments separated by dots:

```
eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NDI0ODAwMDAsImV4cCI6MTc0MjQ4MDkwMH0.SIGNATURE

Header.Payload.Signature
```

### Header (decoded)

```json
{
  "alg": "RS256",   ← Signing algorithm
  "typ": "JWT"
}
```

### Payload (decoded) — "Claims"

```json
{
  "sub": "123",                     ← Subject (user ID) — registered claim
  "iss": "https://auth.example.com", ← Issuer — who created it
  "aud": "https://api.example.com",  ← Audience — who should accept it
  "iat": 1742480000,                 ← Issued at (Unix timestamp)
  "exp": 1742480900,                 ← Expiry (Unix timestamp)
  "jti": "unique-token-id",          ← JWT ID (for revocation/replay prevention)

  // Custom claims (your application data):
  "role": "admin",
  "email": "john@example.com",
  "tenantId": "tenant-abc"
}
```

### Signature

```
RSASHA256(
  base64UrlEncode(header) + "." + base64UrlEncode(payload),
  privateKey      ← Only the auth server has this
)

// Verification uses:
publicKey         ← Any service can have this (verifies but can't sign)
```

---

## Signing Algorithms

### HS256 (HMAC + SHA256) — Symmetric

```
One secret used for BOTH signing AND verifying.
```

```js
// Sign: auth server uses 'my-secret'
jwt.sign({ userId: 123 }, 'my-secret', { algorithm: 'HS256' });

// Verify: API server uses SAME 'my-secret'
jwt.verify(token, 'my-secret');
```

**Problem with HS256:** Every service that needs to verify tokens must have the secret. If any of those services is compromised, attacker can forge tokens.

### RS256 (RSA + SHA256) — Asymmetric ✓ Recommended

```
Private key: Only auth server. Signs tokens.
Public key:  Any service. Verifies tokens.
```

```js
const fs = require('fs');
const privateKey = fs.readFileSync('private.pem');
const publicKey = fs.readFileSync('public.pem');

// Auth server: sign with private key
const token = jwt.sign({ userId: 123, role: 'admin' }, privateKey, {
  algorithm: 'RS256',
  expiresIn: '15m',
  issuer: 'https://auth.example.com',
  audience: 'https://api.example.com'
});

// API service: verify with public key (public key is safe to distribute)
const decoded = jwt.verify(token, publicKey, {
  algorithms: ['RS256'],  // ALWAYS specify allowed algorithms
  issuer: 'https://auth.example.com',
  audience: 'https://api.example.com'
});
```

### ES256 (ECDSA) — Like RS256 but shorter keys

Use for mobile or constrained environments where key size matters.

---

## JWT Vulnerabilities (SA Must Know!)

### 1. alg:none Attack

An attacker changes the algorithm to "none" — server trusts unsigned token:

```json
{ "alg": "none", "typ": "JWT" }
```

```js
// VULNERABLE:
jwt.verify(token, secret); // If library accepts alg:none, attacker wins

// SAFE: Always specify allowed algorithms
jwt.verify(token, publicKey, { algorithms: ['RS256'] });
// If token claims alg:none, verification fails
```

### 2. RS256 → HS256 Confusion Attack

If an HS256 server uses a public key as its "HMAC secret", attacker can sign with the PUBLIC key (which is public!) and the server accepts it:

```js
// VULNERABLE: server accepts both RS256 and HS256
jwt.verify(token, publicKey); // doesn't specify algorithms!

// SAFE: specify exactly what you accept
jwt.verify(token, publicKey, { algorithms: ['RS256'] }); // ONLY RS256
```

### 3. Missing Audience/Issuer Validation

```js
// VULNERABLE: Token for service A accepted by service B
jwt.verify(token, publicKey, { algorithms: ['RS256'] });

// SAFE: Validate audience (which service) and issuer (who signed it)
jwt.verify(token, publicKey, {
  algorithms: ['RS256'],
  issuer: 'https://auth.mycompany.com',    // Must match iss claim
  audience: 'https://payments-api.mycompany.com'  // Must match aud claim
});
// Token for accounts-api won't be accepted by payments-api
```

### 4. Sensitive Data in Payload (Not Encrypted!)

JWT payload is base64-encoded, NOT encrypted. Anyone can decode it:

```js
// WRONG: Never put sensitive data in JWT payload
jwt.sign({ userId: 123, password: 'hashed-pass', ssn: '123-45-6789' }, secret);

// RIGHT: Only put non-sensitive identity claims
jwt.sign({
  userId: 123,    // OK — not sensitive
  role: 'admin',  // OK
  email: 'j@e.com' // Debatable — some consider email PII
}, secret);
```

---

## Complete JWT Auth Implementation in Node.js

```js
const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const { Pool } = require('pg');

const app = express();
const db = new Pool({ connectionString: process.env.DATABASE_URL });

app.use(express.json());

// ─────────────────────────────────────────────────────────
// AUTH MIDDLEWARE
// ─────────────────────────────────────────────────────────
async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or malformed Authorization header' });
  }

  const token = authHeader.slice(7);

  try {
    // Always specify algorithm — never let JWT library pick
    const decoded = jwt.verify(token, process.env.JWT_PUBLIC_KEY, {
      algorithms: ['RS256'],
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE
    });

    // Optionally: check token blocklist (for revocation support)
    const isRevoked = await cache.get(`blocked_token:${decoded.jti}`);
    if (isRevoked) {
      return res.status(401).json({ error: 'Token has been revoked' });
    }

    req.user = {
      id: decoded.sub,
      role: decoded.role,
      email: decoded.email
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    next(err);
  }
}

// ─────────────────────────────────────────────────────────
// LOGIN ENDPOINT
// ─────────────────────────────────────────────────────────
app.post('/auth/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const { rows } = await db.query(
      'SELECT id, email, password_hash, role FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    // IMPORTANT: Always do the bcrypt compare even if user not found
    // Prevents timing attacks that can enumerate valid emails
    const dummyHash = '$2b$12$invalidhashfortimingprotection000000000000000000000';
    const hash = rows[0]?.password_hash || dummyHash;
    const passwordMatch = await bcrypt.compare(password, hash);

    if (!rows.length || !passwordMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];

    // Sign with private key
    const accessToken = jwt.sign(
      { sub: user.id.toString(), role: user.role, email: user.email },
      process.env.JWT_PRIVATE_KEY,
      {
        algorithm: 'RS256',
        expiresIn: '15m',
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
        jwtid: crypto.randomUUID()  // jti — unique token ID for revocation
      }
    );

    const refreshToken = jwt.sign(
      { sub: user.id.toString() },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: '7d', jwtid: crypto.randomUUID() }
    );

    // Store refresh token hash in DB
    await db.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL \'7 days\')',
      [user.id, hashToken(refreshToken)]
    );

    // Refresh token in httpOnly cookie (not accessible via JS → XSS resistance)
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/auth/refresh'  // Only sent to refresh endpoint
    });

    res.json({ accessToken });

  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────
// LOGOUT — Revoke tokens
// ─────────────────────────────────────────────────────────
app.post('/auth/logout', authenticate, async (req, res) => {
  // Add current access token to blocklist until it expires
  const decoded = jwt.decode(req.headers.authorization.slice(7));
  const ttl = decoded.exp - Math.floor(Date.now() / 1000);

  if (ttl > 0) {
    await cache.setEx(`blocked_token:${decoded.jti}`, ttl, '1');
  }

  // Revoke refresh token
  const refreshToken = req.cookies.refreshToken;
  if (refreshToken) {
    await db.query(
      'UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1',
      [hashToken(refreshToken)]
    );
  }

  res.clearCookie('refreshToken', { path: '/auth/refresh' });
  res.json({ message: 'Logged out successfully' });
});

// Protected route example
app.get('/api/me', authenticate, async (req, res) => {
  const { rows } = await db.query('SELECT id, name, email FROM users WHERE id = $1', [req.user.id]);
  res.json(rows[0]);
});
```

---

## JWT Storage: Where to Store in Browser

| Storage | XSS Safe | CSRF Safe | Notes |
| --- | --- | --- | --- |
| localStorage | ✗ No | ✓ Yes | XSS can steal token — NEVER for auth tokens |
| sessionStorage | ✗ No | ✓ Yes | Same XSS risk as localStorage |
| Memory (JS var) | ✓ Yes | ✓ Yes | Lost on page refresh — needs refresh token |
| httpOnly Cookie | ✓ Yes | ✗ No | Use SameSite=Strict or CSRF token to mitigate |

### Recommended Pattern (SA Best Practice)

```
Access Token: In-memory (JS variable) — short-lived, XSS safe, lost on refresh
Refresh Token: httpOnly cookie SameSite=Strict — not accessible from JS, auto-sent to cookie path
```

```js
// Frontend (conceptual)
let accessToken = null;

async function login(email, password) {
  const res = await fetch('/auth/login', {
    method: 'POST',
    credentials: 'include' // Include cookie (for refresh token)
    body: JSON.stringify({ email, password }),
    headers: { 'Content-Type': 'application/json' }
  });
  const { accessToken: token } = await res.json();
  accessToken = token; // In memory only
}

async function apiCall(url) {
  if (isExpired(accessToken)) {
    // Silently refresh
    const res = await fetch('/auth/refresh', {
      method: 'POST',
      credentials: 'include' // Sends httpOnly refresh token cookie
    });
    const { accessToken: newToken } = await res.json();
    accessToken = newToken;
  }

  return fetch(url, { headers: { 'Authorization': `Bearer ${accessToken}` } });
}
```

---

→ Next: [OAuth 2.0 & OpenID Connect](/sa-learning-path/03-authentication/04-oauth2-oidc)
