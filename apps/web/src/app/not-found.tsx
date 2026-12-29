'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ArrowLeftIcon } from '@ff/ui';

export default function NotFound() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main
      suppressHydrationWarning
      className="relative flex min-h-[calc(100svh-5rem)] w-full flex-col items-center justify-center overflow-hidden px-4 py-16"
    >
      {/* Background Monumental 404 Text with Premium Streetwear Font & Subtle Balanced Visibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
      >
        <span
          suppressHydrationWarning
          className="bg-gradient-to-b from-zinc-400 via-zinc-300 to-zinc-200 bg-clip-text font-sans text-[58vw] leading-none font-black tracking-tighter text-transparent opacity-45 sm:text-[48vw] md:text-[40vw] lg:text-[440px] dark:from-zinc-700 dark:via-zinc-800 dark:to-zinc-900"
        >
          404
        </span>
      </div>

      {/* Foreground Center Content */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center text-center">
        {/* Subtle Category Tag */}
        <span className="mb-4 inline-block -skew-x-[12deg] rounded-sm bg-[#FF0000] px-3 py-1 text-[10px] font-black tracking-[0.25em] text-white uppercase">
          <span className="inline-block skew-x-[12deg]">Page Not Found</span>
        </span>

        {/* Main Headline */}
        <h1
          suppressHydrationWarning
          className="text-foreground mb-4 text-3xl font-black tracking-tighter uppercase italic sm:text-5xl md:text-6xl"
        >
          Looks Like You&apos;re Lost
        </h1>

        {/* Dynamic Missing Page Path (hydrated safely on client only) */}
        {mounted && pathname && (
          <div className="border-border/80 bg-background/80 text-foreground-muted rounded-border mb-5 inline-flex -skew-x-[12deg] items-center border px-4 py-1.5 font-mono text-xs backdrop-blur-sm">
            <span className="flex skew-x-[12deg] items-center gap-2">
              <span className="bg-destructive h-1.5 w-1.5 animate-pulse rounded-full" />
              <span className="max-w-[260px] truncate sm:max-w-md">{pathname}</span>
            </span>
          </div>
        )}

        {/* Subtitle Message */}
        <p className="text-foreground-muted mb-8 max-w-md text-xs leading-relaxed font-medium sm:text-sm">
          This page doesn&apos;t exist or may have been moved. Head back home or browse our latest
          drops.
        </p>

        {/* Action Buttons matching site standard skewed rounded-border style */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="group relative inline-flex">
            <span
              aria-hidden="true"
              className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
            />
            <Link
              href="/"
              className="bg-foreground text-background border-foreground rounded-border relative z-10 inline-flex -skew-x-[12deg] items-center justify-center border px-7 py-3 text-xs font-black tracking-widest uppercase shadow-lg transition-all hover:opacity-90 active:scale-95 sm:px-8 sm:py-3.5"
            >
              <span className="flex skew-x-[12deg] items-center gap-2">
                <ArrowLeftIcon className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                <span>Go To Home</span>
              </span>
            </Link>
          </div>

          <Link
            href="/products"
            className="border-border bg-background text-foreground hover:border-foreground rounded-border inline-flex -skew-x-[12deg] items-center justify-center border px-7 py-3 text-xs font-black tracking-widest uppercase transition-all active:scale-95 sm:px-8 sm:py-3.5"
          >
            <span className="inline-block skew-x-[12deg]">Browse Drops</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
