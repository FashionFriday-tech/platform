import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getProductsByBrand } from '@/data/filter-engine';
import { BrandCatalog, getBrandBySlug, getBrands } from '@/features/brand';
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildPageMetadata,
  SITE_URL,
} from '@/lib/seo';

interface Props {
  params: Promise<{ brand: string }>;
}

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const brands = await getBrands();
    return brands.map((b) => ({
      brand: b.slug.toLowerCase(),
    }));
  } catch (err) {
    console.error('Failed to generate static params for brands:', err);
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const brandData = await getBrandBySlug(brand);

  if (!brandData) {
    notFound();
  }

  const brandProducts = await getProductsByBrand(brandData.name, 0, 4).catch(() => []);
  const displayName = brandData.name;
  const canonicalPath = `/brands/${brandData.slug || brand}`;
  const productImages = brandProducts
    .map((p) => p.media?.mainImage)
    .filter((img): img is string => Boolean(img?.trim()));

  const baseMeta = buildPageMetadata({
    title: `Buy ${displayName} Online India`,
    description: `Shop ${displayName} sneakers, streetwear & accessories at Fashion Friday. Pan-India Cash on Delivery (COD) & free prepaid shipping.`,
    path: canonicalPath,
    image: productImages[0] || brandData?.logo || undefined,
    keywords: [displayName, `${displayName} India`, `Buy ${displayName} online`, 'Fashion Friday'],
  });

  if (productImages.length > 1 && baseMeta.openGraph) {
    baseMeta.openGraph.images = productImages.map((url) => ({
      url,
      alt: `${displayName} at Fashion Friday`,
    }));
  }

  return baseMeta;
}

export default async function Page({ params }: Props) {
  const { brand } = await params;
  const brandData = await getBrandBySlug(brand);

  if (!brandData) {
    notFound();
  }

  const brandProducts = await getProductsByBrand(brandData.name, 0, 8).catch(() => []);
  const displayName = brandData.name;
  const canonicalPath = `/brands/${brandData.slug || brand}`;

  const productImages = brandProducts
    .map((p) => p.media?.mainImage)
    .filter((img): img is string => Boolean(img?.trim()));

  const collectionJsonLd = buildCollectionJsonLd({
    name: displayName,
    description: `Shop ${displayName} products at Fashion Friday.`,
    path: canonicalPath,
    images: productImages,
    items: brandProducts.map((p) => ({
      name: p.name,
      url: `${SITE_URL}/product/${p.slug}`,
      image: p.media?.mainImage,
    })),
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Brands', path: '/brands' },
    { name: displayName, path: canonicalPath },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <BrandCatalog brandName={brand} />
    </>
  );
}
