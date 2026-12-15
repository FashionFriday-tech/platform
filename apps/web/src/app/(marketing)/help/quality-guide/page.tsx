import React from 'react';
import type { Metadata } from 'next';

import { QualityGuidePage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Quality Guide',
  description:
    'Understand Fashion Friday’s product quality tiers (OG, Surplus, UA, Semi-UA, 10A, 7A), materials, and pre-dispatch inspection.',
  path: '/help/quality-guide',
});

export default function Page() {
  return <QualityGuidePage />;
}
