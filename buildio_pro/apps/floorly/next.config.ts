import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/floorly-convex-backend"],
  // Dev-only: hosts allowed to load dev assets (Tailscale IP/name + LAN IP for phone testing)
  allowedDevOrigins: ["100.80.12.18", "fedora-personal.tail4fb41e.ts.net", "192.168.0.105"],
};
export default config;
