import type { JSX } from 'react';
import Image from 'next/image';
import { notFound } from 'next/navigation';

import { getProductsByBrand } from '@/data/filter-engine';
import { CatalogueClient } from '@/features/catalogue';

import { getBrandBySlug } from '../services/queries';
import { BrandHeroBg } from './brand-hero-bg';

interface BrandCatalogProps {
  brandName: string;
}

export async function BrandCatalog({ brandName }: BrandCatalogProps): Promise<JSX.Element> {
  if (!brandName) {
    return notFound();
  }

  // 1. Fetch exact brand metadata (e.g. slug 'nike' -> name 'Nike')
  const brand = await getBrandBySlug(brandName);
  if (!brand) {
    return notFound();
  }

  // 2. Fetch initial batch of products specifically for this brand from API (dynamic pagination loads the rest)
  const brandProducts = await getProductsByBrand(brand.name, 0, 24);

  return (
    <div className="flex w-full flex-col">
      {/* Hero Section aligned with the product grid to avoid sidebar overlap */}
      <div className="w-full max-w-none px-4 pt-2 sm:pt-4 md:px-8 md:pt-24 xl:px-10 2xl:px-14">
        <div className="w-full lg:pl-80">
          <section className="relative flex h-[40svh] w-full items-center justify-center overflow-hidden rounded-[2.5rem] bg-black md:h-[50svh]">
            <BrandHeroBg poster={brand.bgImage || brand.poster} name={brand.name} />

            {/* Corner Markers */}
            <div className="absolute top-4 left-4 h-1.5 w-1.5 bg-white/80 md:top-6 md:left-6" />
            <div className="absolute top-4 right-4 h-1.5 w-1.5 bg-white/80 md:top-6 md:right-6" />
            <div className="absolute bottom-4 left-4 h-1.5 w-1.5 bg-white/80 md:bottom-6 md:left-6" />
            <div className="absolute right-4 bottom-4 h-1.5 w-1.5 bg-white/80 md:right-6 md:bottom-6" />

            {/* Centered Brand Lockup */}
            <div className="relative z-10 flex w-full max-w-2xl flex-row items-center justify-center gap-0.5 px-2 pb-8 sm:gap-1.5 md:gap-2">
              <div className="relative flex h-20 w-36 items-center justify-center sm:h-24 sm:w-48 md:h-28 md:w-56">
                <div className="relative h-full w-full">
                  <Image
                    src="https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp"
                    alt="Fashion Friday"
                    fill
                    sizes="(max-width: 640px) 144px, (max-width: 768px) 192px, 224px"
                    className="object-contain invert"
                  />
                </div>
              </div>

              {/* Bold staggered double-slash (//) streetwear separator */}
              <div
                aria-hidden="true"
                className="flex h-16 shrink-0 items-center justify-center gap-2 sm:h-20 sm:gap-2.5 md:h-24 md:gap-3"
              >
                <span className="block h-11 w-[4px] translate-y-2 rotate-[16deg] bg-white shadow-sm sm:h-14 sm:w-[5px] md:h-16 md:w-[6px]" />
                <span className="block h-11 w-[4px] -translate-y-2 rotate-[16deg] bg-white shadow-sm sm:h-14 sm:w-[5px] md:h-16 md:w-[6px]" />
              </div>

              {brand.logo ? (
                <div className="relative flex h-20 w-36 items-center justify-center sm:h-24 sm:w-48 md:h-28 md:w-56">
                  <h1 className="sr-only">{brand.name}</h1>
                  <div className="relative h-full w-full">
                    <Image
                      src={brand.logo}
                      alt={brand.name}
                      fill
                      sizes="(max-width: 640px) 144px, (max-width: 768px) 192px, 224px"
                      className="object-contain invert"
                    />
                  </div>
                </div>
              ) : (
                <h1 className="text-center text-xl font-black tracking-tighter text-white uppercase italic sm:text-2xl md:text-4xl">
                  {brand.name}
                </h1>
              )}
            </div>

            {/* Bottom Text (Streetwear Style) */}
            <div className="absolute right-0 bottom-6 left-0 flex items-center justify-center px-12">
              <div className="flex w-full max-w-2xl items-center gap-4">
                <div className="h-[2px] flex-1 bg-white/80" />
                <div className="px-2 text-center">
                  <p className="text-[10px] font-black tracking-[0.2em] text-white uppercase md:text-xs">
                    FASHION FRIDAY X {brand.name}
                  </p>
                  <p className="mt-1 text-[9px] font-bold tracking-widest text-white/70 uppercase md:text-[10px]">
                    EXCLUSIVE COLLECTION — {new Date().getFullYear()}
                  </p>
                </div>
                <div className="h-[2px] flex-1 bg-white/80" />
              </div>
            </div>
          </section>
        </div>
      </div>

      <CatalogueClient categorySlug="all" brandName={brand.name} initialProducts={brandProducts} />
    </div>
  );
}
