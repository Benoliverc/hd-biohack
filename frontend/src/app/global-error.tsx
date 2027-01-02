"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { reportClientError } from "@/lib/clientErrorReporter";
import { attemptStaleChunkRecovery, isStaleChunkError } from "@/lib/chunkLoadRecovery";

function isNativePlatformSafe(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [lang, setLang] = useState<"en" | "nl" | "es">("en");

  useEffect(() => {
    if (attemptStaleChunkRecovery(error, { isNative: isNativePlatformSafe() })) {
      return;
    }
    console.error("Baseline global error boundary:", error);
    reportClientError({
      source: "global_boundary",
      message: error?.message || "Global error",
      digest: error?.digest,
    });
    try {
      const docLang = (document.documentElement.lang || "").toLowerCase();
      const stored = (localStorage.getItem("hd-biohack:preferred-locale") || "").toLowerCase();
      if (docLang.startsWith("nl") || stored.startsWith("nl")) {
        setLang("nl");
      } else if (docLang.startsWith("es") || stored.startsWith("es")) {
        setLang("es");
      }
    } catch {
      /* ignore */
    }
  }, [error]);

  return (
    <html lang={lang}>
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
            {lang === "nl"
              ? "Er is iets misgegaan"
              : lang === "es"
                ? "Algo salió mal"
                : "Something went wrong"}
          </h1>
          <p style={{ fontSize: "14px", color: "#525c56", marginTop: "8px", lineHeight: 1.5 }}>
            {lang === "nl"
              ? "Je opgeslagen gegevens zijn veilig. Vernieuw de pagina om verder te gaan in Baseline."
              : lang === "es"
                ? "Tus datos guardados están seguros. Recarga la página para seguir usando Baseline."
                : "Your saved data is safe. Reload to continue using Baseline."}
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "10px", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => {
                if (isStaleChunkError(error) && !isNativePlatformSafe() && typeof window !== "undefined") {
                  window.location.reload();
                  return;
                }
                reset();
              }}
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
              {lang === "nl"
                ? "Opnieuw proberen"
                : lang === "es"
                  ? "Intentar de nuevo"
                  : "Try again"}
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") window.location.assign("/transits/");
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
              {lang === "nl" ? "Naar Today" : lang === "es" ? "Ir a Hoy" : "Go to Today"}
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
