import React from 'react';
import type { Metadata } from 'next';

import { ReturnsPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: '7-Day Return Policy',
  description:
    'Fashion Friday 7-day return policy: returns approved for damaged or wrong items sent from our side with a mandatory uncut 360° unboxing video. Customer-side returns are not eligible.',
  path: '/help/returns',
});

export default function Page() {
  return <ReturnsPage />;
}
