import React from 'react';
import type { Metadata } from 'next';

import { ReturnsPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: '7-Day Return & Exchange Policy',
  description:
    'Fashion Friday 7-day return & exchange policy: returns approved for damaged or wrong items with an uncut 360° unboxing video. Select-product exchanges require customer-paid two-way shipping.',
  path: '/help/returns',
});

export default function Page() {
  return <ReturnsPage />;
}
