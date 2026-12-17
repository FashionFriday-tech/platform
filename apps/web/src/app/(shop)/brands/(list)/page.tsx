import React from 'react';
import type { Metadata } from 'next';

import { BrandsPage, getBrands } from '@/features/brand';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Shop by Brand — Streetwear, Sneakers & Watches',
  description:
    'Browse all streetwear, sneaker, watch, and luxury accessory brands available at Fashion Friday India.',
  path: '/brands',
});

export default async function Page() {
  const initialBrands = await getBrands();
  return <BrandsPage initialBrands={initialBrands} />;
}
