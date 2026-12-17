"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: { boundary: "global-error" },
      extra: error.digest ? { digest: error.digest } : undefined,
    });
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-100 p-6 font-sans">
        <div className="max-w-md w-full rounded-2xl border border-neutral-800 bg-neutral-900 p-8 text-center shadow-2xl">
          <h2 className="text-2xl font-serif mb-3 text-amber-400">
            Something went wrong
          </h2>
          <p className="text-sm text-neutral-400 mb-6">
            We encountered an unexpected issue while loading Signature K. Our
            team has been notified.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-lg bg-amber-500 text-neutral-950 text-sm font-semibold hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Reload Studio
          </button>
        </div>
      </body>
    </html>
  );
}
