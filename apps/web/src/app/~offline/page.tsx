'use client';

import Image from 'next/image';

import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="bg-background flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mx-auto max-w-3xl space-y-10">
        <div className="bg-muted/50 mx-auto flex h-24 w-24 items-center justify-center rounded-full backdrop-blur-sm">
          <WifiOff className="text-muted-foreground h-10 w-10" />
        </div>

        <div className="space-y-4">
          <h1 className="text-foreground text-4xl font-extrabold tracking-tight sm:text-6xl">
            You are offline.
          </h1>
          <p className="text-muted-foreground text-xl">
            Please connect to the internet to shop our latest collections.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2">
          {[1, 2].map((idx) => (
            <div
              key={idx}
              className="relative flex aspect-[3/4] w-full animate-pulse items-center justify-center overflow-hidden rounded-3xl border border-black/10 bg-zinc-100 shadow-lg dark:border-white/10 dark:bg-zinc-900"
            >
              <Image
                src="https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp"
                alt="Fashion Friday"
                width={96}
                height={96}
                className="object-contain opacity-30 dark:invert"
                priority
              />
            </div>
          ))}
        </div>

        <div className="pt-8">
          <button
            onClick={() => {
              window.location.reload();
            }}
            className="bg-foreground text-background hover:bg-foreground/90 rounded-full px-10 py-4 text-lg font-medium transition-transform hover:scale-105 active:scale-95"
          >
            Retry Connection
          </button>
        </div>
      </div>
    </div>
  );
}
