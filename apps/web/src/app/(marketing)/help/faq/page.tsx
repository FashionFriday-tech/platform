import React from 'react';
import type { Metadata } from 'next';

import { FaqPage, getFaqs } from '@/features/help';
import { buildBreadcrumbJsonLd, buildFaqJsonLd, buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Frequently Asked Questions (FAQ)',
  description:
    'Answers to common questions about Fashion Friday: Cash on Delivery (COD), pan-India shipping times, 7-day returns & exchanges, sizing, and order tracking.',
  path: '/help/faq',
});

export default async function Page() {
  const faqs = await getFaqs();
  const faqJsonLd = faqs.length > 0 ? buildFaqJsonLd(faqs) : null;
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Help', path: '/help' },
    { name: 'FAQ', path: '/help/faq' },
  ]);

  return (
    <>
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <FaqPage faqs={faqs} />
    </>
  );
}
