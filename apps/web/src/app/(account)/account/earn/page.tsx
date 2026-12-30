import type { Metadata } from 'next';

import { EarnPage } from '@/features/affiliates/components/earn-page';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

const AFFILIATE_OG_IMAGE =
  'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/afliate-poster.webp';

const TITLE = 'Join Fashion Friday Partners — Official Creator & Affiliate Program';
const DESCRIPTION =
  'Partner with Fashion Friday, share curated streetwear & sneaker drops with your audience, and grow with our official creator community.';

export const metadata: Metadata = {
  title: {
    absolute: TITLE,
  },
  description: DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/account/earn`,
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: `${SITE_URL}/account/earn`,
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: AFFILIATE_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: TITLE,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [AFFILIATE_OG_IMAGE],
  },
};

export default function AccountEarnPage() {
  return <EarnPage />;
}
