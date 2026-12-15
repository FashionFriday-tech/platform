import React from 'react';
import type { Metadata } from 'next';

import { PrivacyPolicyPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Privacy Policy',
  description:
    'Fashion Friday privacy policy covering order data, payments, cookies, and customer privacy across India.',
  path: '/help/privacy-policy',
});

export default function PrivacyPage() {
  return <PrivacyPolicyPage />;
}
