---
model: gpt-6.3-astra
last-updated: 13-12-2026
user: varun
---

# Book Google sign-in

Book uses Better Auth on its dedicated Convex deployment. The homepage and policy pages are public. Opening any library route or calling a library function requires a session linked to Google. Existing password credentials cannot sign in. All signed-in readers still share the same topics, folders and books.

## Configure development

1. In [Google Auth Platform](https://console.cloud.google.com/auth/clients), use a web application client with the exact authorized redirect URI `http://localhost:3017/api/auth/callback/google`. Add test users if the Google project is in testing.
2. In [Book's development deployment](https://dashboard.convex.dev/t/varunteja007006/book-convex-backend/dashing-mongoose-518/settings/environment-variables), set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Keep `SITE_URL=http://localhost:3017` and the existing `BETTER_AUTH_SECRET`. Never expose these secrets in public frontend variables.
3. Check that the frontend points to the same deployment using `NEXT_PUBLIC_CONVEX_URL` and `NEXT_PUBLIC_CONVEX_SITE_URL`. The Next.js auth route forwards the callback to Convex.
4. Open a library link while signed out, continue with Google and check that the link reopens. Confirm that the sidebar displays the signed-in reader and that signing out prevents access to the library.

The library stays closed while either Google credential is missing. To host Book, use its production frontend origin for `SITE_URL` and register the corresponding `/api/auth/callback/google` URI.
