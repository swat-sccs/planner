// @ts-check
import withSerwistInit from "@serwist/next";

import pkg from "./package.json" with { type: "json" };

const withSerwist = withSerwistInit({
  cacheOnNavigation: false,
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
});

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  // No script-src: Next's inline bootstrap scripts and Plausible would need nonces.
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'",
  },
];

/** @type {import("next").NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Load only the components each page uses.
  experimental: { optimizePackageImports: ["@heroui/react"] },
  env: { NEXT_PUBLIC_APP_VERSION: pkg.version },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default withSerwist(nextConfig);
