import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'Join FF Partners — Fashion Friday';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function EarnOpenGraphImage() {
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
          gap: '24px',
        }}
      >
        <div
          style={{
            fontSize: 92,
            fontWeight: 900,
            letterSpacing: '-0.04em',
            color: '#000000',
            textAlign: 'center',
          }}
        >
          FF PARTNERS
        </div>
        <div
          style={{
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '0.28em',
            color: '#52525b',
            textTransform: 'uppercase',
          }}
        >
          × FASHION FRIDAY
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
