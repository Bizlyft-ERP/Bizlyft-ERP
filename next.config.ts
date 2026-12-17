import type { NextConfig } from "next";

const API_SERVER = process.env.API_SERVER_URL || "http://localhost:3000";

const nextConfig: NextConfig = {
  async rewrites() {
    if (!process.env.API_SERVER_URL) return [];
    return {
      beforeFiles: [
        {
          source: "/api/:path*",
          destination: `${API_SERVER}/api/:path*`,
        },
      ],
    };
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
