import { execSync } from "node:child_process";

/** @type {import('next').NextConfig} */
const isMobile = process.env.BUILD_TARGET === "mobile";
const MOBILE_PROD_API_URL = "https://api-production-7527.up.railway.app";

function resolveAppBuild() {
  const explicit = (
    process.env.NEXT_PUBLIC_APP_BUILD ||
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GITHUB_SHA ||
    ""
  ).trim();
  if (explicit) return explicit.slice(0, 7);
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim() || "dev";
  } catch {
    return "dev";
  }
}

const APP_BUILD = resolveAppBuild();
const APP_BUILD_DATE = new Date().toISOString().slice(0, 10);

let mobileApiUrl = MOBILE_PROD_API_URL;
if (isMobile) {
  const configured = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
  if (configured) {
    if (!/^https:\/\//i.test(configured)) {
      throw new Error(
        `[build:mobile] NEXT_PUBLIC_API_URL must be an absolute https:// URL (got "${configured}").`
      );
    }
    mobileApiUrl = configured;
  }
}

const nextConfig = isMobile
  ? {
      output: "export",
      images: { unoptimized: true },
      trailingSlash: true,
      experimental: {
        optimizePackageImports: ["lucide-react"],
      },
      env: {
        NEXT_PUBLIC_API_URL: mobileApiUrl,
        NEXT_PUBLIC_APP_BUILD: APP_BUILD,
        NEXT_PUBLIC_APP_BUILD_DATE: APP_BUILD_DATE,
      },
    }
  : {
      experimental: {
        optimizePackageImports: ["lucide-react"],
      },
      env: {
        NEXT_PUBLIC_APP_BUILD: APP_BUILD,
        NEXT_PUBLIC_APP_BUILD_DATE: APP_BUILD_DATE,
      },
      async headers() {
        return [
          {
            source: "/:path*",
            headers: [
              { key: "X-Frame-Options", value: "DENY" },
              { key: "X-Content-Type-Options", value: "nosniff" },
              { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
              { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
              {
                key: "Strict-Transport-Security",
                value: "max-age=31536000; includeSubDomains",
              },
            ],
          },
        ];
      },
      async rewrites() {
        // Local/dev only: proxy /api/backend → FastAPI on this machine.
        // Production (Vercel): set NEXT_PUBLIC_API_URL to the Railway HTTPS URL —
        // do NOT rely on a 127.0.0.1 rewrite (it cannot reach the user's laptop).
        const enableRewrite =
          process.env.NODE_ENV === "development" ||
          process.env.ENABLE_API_REWRITE === "true";
        if (!enableRewrite) {
          return [];
        }
        const dest = (
          process.env.BACKEND_REWRITE_URL || "http://127.0.0.1:8000"
        ).replace(/\/$/, "");
        return [
          {
            source: "/api/backend/:path*",
            destination: `${dest}/:path*`,
          },
        ];
      },
    };

export default nextConfig;
