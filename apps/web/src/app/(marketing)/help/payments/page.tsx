import React from 'react';
import type { Metadata } from 'next';

import { PaymentsPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Payments & Cash on Delivery (COD)',
  description:
    'Pay securely at Fashion Friday with Cash on Delivery (COD), UPI, credit/debit cards, and net banking across India.',
  path: '/help/payments',
});

export default function Page() {
  return <PaymentsPage />;
}
