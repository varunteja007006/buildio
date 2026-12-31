# Session-Based Authentication (Cookies)

> **Interview one-liner**: "Server stores session data, client stores a session ID in a cookie. Stateful on the server, but simple and secure for traditional web apps."

---

## How Session Auth Works — The Flow

```
1. User POSTs /login with email + password
2. Server verifies credentials
3. Server CREATES a session (stores in memory/Redis/DB)
4. Server sends Set-Cookie: sessionId=abc123 (httpOnly, secure)
5. Browser automatically attaches cookie on every subsequent request
6. Server looks up sessionId in session store → gets user data
7. On logout: server DELETES the session
```

```
Client                                  Server
  │                                       │
  │ POST /login {email, pass}             │
  │──────────────────────────────────────►│
  │                                       │ verify password
  │                                       │ create session in Redis
  │                                       │ session: {userId: 42, role: admin}
  │       Set-Cookie: sid=abc123          │
  │◄──────────────────────────────────────│
  │                                       │
  │ GET /profile (Cookie: sid=abc123)     │
  │──────────────────────────────────────►│
  │                                       │ lookup "abc123" in Redis
  │                                       │ found: {userId: 42, role: admin}
  │       200 OK {name: "Alice"}          │
  │◄──────────────────────────────────────│
```

---

## Session Auth in Node.js (express-session + Redis)

```javascript
const session = require('express-session');
const RedisStore = require('connect-redis').default;
const Redis = require('ioredis');

const redisClient = new Redis({ host: 'localhost', port: 6379 });

app.use(session({
  store: new RedisStore({ client: redisClient }),
  name: 'sid',                    // Cookie name (don't use default 'connect.sid')
  secret: process.env.SESSION_SECRET,  // Signs the cookie (tampering detection)
  resave: false,
  saveUninitialized: false,        // Don't create session until something stored
  cookie: {
    httpOnly: true,                // JS can't read cookie (XSS protection)
    secure: process.env.NODE_ENV === 'production',  // HTTPS only in prod
    sameSite: 'strict',            // CSRF protection
    maxAge: 24 * 60 * 60 * 1000,   // 24 hours
  },
}));

// Login — create session
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (!user.rows[0]) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.rows[0].password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  // Store user data in session (saved to Redis automatically)
  req.session.userId = user.rows[0].id;
  req.session.role = user.rows[0].role;

  res.json({ message: 'Logged in' });
});

// Auth middleware — check session exists
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
}

// Protected route
app.get('/profile', requireAuth, async (req, res) => {
  const user = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [req.session.userId]);
  res.json(user.rows[0]);
});

// Logout — destroy session
app.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ error: 'Logout failed' });
    res.clearCookie('sid');
    res.json({ message: 'Logged out' });
  });
});
```

---

## Session vs JWT — The Comparison You'll Be Asked

| Aspect | Session (Cookie) | JWT (Token) |
| --- | --- | --- |
| **State** | Server stores session (stateful) | Token contains data (stateless) |
| **Storage** | Redis/DB on server side | Client stores token |
| **Revocation** | Delete session from Redis → instant | Need blocklist or wait for expiry |
| **Scaling** | Need shared session store (Redis) | No server state, scales easily |
| **XSS risk** | httpOnly cookie = JS can't steal it | If stored in localStorage = stealable |
| **CSRF risk** | Cookies auto-sent = vulnerable | Not in cookie = no CSRF |
| **Mobile apps** | Cookies are awkward on mobile | JWT sent in header = natural fit |
| **Size** | Cookie: ~30 bytes (just ID) | JWT: ~800 bytes (contains claims) |

### When to Use Session Auth

```
✅ Traditional web apps (server-rendered, same domain)
✅ When you need instant revocation ("ban this user NOW")
✅ When you have a session store already (Redis)
✅ Simple auth needs — login/logout, no third-party APIs

❌ Mobile apps (cookies are painful)
❌ Microservices (each service needs access to session store)
❌ Third-party API access (OAuth/JWT is standard)
❌ Cross-domain (cookies don't work across domains easily)
```

---

## The Cookie Security Flags (MEMORISE THESE)

```javascript
cookie: {
  httpOnly: true,     // JS can't access → prevents XSS cookie theft
  secure: true,       // Only sent over HTTPS → prevents interception
  sameSite: 'strict', // Only same-origin requests → prevents CSRF
  maxAge: 86400000,   // Expires after 24 hours
  domain: '.example.com',  // Shared across subdomains
  path: '/',          // Sent for all paths
}
```

| Flag | Protects Against | What Happens Without It |
| --- | --- | --- |
| `httpOnly` | XSS | `document.cookie` exposes session ID |
| `secure` | MITM | Cookie sent in plain HTTP (interceptable) |
| `sameSite: strict` | CSRF | Malicious site can trigger requests with your cookie |
| `maxAge` | Stale sessions | Session lasts forever (until browser closes) |

---

## Interview Scenario

### "How do sessions work with multiple servers?"

> "Each Node.js instance needs access to the same session data. I'd use **Redis as a shared session store**. All instances read/write sessions from the same Redis cluster. When a user's request hits any server, it finds the session in Redis by the session ID from the cookie. This is why **stateless services + external session store** is the standard pattern."

```
Load Balancer
  ├── Node.js Instance 1 ──┐
  ├── Node.js Instance 2 ──┼──► Redis (shared session store)
  └── Node.js Instance 3 ──┘
```

---

## Key Takeaways

1. **Session = server-side state** — the server stores who you are
2. **Cookie = just a pointer** — `sid=abc123` identifies the session, not the user data
3. **Redis as session store** — required for multi-instance deployments
4. **httpOnly + secure + sameSite** — the three security flags you must always set
5. **Use sessions for web apps** where instant revocation matters
6. **Use JWT for APIs and mobile** where statelessness matters
