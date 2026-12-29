"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Baseline global error boundary:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f7f6f2",
          color: "#1a1f1c",
          fontFamily: "Inter, system-ui, -apple-system, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            background: "#ffffff",
            border: "1px solid #e2dfd7",
            borderRadius: "16px",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "18px", fontWeight: 600, margin: 0 }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: "14px", color: "#525c56", marginTop: "8px", lineHeight: 1.5 }}>
            Your saved data is safe. Reload to continue using Baseline.
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "10px", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: "44px",
                padding: "10px 20px",
                borderRadius: "12px",
                border: "none",
                background: "#3a5642",
                color: "#f7f6f2",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") window.location.assign("/transits");
              }}
              style={{
                minHeight: "44px",
                padding: "10px 20px",
                borderRadius: "12px",
                border: "1px solid #e2dfd7",
                background: "#f7f6f2",
                color: "#1a1f1c",
                fontWeight: 500,
                fontSize: "14px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              Go to Today
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
