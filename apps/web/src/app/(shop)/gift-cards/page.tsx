import React from 'react';
import type { Metadata } from 'next';

import { GiftCardsPage } from '@/features/gift-cards';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Fashion Friday Gift Cards',
  description:
    'Send Fashion Friday digital gift cards for sneakers, oversized streetwear, watches, and clogs across India.',
  path: '/gift-cards',
});

export default function Page() {
  return <GiftCardsPage />;
}
