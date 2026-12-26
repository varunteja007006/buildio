/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@workspace/ui"],
  // Dev-only: hosts allowed to load dev assets (Tailscale IP/name + LAN IP for phone testing)
  allowedDevOrigins: ["100.80.12.18", "fedora-personal.tail4fb41e.ts.net", "192.168.0.105"],
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
}

export default nextConfig
