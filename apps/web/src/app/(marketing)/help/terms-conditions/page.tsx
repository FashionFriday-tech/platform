import React from 'react';
import type { Metadata } from 'next';

import { TermsConditionsPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms & Conditions',
  description:
    'Read Fashion Friday terms and conditions for orders, Cash on Delivery (COD), shipping, returns, and website usage.',
  path: '/help/terms-conditions',
});

export default function Page() {
  return <TermsConditionsPage />;
}
