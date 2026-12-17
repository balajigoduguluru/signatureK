import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";
import { getNextConfigSecurityHeaders } from "./src/lib/security/headers";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  serverExternalPackages: ["pino", "ioredis", "pdfkit", "swagger-ui-dist"],
  outputFileTracingIncludes: {
    "/api/docs/**": [
      "./node_modules/swagger-ui-dist/**",
      "../node_modules/swagger-ui-dist/**",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: getNextConfigSecurityHeaders(),
      },
    ];
  },
};

const shouldWrapWithSentry =
  process.env.NODE_ENV === "production" ||
  Boolean(process.env.SENTRY_AUTH_TOKEN);

export default shouldWrapWithSentry
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      silent: true,
      sourcemaps: {
        disable: !process.env.SENTRY_AUTH_TOKEN,
      },
      telemetry: false,
      webpack: {
        treeshake: {
          removeDebugLogging: true,
        },
      },
    })
  : nextConfig;
