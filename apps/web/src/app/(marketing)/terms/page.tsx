import React from 'react';
import type { Metadata } from 'next';

import { TermsConditionsPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Terms of Service',
  description:
    'Fashion Friday terms of service, ordering protocols, COD shipping fee policy, unboxing video mandate, and quality disclosures.',
  path: '/help/terms-conditions',
});

export default function TermsPage() {
  return <TermsConditionsPage />;
}
