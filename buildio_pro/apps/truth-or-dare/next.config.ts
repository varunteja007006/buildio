import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  // Dev-only: hosts allowed to load dev assets (Tailscale IP/name + LAN IP for phone testing)
  allowedDevOrigins: ["100.80.12.18", "fedora-personal.tail4fb41e.ts.net", "192.168.0.105"],
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
