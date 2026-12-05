import React from 'react';
import type { Metadata } from 'next';

import { QualityGuidePage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Quality & Authenticity Guide',
  description:
    'Explore Fashion Friday’s quality standards, materials, fabric GSM, and multi-point inspection process before every dispatch.',
  path: '/help/quality-guide',
});

export default function Page() {
  return <QualityGuidePage />;
}
