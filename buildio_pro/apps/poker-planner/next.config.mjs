/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/games-convex-backend", "@workspace/game-ui"],
  // Dev-only: hosts allowed to load dev assets (Tailscale IP/name + LAN IP for phone testing)
  allowedDevOrigins: ["100.80.12.18", "fedora-personal.tail4fb41e.ts.net", "192.168.0.105"],
}

export default nextConfig
