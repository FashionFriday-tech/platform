import React from 'react';
import type { Metadata } from 'next';

import { AboutPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'About Fashion Friday',
  description:
    'Learn about Fashion Friday — India’s destination for hype sneakers, oversized streetwear, watches, and luxury clogs with pan-India COD and 7-day returns.',
  path: '/help/about',
});

export default function Page() {
  return <AboutPage />;
}
