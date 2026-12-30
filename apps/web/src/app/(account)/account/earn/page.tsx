import type { Metadata } from 'next';

import { EarnPage } from '@/features/affiliates/components/earn-page';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

const AFFILIATE_OG_IMAGE =
  'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/affiliates/ff-partners-og.jpg';

const TITLE = 'Fashion Friday Partners — Your Brand. Our Store.';
const DESCRIPTION = 'Launch your own fashion store for ₹0. No stock, no packing, zero stress.';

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
        secureUrl: AFFILIATE_OG_IMAGE,
        width: 1200,
        height: 630,
        type: 'image/jpeg',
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
