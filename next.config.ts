import { readdirSync } from "node:fs";
import type { NextConfig } from "next";

// Only the public site origin belongs in browser-visible environment variables.
for (const name of Object.keys(process.env)) {
  if (name.startsWith("NEXT_PUBLIC_") && /SECRET|TOKEN|PASSWORD|PRIVATE|DATABASE|SERVICE_ROLE|API_KEY/i.test(name)) {
    throw new Error("Private configuration must use server-only environment variables.");
  }
}

const isProd = process.env.NODE_ENV === "production";

if (isProd) {
  const files = readdirSync("public", { recursive: true, encoding: "utf8" });
  if (files.some(path => /(?:^|[/\\])(?:\.env(?:\.|$)|\.git(?:[/\\]|$))|\.(?:map|bak|dump|sql|pem|key|sqlite|backup|log)$/i.test(path))) {
    throw new Error("Remove private files from public before building.");
  }
}

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),

];

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
