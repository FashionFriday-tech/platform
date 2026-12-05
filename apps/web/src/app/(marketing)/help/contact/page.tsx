import React from 'react';
import type { Metadata } from 'next';

import { ContactPage } from '@/features/help';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Us & Customer Support',
  description:
    'Reach Fashion Friday customer support via WhatsApp or email for order help, returns, sizing advice, and brand partnerships.',
  path: '/help/contact',
});

export default function Page() {
  return <ContactPage />;
}
