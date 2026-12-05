import React from 'react';
import type { Metadata } from 'next';

import { ShippingPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Shipping Policy & Delivery Timelines',
  description:
    'Fashion Friday pan-India shipping policy: express dispatch within 24–48 hours, 2–5 day delivery across India, and real-time order tracking.',
  path: '/help/shipping',
});

export default function Page() {
  return <ShippingPage />;
}
