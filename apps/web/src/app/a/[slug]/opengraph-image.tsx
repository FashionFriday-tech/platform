import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Fashion Friday Partner Store';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

interface PartnerResolveData {
  valid?: boolean;
  partner?: {
    displayName?: string | null;
    logoType?: 'TEXT' | 'IMAGE';
    logoText?: string | null;
    logoImageUrl?: string | null;
  } | null;
}

const SUPPORTED_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/gif',
  'image/svg+xml',
]);

async function resolvePartner(slug: string): Promise<PartnerResolveData['partner'] | null> {
  if (!slug) {
    return null;
  }
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
  try {
    const res = await fetch(`${apiUrl}/affiliates/resolve/${encodeURIComponent(slug)}`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as PartnerResolveData;
    return data?.valid && data.partner ? data.partner : null;
  } catch {
    return null;
  }
}

async function fetchLogoAsDataUri(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) {
      return null;
    }
    const contentTypeHeader = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!SUPPORTED_IMAGE_TYPES.has(contentTypeHeader)) {
      return null;
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${contentTypeHeader};base64,${buffer.toString('base64')}`;
  } catch {
    return null;
  }
}

function resolveDisplayText(
  partner: PartnerResolveData['partner'] | null,
  slug: string,
): string {
  const displayName = partner?.displayName?.trim() || '';
  const rawLogoText = partner?.logoText?.trim() || '';
  const isPlaceholder = rawLogoText.toLowerCase() === 'your brand';

  // When a store uses an IMAGE logo and we fall back to text, always show the real brand name
  if (partner?.logoType === 'IMAGE') {
    return (displayName || (!isPlaceholder ? rawLogoText : '') || slug || 'FF PARTNERS').toUpperCase();
  }

  return ((!isPlaceholder ? rawLogoText : '') || displayName || slug || 'FF PARTNERS').toUpperCase();
}

function getLetterFontSize(text: string): number {
  const len = text.length;
  if (len <= 4) {
    return 200;
  }
  if (len <= 10) {
    return 128;
  }
  if (len <= 18) {
    return 96;
  }
  if (len <= 28) {
    return 72;
  }
  return 56;
}

export default async function PartnerOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const partner = await resolvePartner(slug);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
  const rawLogoUrl =
    partner?.logoType === 'IMAGE' && partner.logoImageUrl ? partner.logoImageUrl : null;
  const isWebpLogo = Boolean(rawLogoUrl && /\.webp(\?|$)/i.test(rawLogoUrl));
  const logoFetchUrl = rawLogoUrl
    ? isWebpLogo
      ? `${apiUrl}/affiliates/og-logo/${encodeURIComponent(slug)}`
      : rawLogoUrl
    : null;
  const logoDataUri = logoFetchUrl ? await fetchLogoAsDataUri(logoFetchUrl) : null;

  const displayText = resolveDisplayText(partner, slug);
  const fontSize = getLetterFontSize(displayText);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        {logoDataUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoDataUri}
            alt={displayText}
            style={{
              maxWidth: '820px',
              maxHeight: '380px',
              objectFit: 'contain',
            }}
          />
        ) : (
          <div
            style={{
              fontSize,
              fontWeight: 900,
              letterSpacing: '-0.04em',
              color: '#000000',
              textAlign: 'center',
              lineHeight: 1.05,
              maxWidth: '1020px',
              wordBreak: 'break-word',
            }}
          >
            {displayText}
          </div>
        )}
      </div>
    ),
    {
      ...size,
    },
  );
}
