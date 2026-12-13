import type { NextConfig } from "next";

const config: NextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/floorly-convex-backend"],
};
export default config;
