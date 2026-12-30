import type { Metadata } from 'next';

import { EarnPage } from '@/features/affiliates/components/earn-page';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

// Demo stock image (1200x630 OG ratio) — replace with your own banner URL later
const AFFILIATE_OG_IMAGE =
  'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&h=630&q=80';

const TITLE = 'Join FF Partners — Official Creator & Affiliate Program';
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
