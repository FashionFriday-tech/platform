import React from 'react';
import type { Metadata } from 'next';

import { ReturnsPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: '7-Day Returns & Exchanges Policy',
  description:
    'Hassle-free 7-day returns and size exchanges at Fashion Friday. Learn how to initiate a return or exchange for sneakers, apparel, and accessories.',
  path: '/help/returns',
});

export default function Page() {
  return <ReturnsPage />;
}
