import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      const prev = config.externals;
      config.externals = [
        ...(Array.isArray(prev) ? prev : prev ? [prev] : []),
        { "node:sqlite": "commonjs node:sqlite" },
      ];
    }
    return config;
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "s3-new.kpr-co.com" },
      { protocol: "https", hostname: "static.neshan.org" },
    ],
  },
  async headers() {
    return [
      {
        // Security headers for every route, including an enforcing CSP.
        // External resources inventoried in code: OpenStreetMap embed iframe
        // (components/MapBox.tsx), CMS images on s3-new.kpr-co.com and
        // static.neshan.org (images.remotePatterns), self-hosted fonts, and
        // same-origin /api fetches only. 'unsafe-inline' is required for
        // Next.js hydration scripts and inline styles; no 'unsafe-eval'
        // (production-safe; `next dev` HMR may need it locally).
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://s3-new.kpr-co.com https://static.neshan.org",
              "font-src 'self' data:",
              "connect-src 'self'",
              "frame-src https://www.openstreetmap.org",
              "media-src 'self'",
              "worker-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'self'",
            ].join("; "),
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
