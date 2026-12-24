/** @type {import('next').NextConfig} */
const isMobile = process.env.BUILD_TARGET === "mobile";
const MOBILE_PROD_API_URL = "https://api-production-7527.up.railway.app";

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
      },
    }
  : {
      experimental: {
        optimizePackageImports: ["lucide-react"],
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
