import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { SeoContentBlock } from '@/components/seo/seo-content-block';
import { GenderLanding } from '@/features/categories';
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildPageMetadata } from '@/lib/seo';

// Production standard: 24h ISR cache, invalidated on-demand when categories/campaigns change
export const revalidate = 86400;
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ gender: 'men' }, { gender: 'women' }, { gender: 'kids' }];
}

interface Props {
  params: Promise<{ gender: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { gender } = await params;
  const label = gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();

  return buildPageMetadata({
    title: `${label}'s Streetwear, Sneakers & Apparel`,
    description: `Shop ${label.toLowerCase()}'s hype sneakers, oversized streetwear, watches & clogs at Fashion Friday. Pan-India Cash on Delivery (COD) & 7-day returns.`,
    path: `/category/${gender}`,
    keywords: [
      `${label} streetwear India`,
      `${label} sneakers online India`,
      `${label} fashion`,
      'Fashion Friday',
    ],
  });
}

export default async function StoreLandingPage({ params }: Props) {
  const { gender } = await params;

  if (gender !== 'men' && gender !== 'women' && gender !== 'kids') {
    return notFound();
  }

  const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002';

  let initialCategories = [];
  let initialCampaigns = [];

  try {
    const [categoriesRes, campaignsRes] = await Promise.all([
      fetch(`${API_URL}/categories`, {
        signal: AbortSignal.timeout(8000),
        next: { tags: ['home-categories'], revalidate: 86400 },
      }),
      fetch(`${API_URL}/campaigns`, {
        signal: AbortSignal.timeout(8000),
        next: { tags: ['home-campaigns'], revalidate: 86400 },
      }),
    ]);

    if (categoriesRes.ok) {
      initialCategories = await categoriesRes.json();
    }
    if (campaignsRes.ok) {
      initialCampaigns = await campaignsRes.json();
    }
  } catch (err) {
    console.error('Failed to fetch initial category data on server:', err);
  }

  const label = gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
  const collectionJsonLd = buildCollectionJsonLd({
    name: `${label}'s Collection`,
    description: `Shop ${label.toLowerCase()}'s streetwear, sneakers & accessories at Fashion Friday.`,
    path: `/category/${gender}`,
  });
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: label, path: `/category/${gender}` },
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
      <GenderLanding initialCategories={initialCategories} initialCampaigns={initialCampaigns} />
      <SeoContentBlock topic={gender} displayName={`${label}'s Streetwear & Footwear`} />
    </>
  );
}
