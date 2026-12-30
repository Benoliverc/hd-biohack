"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { reportClientError } from "@/lib/clientErrorReporter";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useI18n();

  useEffect(() => {
    console.error("Baseline route error boundary:", error);
    reportClientError({
      source: "route_boundary",
      message: error?.message || "Route error",
      digest: error?.digest,
    });
  }, [error]);

  return (
    <div
      className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center px-4 py-10 text-center"
      data-testid="app-error-boundary"
    >
      <div className="w-full rounded-2xl border border-border bg-elevated p-6 shadow-soft">
        <h1 className="text-lg font-semibold text-fg">
          {locale === "nl"
            ? "Er ging iets mis op deze pagina"
            : "Something went wrong on this page"}
        </h1>
        <p className="mt-2 text-sm text-fg-secondary">
          {locale === "nl"
            ? "Je gegevens zijn veilig. Probeer het opnieuw of ga terug naar Vandaag."
            : "Your saved data is safe. Try again or return to Today."}
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-growth px-5 py-2.5 text-sm font-semibold text-fg-inverse hover:bg-growth-deep"
          >
            {locale === "nl" ? "Opnieuw proberen" : "Try again"}
          </button>
          <Link
            href="/transits"
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-canvas px-5 py-2.5 text-sm font-medium text-fg hover:bg-sunken"
          >
            {locale === "nl" ? "Naar Vandaag" : "Go to Today"}
          </Link>
        </div>
      </div>
    </div>
  );
}
