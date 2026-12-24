'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { useBrands } from '@/features/brand';
import { useCart } from '@/features/cart';
import { getBrandLogo } from '@/lib/brand-logo';
import { getRecentlyViewedProducts, type RecentlyViewedItem } from '@/lib/recently-viewed';
import { toast } from 'sonner';

const DEV_PREVIEW_ITEMS: RecentlyViewedItem[] = [
  {
    id: 'dev-1',
    slug: 'nike-shox-r4-university-red',
    name: 'Nike Shox R4 University Red',
    image: '/images/bg-hero.png',
    price: 2699,
    ogPrice: 5999,
    rating: 4.5,
    brandName: 'Nike',
    brandLogo: 'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp',
  },
  {
    id: 'dev-2',
    slug: 'saucony-omni-9-trainers',
    name: 'Saucony Omni 9 Trainers',
    image: '/images/refferal/hero.png',
    price: 2999,
    ogPrice: 6499,
    rating: 4.8,
    brandName: 'Saucony',
    brandLogo: null,
  },
  {
    id: 'dev-3',
    slug: 'adidas-adizero-sl-black',
    name: 'Adidas Adizero SL Running',
    image: '/images/bg-hero.png',
    price: 3499,
    ogPrice: 7999,
    rating: 4.3,
    brandName: 'Adidas',
    brandLogo: null,
  },
  {
    id: 'dev-4',
    slug: 'new-balance-9060-grey',
    name: 'New Balance 9060 Classic Grey',
    image: '/images/refferal/hero.png',
    price: 3999,
    ogPrice: 8999,
    rating: 4.9,
    brandName: 'New Balance',
    brandLogo: null,
  },
];

export default function RecentlyViewedSection() {
  const [items, setItems] = useState<RecentlyViewedItem[]>([]);
  const { brands } = useBrands();
  const { addItem } = useCart();

  const handleAddToCart = (e: React.MouseEvent, item: RecentlyViewedItem) => {
    e.preventDefault();
    e.stopPropagation();
    void addItem({
      productId: item.id,
      size: 'Standard',
      quantity: 1,
      product: {
        id: item.id,
        name: item.name,
        slug: item.slug,
        mainImage: item.image,
        sellingPrice: item.price,
        ogPrice: item.ogPrice ?? item.price,
        brand: item.brandName ? [item.brandName] : [],
        totalStock: 10,
      },
    });
    toast.success(`Added ${item.name} to bag`);
  };

  useEffect(() => {
    const stored = getRecentlyViewedProducts();
    if (stored.length > 0) {
      setItems(stored);
    } else if (process.env.NODE_ENV === 'development') {
      setItems(DEV_PREVIEW_ITEMS);
    }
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
      <style>{`
        @keyframes rv-card-shine {
          0% {
            transform: translateX(-160%) skewX(-22deg);
            opacity: 0;
          }
          18% {
            opacity: 1;
          }
          48% {
            transform: translateX(180%) skewX(-22deg);
            opacity: 1;
          }
          49%, 100% {
            transform: translateX(180%) skewX(-22deg);
            opacity: 0;
          }
        }
        .rv-card-shine {
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.08) 25%,
            rgba(255, 255, 255, 0.45) 50%,
            rgba(255, 255, 255, 0.08) 75%,
            transparent 100%
          );
          animation: rv-card-shine 4s ease-in-out infinite;
        }
        .dark .rv-card-shine {
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(0, 0, 0, 0.03) 25%,
            rgba(0, 0, 0, 0.14) 50%,
            rgba(0, 0, 0, 0.03) 75%,
            transparent 100%
          );
        }
      `}</style>

      <div className="container mx-auto px-4 lg:px-6">
        <h2
          id="recently-viewed-heading"
          className="text-foreground mb-4 text-xs font-black tracking-[0.22em] uppercase sm:text-sm"
        >
          Recently Viewed
        </h2>

        <div className="scrollbar-hide -mx-4 flex gap-3.5 overflow-x-auto px-4 py-2 sm:mx-0 sm:gap-4 sm:px-0">
          {items.map((item, index) => {
            const isRed = index % 2 === 0;
            const hasOgPrice = typeof item.ogPrice === 'number' && item.ogPrice > item.price;

            // Resolve brand logo even for older localStorage entries
            const matchedBrand =
              brands.find(
                (b) =>
                  item.brandName &&
                  b.name.toLowerCase().trim() === item.brandName.toLowerCase().trim(),
              ) ||
              brands.find((b) => item.name.toLowerCase().includes(b.name.toLowerCase().trim()));
            const resolvedBrandName = item.brandName || matchedBrand?.name || '';
            const resolvedBrandLogo =
              item.brandLogo ||
              (resolvedBrandName ? getBrandLogo(resolvedBrandName, brands) : null) ||
              matchedBrand?.logo ||
              null;

            return (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="group relative flex w-52 shrink-0 flex-col pt-3 sm:w-60"
              >
                {/* Top-Left Angled Brand Logo (transparent, no bg/border) */}
                {(resolvedBrandLogo || resolvedBrandName) && (
                  <div className="pointer-events-none absolute top-0 left-1 z-30 flex h-7 min-w-14 -skew-x-[16deg] items-center justify-center px-2 text-foreground">
                    {resolvedBrandLogo ? (
                      <img
                        src={resolvedBrandLogo}
                        alt={resolvedBrandName || 'Brand'}
                        className="h-4.5 w-10 skew-x-[16deg] object-contain brightness-0 dark:invert"
                      />
                    ) : (
                      <span className="skew-x-[16deg] text-[9px] font-black tracking-wider uppercase">
                        {resolvedBrandName}
                      </span>
                    )}
                  </div>
                )}

                {/* Alternating Red (#CC0000) & Blue (#0052FF) Outer Card Shell */}
                <div
                  className={`relative flex flex-col overflow-hidden p-2.5 pt-5 text-white shadow-md transition-transform duration-300 group-hover:scale-[0.985] ${
                    isRed ? 'bg-[#CC0000]' : 'bg-[#0052FF]'
                  }`}
                  style={{
                    clipPath:
                      'polygon(0 18px, 34% 18px, 42% 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)',
                  }}
                >
                  {/* Full-card diagonal shining sweep */}
                  <span
                    aria-hidden="true"
                    className="rv-card-shine pointer-events-none absolute inset-y-0 -left-full z-20 w-full"
                  />

                  {/* Framed 3:4 Product Image */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                    <img
                      src={item.image || '/images/placeholder.png'}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  {/* Clean Bottom Text Section (no stars, no brand label, 1-line name, price + OG price) */}
                  <div className="relative z-10 space-y-1 px-0.5 pt-2.5 pb-1">
                    <p className="truncate text-xs font-black tracking-tight uppercase sm:text-[13px]">
                      {item.name}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <div className="flex min-w-0 items-baseline gap-1.5">
                        <span className="text-sm font-black sm:text-base">
                          ₹{item.price.toLocaleString('en-IN')}
                        </span>
                        {hasOgPrice && (
                          <span className="text-[10px] font-semibold line-through opacity-50">
                            ₹{item.ogPrice!.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          handleAddToCart(e, item);
                        }}
                        className="relative z-30 flex h-7 shrink-0 -skew-x-[14deg] cursor-pointer items-center justify-center bg-white px-2.5 text-[10px] font-black tracking-wider text-black uppercase shadow-xs transition-colors hover:bg-zinc-200 active:scale-95"
                      >
                        <span className="skew-x-[14deg]">+ ADD</span>
                      </button>
                    </div>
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
