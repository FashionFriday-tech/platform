import React from 'react';
import type { Metadata } from 'next';

import { SeoContentBlock } from '@/components/seo/seo-content-block';
import { CategoryCatalog } from '@/features/categories';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';

interface Props {
  params: Promise<{ category: string }>;
}

export const dynamicParams = true;

function formatLabel(slug: string) {
  return decodeURIComponent(slug)
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function generateStaticParams() {
  return [
    { category: 'watches' },
    { category: 'clothing' },
    { category: 'accessories' },
    { category: 'sneakers' },
    { category: 'slippers' },
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const displayName = formatLabel(category);

  return buildPageMetadata({
    title: `Buy ${displayName} Online India`,
    description: `Shop the latest ${displayName.toLowerCase()} at Fashion Friday. Pan-India Cash on Delivery (COD), express dispatch & 7-day hassle-free returns.`,
    path: `/categories/${category}`,
    keywords: [
      displayName,
      `${displayName} India`,
      `Buy ${displayName} online India`,
      'Fashion Friday',
    ],
  });
}

export default async function Page({ params }: Props) {
  const { category } = await params;
  const displayName = formatLabel(category);

  const collectionJsonLd = buildCollectionJsonLd({
    name: displayName,
    description: `Shop ${displayName.toLowerCase()} at Fashion Friday.`,
    path: `/categories/${category}`,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Categories', path: '/categories' },
    { name: displayName, path: `/categories/${category}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <h1 className="sr-only">{displayName}</h1>
      <CategoryCatalog category={category} />
      <SeoContentBlock topic={category} displayName={displayName} />
    </>
  );
}
