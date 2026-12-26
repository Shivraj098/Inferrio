import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Stop `next dev` from generating AGENTS.md; only assignment-required Markdown files belong in this repo.
  agentRules: false,
  // inlineCss removes the render-blocking stylesheet request, which helps first paint on slow mobile connections.
  experimental: { agentUpgrade: false, agentFeedback: false, inlineCss: true },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default nextConfig;
