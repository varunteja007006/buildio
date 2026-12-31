# 3.4 — OAuth 2.0 & OpenID Connect

> OAuth 2.0 is for AUTHORIZATION (delegated access). OpenID Connect (OIDC) adds AUTHENTICATION on top. These two are often confused — and that confusion causes security bugs.

---

## The Problem OAuth Solves

**Before OAuth:** If app X needs to read your Gmail, you'd give app X your Gmail password. App X now has full access forever.

**With OAuth 2.0:** App X gets a limited-scope, time-limited access token. Google controls what app X can do. You can revoke it anytime.

```
WITHOUT OAuth:                    WITH OAuth 2.0:
 App X gets your password          App X gets a token
 App X has FULL access forever     Token has SCOPED access
 You can't revoke without           You can revoke the token
 changing your password            App X never sees your password
```

---

## OAuth 2.0 Roles

| Role | Description | Example |
| --- | --- | --- |
| **Resource Owner** | The user who owns the data | You |
| **Client** | App requesting access | Your Node.js app |
| **Authorization Server** | Issues tokens | Google, GitHub, Auth0, your own |
| **Resource Server** | Holds the protected data | Gmail API, GitHub API, your API |

---

## OAuth 2.0 Grant Types (Flows)

### 1. Authorization Code Flow (Most Secure for Web Apps)

```
User                App Server          Auth Server         Resource Server
  │                      │                   │                     │
  ├─ Click "Login with   │                   │                     │
  │   Google" ──────────▶│                   │                     │
  │                      │── Redirect to ───▶│                     │
  │                      │   auth server with:                     │
  │                      │   client_id, scope,                     │
  │                      │   redirect_uri, state                   │
  │                      │                   │                     │
  │◀──────────────────────────────────────── ─ Redirect to         │
  │   Google login       │                   │  Google login page  │
  │                      │                   │                     │
  ├─ (User logs in,      │                   │                     │
  │   grants consent) ─────────────────────▶│                     │
  │                      │                   │                     │
  │◀─────────────────────────────────────────│                     │
  │   Redirect to your   │                   │ Sends: code=ABC123  │
  │   app callback URL   │                   │                     │
  │   with code=ABC123   │                   │                     │
  │                      │                   │                     │
  │           ┌──────────▼───────────────────▶                     │
  │           │ Exchange code for tokens        │                   │
  │           │ POST /token:                    │                   │
  │           │   code=ABC123                   │                   │
  │           │   client_secret                 │                   │
  │           │◀─────────────────────────────── │                   │
  │           │ access_token + refresh_token    │                   │
  │           │                                 │                   │
  │           ├─────────────────────────────────────────────────── ▶│
  │           │ GET /user/profile with access_token                 │
  │           │◀──────────────────────────────────────────────────  │
  │           │ User profile data                                   │
```

**Why is there a "code" step (and not give token directly)?**

The code is exchanged server-to-server with a `client_secret` — the token never passes through the browser where it could be stolen from URL/history.

```js
// Node.js Authorization Code Flow implementation

// Step 1: Redirect user to auth server
app.get('/auth/google', (req, res) => {
  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state; // CSRF protection

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI,
    scope: 'openid email profile',  // OIDC scopes
    state,
    access_type: 'offline',  // Get refresh token
    prompt: 'consent'
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
});

// Step 2: Handle callback with code
app.get('/auth/google/callback', async (req, res) => {
  const { code, state, error } = req.query;

  if (error) return res.redirect('/login?error=oauth_denied');

  // Verify state to prevent CSRF
  if (state !== req.session.oauthState) {
    return res.status(400).json({ error: 'Invalid state parameter' });
  }
  delete req.session.oauthState;

  // Exchange code for tokens (server-to-server — client_secret never in browser)
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,  // SECRET — never in browser!
      redirect_uri: process.env.GOOGLE_REDIRECT_URI,
      grant_type: 'authorization_code'
    })
  });

  const tokens = await tokenResponse.json();
  // tokens has: access_token, refresh_token, id_token (OIDC), expires_in

  // Decode the ID token to get user info (OIDC)
  const userInfo = jwt.decode(tokens.id_token);
  // { sub: "google-user-id", email: "john@gmail.com", name: "John", picture: "..." }

  // Find or create user in your DB
  let user = await db.query('SELECT * FROM users WHERE google_id = $1', [userInfo.sub]);

  if (!user.rows.length) {
    user = await db.query(
      'INSERT INTO users (google_id, email, name, avatar) VALUES ($1, $2, $3, $4) RETURNING *',
      [userInfo.sub, userInfo.email, userInfo.name, userInfo.picture]
    );
  }

  // Create your own session/JWT for the user
  const appToken = generateAppJWT(user.rows[0]);
  res.cookie('token', appToken, { httpOnly: true, secure: true });
  res.redirect('/dashboard');
});
```

### 2. PKCE (Proof Key for Code Exchange) — Authorization Code for Public Clients

For SPAs and mobile apps that can't safely store a `client_secret`:

```
Instead of client_secret:
  1. App generates code_verifier (random string)
  2. App sends code_challenge = SHA256(code_verifier) to auth server
  3. Auth server returns code
  4. App exchanges code + code_verifier (not secret) for token
  5. Auth server verifies SHA256(code_verifier) == code_challenge ✓

Attacker who intercepts the code can't use it without code_verifier
```

```js
// PKCE in a SPA/frontend context
function generateCodeVerifier() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return btoa(String.fromCharCode(...array)).replace(/[+/=]/g, m => ({'+': '-', '/': '_', '=': ''}[m]));
}

async function generateCodeChallenge(verifier) {
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/[+/=]/g, m => ({'+': '-', '/': '_', '=': ''}[m]));
}

const codeVerifier = generateCodeVerifier();
sessionStorage.setItem('code_verifier', codeVerifier);
const codeChallenge = await generateCodeChallenge(codeVerifier);

// Include code_challenge in auth request
const params = new URLSearchParams({
  response_type: 'code',
  client_id: CLIENT_ID,
  code_challenge: codeChallenge,
  code_challenge_method: 'S256',
  // No client_secret needed
});
```

### 3. Client Credentials Flow — Machine to Machine

Used for **service-to-service** communication. No user involved.

```js
// Service A getting a token to call Service B
async function getServiceToken() {
  const response = await fetch('https://auth.example.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.SERVICE_CLIENT_ID,
      client_secret: process.env.SERVICE_CLIENT_SECRET,
      scope: 'read:products write:orders'
    })
  });

  return response.json(); // { access_token, expires_in, token_type: 'Bearer' }
}

// Cache the token (don't request a new one per API call)
let cachedToken = null;
let tokenExpiry = 0;

async function callOrdersService(data) {
  if (!cachedToken || Date.now() > tokenExpiry) {
    const token = await getServiceToken();
    cachedToken = token.access_token;
    tokenExpiry = Date.now() + (token.expires_in - 60) * 1000; // 60s buffer
  }

  return fetch('https://orders-service.internal/orders', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${cachedToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
}
```

---

## OpenID Connect (OIDC) — Adding Identity to OAuth

OAuth 2.0 only handles authorization (can app X access data Y?).

**OIDC adds authentication** — who is this user?

OIDC adds:

- **ID Token** (a JWT with user identity claims)
- **UserInfo Endpoint** (`/userinfo`)
- **Standard claims**: `sub`, `name`, `email`, `picture`, `email_verified`
- **Discovery Document**: `/.well-known/openid-configuration`

```
OAuth 2.0:  "Can App X access User's calendar?"
OIDC:       "App X, here is WHO the user is (name, email, etc.)"
```

```js
// Validating an ID Token (OIDC) from Google
const { OAuth2Client } = require('google-auth-library');

const client = new OAuth2Client(GOOGLE_CLIENT_ID);

async function verifyGoogleIdToken(idToken) {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: GOOGLE_CLIENT_ID
  });

  const payload = ticket.getPayload();
  // {
  //   iss: 'https://accounts.google.com',
  //   sub: '1234567890',           ← Google's user ID
  //   email: 'user@gmail.com',
  //   email_verified: true,
  //   name: 'John Doe',
  //   picture: 'https://...',
  //   aud: 'your-client-id',
  //   exp: 1742480000
  // }

  return payload;
}
```

---

## OAuth Scopes — Principle of Least Privilege

```
scope: 'openid email profile'        ← Who the user is
scope: 'openid email read:orders'    ← Identity + read orders
scope: 'openid write:orders'         ← Identity + create orders

// Your API should define granular scopes:
const SCOPES = {
  'read:products': 'View product catalog',
  'write:products': 'Create and update products',
  'read:orders': 'View orders',
  'write:orders': 'Create orders',
  'admin': 'Full administrative access'
};
```

```js
// Validate scope from access token
function requireScope(scope) {
  return (req, res, next) => {
    const tokenScopes = req.user.scope?.split(' ') || [];
    if (!tokenScopes.includes(scope)) {
      return res.status(403).json({
        error: 'insufficient_scope',
        required: scope
      });
    }
    next();
  };
}

app.get('/products', authenticate, requireScope('read:products'), getProducts);
app.post('/products', authenticate, requireScope('write:products'), createProduct);
```

---

## Summary: OAuth 2.0 Flows at a Glance

```
┌────────────────────────────────────────────────────────────────┐
│                    Who is calling?                              │
├────────────────────────────────────────────────────────────────┤
│ User via web app (server-rendered)?                            │
│   └─ Authorization Code Flow                                   │
│                                                                │
│ User via SPA or mobile app?                                    │
│   └─ Authorization Code Flow + PKCE                            │
│                                                                │
│ Service/daemon (no user)?                                      │
│   └─ Client Credentials Flow                                   │
│                                                                │
│ Need user identity (login)?                                    │
│   └─ Authorization Code + OIDC (id_token)                      │
│                                                                │
│ Legacy/simple (avoid if possible)?                             │
│   └─ Resource Owner Password Credentials (not recommended)     │
└────────────────────────────────────────────────────────────────┘
```

---

→ Next: [API Keys, mTLS, SAML](/sa-learning-path/03-authentication/05-apikeys-mtls-saml)
