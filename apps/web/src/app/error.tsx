'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const route = typeof window !== 'undefined' ? window.location.pathname : 'unknown';
    console.error('[RouteError]', {
      message: error.message,
      digest: error.digest,
      route,
    });
  }, [error]);

  return (
    <main className="bg-background text-foreground flex min-h-[60vh] flex-col items-center justify-center px-6 py-20 text-center">
      <h1 className="text-2xl font-black tracking-tight uppercase italic sm:text-3xl">
        Page Could Not Load
      </h1>
      <p className="text-foreground-subtle mt-3 max-w-md text-sm">
        We ran into an unexpected error rendering this page.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="bg-foreground text-background px-6 py-2.5 text-xs font-black tracking-widest uppercase"
        >
          Retry
        </button>
        <Link
          href="/"
          className="border-border border px-6 py-2.5 text-xs font-black tracking-widest uppercase"
        >
          Back Home
        </Link>
      </div>
    </main>
  );
}
