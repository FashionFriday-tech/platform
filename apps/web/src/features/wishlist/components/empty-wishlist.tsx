import React from 'react';
import Link from 'next/link';

import { ArrowUpRightIcon, HeartIcon } from '@ff/ui';

export function EmptyWishlist() {
  return (
    <div className="flex min-h-[55svh] flex-col items-center justify-center px-4 py-12 text-center">
      <div className="border-border/60 bg-background-muted/30 relative flex w-full max-w-md flex-col items-center rounded-tl-[2.5rem] rounded-tr-lg rounded-br-[2.5rem] rounded-bl-lg border px-6 py-12 shadow-sm">
        <span
          aria-hidden="true"
          className="bg-brand absolute top-4 left-4 h-1.5 w-1.5 rounded-full"
        />
        <div className="border-border/60 bg-background mb-6 flex h-16 w-16 -skew-x-[12deg] items-center justify-center rounded-tl-2xl rounded-tr-xs rounded-br-2xl rounded-bl-xs border shadow-inner">
          <HeartIcon size={28} className="text-brand skew-x-[12deg]" />
        </div>

        <h2 className="text-foreground text-2xl font-black tracking-tighter uppercase italic">
          Your Vault Is Empty
        </h2>
        <p className="text-foreground-subtle mt-2 max-w-xs text-xs leading-relaxed font-medium">
          Save your favorite sneakers, oversized fits, and drops here so you never miss a restock.
        </p>

        <div className="group relative mt-8 inline-flex">
          <span
            aria-hidden="true"
            className="border-foreground/60 pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] rounded-tl-lg rounded-tr-xs rounded-br-lg rounded-bl-xs border transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5"
          />
          <Link
            href="/products"
            className="bg-foreground text-background relative z-10 inline-flex -skew-x-[12deg] items-center gap-2 rounded-tl-lg rounded-tr-xs rounded-br-lg rounded-bl-xs px-7 py-3 text-xs font-black tracking-widest uppercase transition-transform active:scale-95"
          >
            <span className="flex skew-x-[12deg] items-center gap-2">
              Explore Drops
              <ArrowUpRightIcon size={14} />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
