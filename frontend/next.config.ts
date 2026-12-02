import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    // Vercel Services routes /api directly to Python. This proxy is local only.
    return process.env.VERCEL ? [] : [
      { source: "/api/:path*", destination: "http://127.0.0.1:8000/api/:path*" },
    ];
  },
};
export default config;

