import React from 'react';
import type { Metadata } from 'next';

import { GuidesHub } from '@/features/guides';
import { buildBreadcrumbJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Buying Guides for Sneakers, Streetwear, Watches & Slides',
  description:
    'Read Fashion Friday buying guides covering UK/EU sneaker sizing, oversized streetwear GSM and fit, watch care, and EVA clogs and slides sizing in India.',
  path: '/guides',
  keywords: [
    'fashion friday buying guides',
    'sneaker buying guide india',
    'oversized streetwear fit guide',
    'watch buying guide',
    'clogs and slides guide',
  ],
});

export default function GuidesPage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Buying Guides', path: '/guides' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <GuidesHub />
    </>
  );
}
