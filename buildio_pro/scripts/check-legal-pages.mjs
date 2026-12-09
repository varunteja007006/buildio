import assert from "node:assert/strict";

// Run against a production server or deployed site; redirects must not hide policies.
// node scripts/check-legal-pages.mjs cortex-ai http://localhost:3019
const [app, origin] = process.argv.slice(2);
assert(
  app && origin,
  "Usage: node scripts/check-legal-pages.mjs <app> <origin>",
);
const staticSite = app === "jumpscare";
const suffix = staticSite ? ".html" : "";
const policies = ["privacy-policy", "terms-and-conditions"];
const normalizePath = (path) => path.replace(/\.html$/, "").replace(/\/$/, "");
const routes = ["/", ...policies.map((route) => `/${route}${suffix}`)];
if (app === "web") {
  routes.push("/eggsy", ...policies.map((route) => `/eggsy/${route}`));
}

for (const route of routes) {
  const response = await fetch(new URL(route, origin), {
    redirect: "manual",
    signal: AbortSignal.timeout(30_000),
  });
  assert.equal(
    response.status,
    200,
    `${app}${route}: public HTTP 200 required`,
  );
  const html = await response.text();
  const links = [...html.matchAll(/<a\b[^>]*\bhref=(["'])(.*?)\1/gi)].map(
    (match) => new URL(match[2], response.url),
  );
  assert(
    /<title>[^<]+<\/title>/i.test(html),
    `${app}${route}: page title required`,
  );
  if (route !== "/") {
    assert(
      /<h1\b/i.test(html),
      `${app}${route}: visible page heading required`,
    );
  }
  for (const policy of policies) {
    const path = route.startsWith("/eggsy")
      ? `/eggsy/${policy}`
      : `/${policy}${suffix}`;
    assert(
      links.some(
        (link) =>
          link.origin === new URL(origin).origin &&
          (staticSite
            ? normalizePath(link.pathname) === normalizePath(path)
            : link.pathname === path),
      ),
      `${app}${route}: missing ${path} link`,
    );
  }
  if (route.includes("privacy-policy")) {
    assert(
      html.includes("varunteja007006@gmail.com"),
      `${app}${route}: contact required`,
    );
    if (["expense-tracker", "cortex-ai"].includes(app)) {
      for (const disclosure of [
        "openid",
        "email",
        "profile",
        "OAuth tokens",
        "myaccount.google.com/connections",
      ]) {
        assert(
          html.includes(disclosure),
          `${app}${route}: missing ${disclosure}`,
        );
      }
    }
  }
  console.log(`PASS ${app} ${route}`);
}
