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
  if (/\.webp(\?|$)/i.test(url)) {
    return null;
  }
  try {
    const res = await fetch(url, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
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

  const rawLogoUrl =
    partner?.logoType === 'IMAGE' && partner.logoImageUrl ? partner.logoImageUrl : null;
  const logoDataUri = rawLogoUrl ? await fetchLogoAsDataUri(rawLogoUrl) : null;

  const displayText = (partner?.logoText || partner?.displayName || slug || 'FF PARTNERS')
    .trim()
    .toUpperCase();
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
