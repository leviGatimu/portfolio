import type { NextConfig } from "next";
import path from "path";

const projectRoot = path.join(__dirname);

const nextConfig: NextConfig = {
  turbopack: {
    root: projectRoot,
  },

  // Self-hosted on cPanel/Passenger: ship a self-contained server bundle so the
  // host never runs `npm install` or `next build`. See DEPLOYMENT.md.
  output: "standalone",
  outputFileTracingRoot: projectRoot,

  // Set by CI to the commit SHA. Lets the client hard-reload instead of
  // requesting chunks from a release that is no longer being served.
  deploymentId: process.env.DEPLOYMENT_ID || undefined,

  poweredByHeader: false,

  images: {
    // Every image is a file in /public that only changes with a deploy, and each
    // deploy starts with an empty cache, so a long TTL only saves CPU.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  experimental: {
    // Shared hosting: one sharp thread keeps image resizing inside CPU/RAM limits.
    imgOptConcurrency: 1,
  },

  async redirects() {
    // One canonical host for search engines; www is served by the same app.
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.levigatimu.com" }],
        destination: "https://levigatimu.com/:path*",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
