import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { getNewArrivalsProducts, getSearchResults } from '@/data/filter-engine';
import { CatalogueClient, getCatalogueCampaigns } from '@/features/catalogue';
import { buildPageMetadata } from '@/lib/seo';

import { ProductsSearchHeader } from './products-search-header';

// Production standard: 1h ISR cache, updated instantly via on-demand tag revalidation
export const revalidate = 604800;

interface ProductsPageProps {
  searchParams: Promise<{
    q?: string;
    search?: string;
    query?: string;
  }>;
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const params = await searchParams;
  const raw = params.q || params.search || params.query || '';
  const query = raw.trim();

  if (!query) {
    return buildPageMetadata({
      title: 'Products Catalogue',
      description:
        'Explore trending sneakers, streetwear, watches, and clogs at Fashion Friday. Free prepaid shipping & pan-India Cash on Delivery (COD).',
      path: '/products',
    });
  }

  return {
    ...buildPageMetadata({
      title: `Products: "${query}"`,
      description: `Shop products matching "${query}" at Fashion Friday. Trending sneakers, streetwear, watches, and clogs with pan-India COD.`,
      path: `/products?q=${encodeURIComponent(query)}`,
      noIndex: true,
    }),
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const rawQuery = (params.q || params.search || params.query || '').trim();

  let products = [];
  let total = 0;
  let didYouMean: string | undefined;
  let isFallback = false;

  const [campaigns, initialData] = await Promise.all([
    getCatalogueCampaigns(),
    rawQuery ? getSearchResults(rawQuery, 100) : getNewArrivalsProducts(24, 0),
  ]);

  if (rawQuery) {
    const searchData = initialData as Awaited<ReturnType<typeof getSearchResults>>;
    products = searchData.products;
    total = searchData.total;
    didYouMean = searchData.didYouMean;
    isFallback = Boolean(searchData.isFallback);

    if (products.length === 0) {
      products = await getNewArrivalsProducts(24);
      total = products.length;
      isFallback = true;
    }
  } else {
    products = initialData as Awaited<ReturnType<typeof getNewArrivalsProducts>>;
    total = products.length;
  }

  const contextCategory = rawQuery
    ? products.length > 0
      ? products[0].categoryId || 'all'
      : 'all'
    : 'all';

  return (
    <div className="flex w-full flex-col">
      <h1 className="sr-only">
        {rawQuery ? `Search results for ${rawQuery}` : 'Products Catalogue'}
      </h1>
      {/* Top sticky search input bar next to header */}
      <ProductsSearchHeader
        initialQuery={rawQuery}
        total={total}
        didYouMean={didYouMean}
        isFallback={isFallback}
      />

      {/* Catalogue Grid or Zero State */}
      {products.length > 0 ? (
        <CatalogueClient
          categorySlug={contextCategory}
          initialProducts={products}
          initialCampaigns={campaigns}
        />
      ) : (
        <div className="w-full max-w-none px-4 py-16 sm:py-24 md:px-8 xl:px-10 2xl:px-14">
          <div className="flex w-full flex-col items-center justify-center text-center lg:pl-80">
            <div className="bg-foreground/5 text-foreground/40 mb-6 flex h-20 w-20 items-center justify-center rounded-full">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
                <line x1="8" y1="11" x2="14" y2="11" />
              </svg>
            </div>

            <h2 className="text-foreground text-2xl font-black tracking-tight uppercase md:text-3xl">
              No matching products
            </h2>
            <p className="text-foreground/60 mt-2 max-w-md text-sm">
              We couldn't find anything matching "{rawQuery}". Try checking for spelling mistakes or
              explore our latest drops.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <div className="group relative inline-flex">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                />
                <Link
                  href="/products"
                  className="relative z-10 inline-flex -skew-x-[12deg] items-center justify-center border border-zinc-800 bg-black px-6 py-3 text-xs font-black tracking-widest text-white uppercase shadow-lg transition-all hover:border-zinc-600 active:scale-95 dark:border-zinc-300 dark:bg-white dark:text-black dark:hover:border-zinc-100"
                >
                  <span className="skew-x-[12deg]">View All Products</span>
                </Link>
              </div>
              <div className="group relative inline-flex">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                />
                <Link
                  href="/new-arrivals"
                  className="relative z-10 inline-flex -skew-x-[12deg] items-center justify-center border border-zinc-800 bg-white px-6 py-3 text-xs font-black tracking-widest text-black uppercase shadow-lg transition-all hover:bg-zinc-100 active:scale-95 dark:border-zinc-300 dark:bg-black dark:text-white dark:hover:bg-zinc-900"
                >
                  <span className="skew-x-[12deg]">Browse New Arrivals</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
