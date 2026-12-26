import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  transpilePackages: ["@workspace/ui"],
  // Dev-only: hosts allowed to load dev assets (Tailscale IP/name + LAN IP for phone testing)
  allowedDevOrigins: [
    "100.80.12.18",
    "fedora-personal.tail4fb41e.ts.net",
    "192.168.0.105",
    ...(process.env.TRUSTED_ORIGINS?.split(",")
      .map((origin) => origin.trim())
      .filter(Boolean)
      .map((origin) => {
        try {
          return new URL(origin).hostname;
        } catch {
          return origin;
        }
      }) ?? []),
  ],
};

export default nextConfig;
