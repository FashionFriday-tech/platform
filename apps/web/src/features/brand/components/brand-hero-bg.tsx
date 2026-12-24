'use client';

import Image from 'next/image';

interface BrandHeroBgProps {
  poster?: string | null;
  name: string;
}

export function BrandHeroBg({ poster, name }: BrandHeroBgProps) {
  return (
    <div className="absolute inset-0 z-0">
      <Image
        src={poster || '/images/bg-hero.png'}
        alt={name}
        fill
        className="object-cover object-center opacity-100"
        priority
      />
      {/* Neutral dark vignette for text contrast without brand color tinting */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/40" />
    </div>
  );
}
