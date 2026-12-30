import { ImageResponse } from 'next/og';

export const runtime = 'edge';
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

async function resolvePartner(slug: string): Promise<PartnerResolveData['partner'] | null> {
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
    const data = (await res.json()) as PartnerResolveData;
    return data?.valid && data.partner ? data.partner : null;
  } catch {
    return null;
  }
}

export default async function PartnerOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const partner = await resolvePartner(slug);

  const logoImageUrl =
    partner?.logoType === 'IMAGE' && partner.logoImageUrl ? partner.logoImageUrl : null;
  const displayText = (partner?.logoText || partner?.displayName || 'FF PARTNERS').toUpperCase();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flex: 1,
            width: '100%',
          }}
        >
          {logoImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoImageUrl}
              alt={displayText}
              style={{
                maxWidth: '680px',
                maxHeight: '280px',
                objectFit: 'contain',
              }}
            />
          ) : (
            <div
              style={{
                fontSize: 88,
                fontWeight: 900,
                letterSpacing: '-0.04em',
                color: '#000000',
                textAlign: 'center',
              }}
            >
              {displayText}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '0.28em',
            color: '#52525b',
            textTransform: 'uppercase',
          }}
        >
          <span>×</span>
          <span style={{ color: '#000000' }}>FASHION FRIDAY</span>
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
