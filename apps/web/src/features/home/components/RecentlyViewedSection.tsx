'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { StarIcon } from '@ff/ui';

import { getRecentlyViewedProducts, type RecentlyViewedItem } from '@/lib/recently-viewed';

export default function RecentlyViewedSection() {
  const [items, setItems] = useState<RecentlyViewedItem[]>([]);

  useEffect(() => {
    setItems(getRecentlyViewedProducts());
  }, []);

  // Hide completely for first-time visitors and during SSR
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="recently-viewed-heading"
      className="w-full py-8 transition-colors duration-300 sm:py-10"
    >
      <div className="container mx-auto px-4 lg:px-6">
        <h2
          id="recently-viewed-heading"
          className="text-foreground mb-4 text-xs font-black tracking-[0.22em] uppercase sm:text-sm"
        >
          Recently Viewed
        </h2>

        <div className="scrollbar-hide -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:gap-4 sm:px-0">
          {items.map((item) => {
            const hasOgPrice = typeof item.ogPrice === 'number' && item.ogPrice > item.price;
            const ratingValue =
              typeof item.rating === 'number' && item.rating > 0 ? item.rating : null;

            return (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="group border-border/60 relative aspect-[3/4] w-52 shrink-0 overflow-hidden rounded-none border bg-zinc-900 shadow-sm transition-transform duration-300 hover:scale-[0.985] sm:w-60"
              >
                {/* Full-bleed Product Image */}
                <img
                  src={item.image || '/images/placeholder.png'}
                  alt={item.name}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />

                {/* Top dark gradient so overlaid title/stars/price pop cleanly */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-black/80 via-black/35 to-transparent" />

                {/* Sharp Top-Right Brand Logo Notch */}
                {(item.brandLogo || item.brandName) && (
                  <div className="pointer-events-none absolute top-0 right-0 z-20 flex h-10 min-w-16 items-center justify-center rounded-none bg-white px-2.5 py-1.5 shadow-sm">
                    {item.brandLogo ? (
                      <img
                        src={item.brandLogo}
                        alt={item.brandName || 'Brand'}
                        className="h-5 w-11 object-contain brightness-0"
                      />
                    ) : (
                      <span className="text-[9px] font-black tracking-wider text-black uppercase">
                        {item.brandName}
                      </span>
                    )}
                  </div>
                )}

                {/* Top-Left Overlaid Text Section with crisp sharp border */}
                <div className="absolute top-2.5 left-2.5 z-10 max-w-[65%] space-y-1.5 border border-white/25 bg-black/50 p-2 backdrop-blur-sm">
                  <p className="line-clamp-2 text-[11px] leading-tight font-bold text-white sm:text-xs">
                    {item.name}
                  </p>

                  {/* Stars Rating */}
                  {ratingValue !== null && (
                    <div className="flex items-center gap-1">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <StarIcon
                            key={star}
                            size={10}
                            className={
                              star <= Math.round(ratingValue)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-white/30'
                            }
                          />
                        ))}
                      </div>
                      <span className="text-[9px] font-bold text-white/90">
                        {ratingValue.toFixed(1)}
                      </span>
                    </div>
                  )}

                  {/* Price + OG Price */}
                  <div className="flex flex-wrap items-baseline gap-1.5 pt-0.5">
                    <span className="text-xs font-black text-emerald-400 sm:text-sm">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    {hasOgPrice && (
                      <span className="text-[10px] font-semibold text-white/55 line-through">
                        ₹{item.ogPrice!.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
