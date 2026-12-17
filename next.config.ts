import type { NextConfig } from "next";
import { privatePaths } from "./src/lib/brand";

const config: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), clipboard-read=(self)" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'" },
      ],
    }, ...privatePaths.map(path => ({
      source: path + "/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }))];
  },
};

export default config;
