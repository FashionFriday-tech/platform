import React from 'react';
import type { Metadata } from 'next';

import { BrandCatalog, getBrandBySlug, getBrands } from '@/features/brand';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';

interface Props {
  params: Promise<{ brand: string }>;
}

export const dynamicParams = true;

function formatLabel(slug: string) {
  return decodeURIComponent(slug)
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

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
  const displayName = brandData?.name || formatLabel(brand);

  return buildPageMetadata({
    title: `Buy ${displayName} Online India`,
    description: `Shop authentic ${displayName} sneakers, streetwear & accessories at Fashion Friday. Pan-India Cash on Delivery (COD), express dispatch & 7-day returns.`,
    path: `/brands/${brand}`,
    image: brandData?.logo || undefined,
    keywords: [displayName, `${displayName} India`, `Buy ${displayName} online`, 'Fashion Friday'],
  });
}

export default async function Page({ params }: Props) {
  const { brand } = await params;
  const brandData = await getBrandBySlug(brand);
  const displayName = brandData?.name || formatLabel(brand);

  const collectionJsonLd = buildCollectionJsonLd({
    name: displayName,
    description: `Shop ${displayName} products at Fashion Friday.`,
    path: `/brands/${brand}`,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Brands', path: '/brands' },
    { name: displayName, path: `/brands/${brand}` },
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
