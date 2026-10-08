import { config as loadEnv } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { securityHeaders } from "@saas/security";
import type { NextConfig } from "next";

loadEnv({ path: resolve(process.cwd(), "../../.env") });
loadEnv({ path: resolve(process.cwd(), "../../.env.local") });

const isDev = process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: resolve(dirname(fileURLToPath(import.meta.url)), "../.."),
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    "@saas/api",
    "@saas/auth",
    "@saas/billing",
    "@saas/db",
    "@saas/email",
    "@saas/env",
    "@saas/security",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders({ isDev }).map(({ key, value }) => ({ key, value })),
      },
    ];
  },
};

export default nextConfig;
