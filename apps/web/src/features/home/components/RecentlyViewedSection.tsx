'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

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

        <div className="scrollbar-hide -mx-4 flex gap-3 overflow-x-auto px-4 py-1 pb-2 sm:mx-0 sm:gap-4 sm:px-1">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/product/${item.slug}`}
              className="group bg-background flex w-44 shrink-0 -skew-x-[6deg] flex-col overflow-hidden transition-transform duration-300 hover:scale-[0.98] sm:w-52"
            >
              <div className="bg-foreground/5 relative aspect-[3/4] w-full overflow-hidden">
                <img
                  src={item.image || '/images/placeholder.png'}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full scale-[1.22] skew-x-[6deg] object-cover object-center transition-transform duration-300 group-hover:scale-[1.26]"
                />
              </div>
              <div className="skew-x-[6deg] px-2 pt-2.5 pb-1">
                <p className="text-foreground truncate text-xs font-semibold sm:text-sm">
                  {item.name}
                </p>
                <p className="text-foreground/80 mt-0.5 text-xs font-bold sm:text-sm">
                  ₹{item.price.toLocaleString('en-IN')}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
