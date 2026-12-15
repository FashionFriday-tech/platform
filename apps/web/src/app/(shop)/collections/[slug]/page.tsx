import React from 'react';
import { type Metadata } from 'next';

import { getProductsByCollection } from '@/data/filter-engine';
import { CollectionDetails } from '@/features/collections';
import { getAllCollections, getCollectionBySlug } from '@/features/collections/services/queries';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = true;

export async function generateStaticParams() {
  try {
    const collections = await getAllCollections();
    return collections.map((c) => ({
      slug: c.slug.toLowerCase(),
    }));
  } catch (err) {
    console.error('Failed to generate static params for collections:', err);
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const [collection, products] = await Promise.all([
    getCollectionBySlug(decodedSlug),
    getProductsByCollection(decodedSlug).catch(() => []),
  ]);

  if (!collection) {
    return buildPageMetadata({
      title: 'Collection Not Found',
      description: 'The requested collection could not be found.',
      path: `/collections/${slug}`,
      noIndex: true,
    });
  }

  const isEmpty = (collection.productCount ?? 0) <= 0 || products.length === 0;

  return buildPageMetadata({
    title: `${collection.name} Collection`,
    description: `Explore the ${collection.name} collection at Fashion Friday. Shop curated streetwear, sneakers & accessories across India.`,
    path: `/collections/${slug}`,
    image: collection.image || undefined,
    keywords: [collection.name, `${collection.name} India`, 'Fashion Friday collection'],
    noIndex: isEmpty,
  });
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const collection = await getCollectionBySlug(decodedSlug);
  const displayName =
    collection?.name ||
    decodedSlug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const collectionJsonLd = buildCollectionJsonLd({
    name: `${displayName} Collection`,
    description: `Shop the ${displayName} collection at Fashion Friday.`,
    path: `/collections/${slug}`,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Collections', path: '/collections' },
    { name: displayName, path: `/collections/${slug}` },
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
      <CollectionDetails collectionSlug={decodedSlug} />
    </>
  );
}
