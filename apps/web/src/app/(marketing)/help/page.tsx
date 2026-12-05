import React from 'react';
import type { Metadata } from 'next';

import { HelpHub } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Help Center',
  description:
    'Fashion Friday Help Center: FAQs, pan-India shipping, 7-day returns, COD payments, size guide, and customer support.',
  path: '/help',
});

export default function Page() {
  return <HelpHub />;
}
