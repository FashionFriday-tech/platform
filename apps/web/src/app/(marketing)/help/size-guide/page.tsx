import React from 'react';
import type { Metadata } from 'next';

import { SizeGuidePage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Sneakers & Streetwear Size Guide',
  description:
    'Find your exact fit with the Fashion Friday size guide for UK/EU/US sneakers, clogs, slides, and oversized streetwear apparel.',
  path: '/help/size-guide',
});

export default function Page() {
  return <SizeGuidePage />;
}
