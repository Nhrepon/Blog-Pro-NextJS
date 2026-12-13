import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  compress: true,
  serverExternalPackages: ["better-sqlite3"],
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  async rewrites() {
    return [
      { source: "/:key([a-f0-9]{32}).txt", destination: "/api/indexnow-key/:key" },
      { source: "/.well-known/mcp-server-card", destination: "/api/mcp/server-card" },
      { source: "/.well-known/mcp.json", destination: "/api/mcp/server-card" },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
export default config;
