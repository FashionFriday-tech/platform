import type { Metadata } from 'next';

import { SITE_NAME, SITE_URL } from '@/lib/seo';

// Demo stock image (1200x630 OG ratio) — replace with your own banner URL later
const PARTNER_OG_IMAGE =
  'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&h=630&q=80';

const DEFAULT_PARTNER_TITLE = 'FF Partners × Fashion Friday — Shop Curated Drops';
const DEFAULT_PARTNER_DESCRIPTION =
  'Shop curated streetwear, trending sneakers, oversized fits & statement watches through an official Fashion Friday Partner store. Express pan-India delivery & quality-checked drops.';

async function resolvePartnerName(slug: string): Promise<string | null> {
  if (!slug) {
    return null;
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
  try {
    const res = await fetch(`${apiUrl}/affiliates/resolve/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as {
      valid?: boolean;
      partner?: { displayName?: string | null } | null;
    };
    return data?.valid && data.partner?.displayName?.trim()
      ? data.partner.displayName.trim()
      : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const partnerName = await resolvePartnerName(slug);

  const title = partnerName
    ? `${partnerName} × Fashion Friday — Partner Store`
    : DEFAULT_PARTNER_TITLE;
  const description = partnerName
    ? `Shop curated streetwear, sneakers, watches & oversized fits with ${partnerName} on Fashion Friday. Express pan-India delivery & quality-checked drops.`
    : DEFAULT_PARTNER_DESCRIPTION;
  const canonicalUrl = `${SITE_URL}/a/${encodeURIComponent(slug)}`;

  return {
    title: {
      absolute: title,
    },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title,
      description,
      images: [
        {
          url: PARTNER_OG_IMAGE,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [PARTNER_OG_IMAGE],
    },
  };
}

export default function AffiliateSlugLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
