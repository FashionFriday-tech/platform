import type { Metadata } from 'next';

import { SITE_NAME, SITE_URL } from '@/lib/seo';

const DEFAULT_PARTNER_TITLE = 'FF Partners × Fashion Friday — Shop Curated Drops';
const DEFAULT_PARTNER_DESCRIPTION =
  'Shop curated streetwear, trending sneakers, oversized fits & statement watches through an official Fashion Friday Partner store. Express pan-India delivery & quality-checked drops.';

interface ResolvedPartner {
  displayName?: string | null;
  logoType?: 'TEXT' | 'IMAGE';
  logoImageUrl?: string | null;
}

async function resolvePartner(slug: string): Promise<ResolvedPartner | null> {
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
      partner?: ResolvedPartner | null;
    };
    return data?.valid && data.partner ? data.partner : null;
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
  const partner = await resolvePartner(slug);
  const partnerName = partner?.displayName?.trim() || null;

  const title = partnerName
    ? `${partnerName} × Fashion Friday — Partner Store`
    : DEFAULT_PARTNER_TITLE;
  const description = partnerName
    ? `Shop curated streetwear, sneakers, watches & oversized fits with ${partnerName} on Fashion Friday. Express pan-India delivery & quality-checked drops.`
    : DEFAULT_PARTNER_DESCRIPTION;
  const canonicalUrl = `${SITE_URL}/a/${encodeURIComponent(slug)}`;

  // next/og (Satori) cannot render .webp logos directly.
  // For existing .webp logos, use the direct R2 logo URL so WhatsApp/Instagram always show it.
  // For .png/.jpg or text logos, use the dynamic 1200x630 white-background opengraph-image.
  const logoUrl =
    partner?.logoType === 'IMAGE' && partner.logoImageUrl ? partner.logoImageUrl : null;
  const isWebpLogo = Boolean(logoUrl && /\.webp(\?|$)/i.test(logoUrl));

  const ogImage =
    isWebpLogo && logoUrl
      ? {
          url: logoUrl,
          secureUrl: logoUrl,
          type: 'image/webp',
          alt: title,
        }
      : {
          url: `${canonicalUrl}/opengraph-image`,
          secureUrl: `${canonicalUrl}/opengraph-image`,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: title,
        };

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
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage.url],
    },
  };
}

export default function AffiliateSlugLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
