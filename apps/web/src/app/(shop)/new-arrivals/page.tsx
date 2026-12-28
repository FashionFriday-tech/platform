import React from 'react';
import type { Metadata } from 'next';

import { getNewArrivalsProducts } from '@/data/filter-engine';
import { CatalogueClient } from '@/features/catalogue';
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildPageMetadata,
  SITE_URL,
} from '@/lib/seo';

// Production standard: 1h ISR cache, updated instantly via on-demand tag revalidation
export const revalidate = 604800;

export async function generateMetadata(): Promise<Metadata> {
  const products = await getNewArrivalsProducts(6, 0).catch(() => []);
  const productImages = products
    .map((p) => p.media?.mainImage)
    .filter((img): img is string => Boolean(img?.trim()));

  const baseMeta = buildPageMetadata({
    title: 'New Arrivals — Latest Streetwear & Sneaker Drops',
    description:
      'Explore the freshest drops at Fashion Friday. Shop newly arrived sneakers, streetwear, watches, and oversized apparel across India.',
    path: '/new-arrivals',
    image: productImages[0] || undefined,
  });

  if (productImages.length > 1 && baseMeta.openGraph) {
    baseMeta.openGraph.images = productImages.slice(0, 4).map((url) => ({
      url,
      alt: 'New Arrivals at Fashion Friday',
    }));
  }

  return baseMeta;
}

export default async function NewArrivalsPage() {
  // Fetch initial batch of newest arrivals (dynamic pagination loads subsequent pages on demand)
  const products = await getNewArrivalsProducts(24, 0);
  const topProducts = products.slice(0, 8);
  const productImages = topProducts
    .map((p) => p.media?.mainImage)
    .filter((img): img is string => Boolean(img?.trim()));

  const collectionJsonLd = buildCollectionJsonLd({
    name: 'New Arrivals',
    description: 'Latest streetwear, sneakers, watches & apparel drops at Fashion Friday.',
    path: '/new-arrivals',
    images: productImages,
    items: topProducts.map((p) => ({
      name: p.name,
      url: `${SITE_URL}/product/${p.slug}`,
      image: p.media?.mainImage,
    })),
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'New Arrivals', path: '/new-arrivals' },
  ]);

  return (
    <div className="flex w-full flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {/* Hero Section aligned with the product grid to avoid sidebar overlap */}
      <div className="w-full max-w-none px-4 pt-2 sm:pt-4 md:px-8 md:pt-24 xl:px-10 2xl:px-14">
        <div className="w-full lg:pl-80">
          <section className="relative flex h-[35svh] w-full items-center justify-center overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-neutral-900 via-neutral-950 to-black md:h-[45svh]">
            <div className="from-background/50 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />

            <div className="relative z-10 px-4 text-center">
              <span className="mb-2.5 inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-black tracking-widest text-white uppercase">
                Just Dropped
              </span>
              <h1 className="text-5xl font-black tracking-tighter text-white uppercase italic drop-shadow-lg md:text-7xl">
                New Arrivals
              </h1>
              <p className="mx-auto mt-3 max-w-md text-xs font-medium text-neutral-400 md:text-sm">
                The freshest luxury apparel, hype sneakers, and exclusive designer drops.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Catalogue Grid with dynamic pagination & all categories */}
      <CatalogueClient categorySlug="all" initialProducts={products} isNewArrivals />
    </div>
  );
}
