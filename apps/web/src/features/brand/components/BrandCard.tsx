'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

import type { Brand } from '@ff/schemas';

import { cn } from '@/lib/utils';

interface BrandCardProps {
  brand: Brand;
  className?: string;
  skewed?: boolean;
}

function isBlackColor(color?: string): boolean {
  if (!color) {
    return true;
  }
  const c = color.trim().toLowerCase();
  return c === '#000000' || c === '#000' || c === 'black';
}

export const BrandCard = ({ brand, className, skewed = false }: BrandCardProps) => {
  const [hasError, setHasError] = React.useState(false);
  const [hasBgError, setHasBgError] = React.useState(false);
  const [hasFallbackText, setHasFallbackText] = React.useState(false);
  const isBlack = isBlackColor(brand.color);
  const hasBgImage = Boolean(brand.bgImage && !hasBgError);

  return (
    <Link href={`/brands/${brand.slug}`} className="group block h-full w-full">
      <div
        className={cn(
          'group rounded-border relative flex aspect-[3/4] h-full w-full items-center justify-center overflow-hidden p-4 shadow-sm duration-500 hover:scale-95 sm:p-5 md:p-5',
          hasBgImage ? 'border-0 bg-black' : 'border border-black/5 dark:border-white/10',
          skewed && '-skew-x-[6deg]',
          !hasBgImage && (isBlack ? 'bg-black dark:bg-white' : ''),
          className,
        )}
        style={
          hasBgImage || isBlack
            ? undefined
            : {
                backgroundColor: brand.color,
              }
        }
      >
        {/* Optional Background Image behind Logo (falls back to brand bg color) */}
        {hasBgImage && brand.bgImage && (
          <>
            <img
              src={brand.bgImage}
              alt={`${brand.name} background`}
              loading="lazy"
              onError={() => {
                setHasBgError(true);
              }}
              className={cn(
                'absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105',
                skewed && 'scale-[1.24] skew-x-[6deg] group-hover:scale-[1.28]',
              )}
            />
            <div className="absolute inset-0 bg-black/30" />
          </>
        )}

        <div
          className={cn(
            'relative z-10 flex h-full w-full items-center justify-center p-3 sm:p-4',
            skewed && 'skew-x-[6deg]',
          )}
        >
          {brand.logo && !hasFallbackText && !hasError ? (
            <div className="relative flex h-full max-h-[82%] w-full max-w-[85%] items-center justify-center">
              <Image
                src={brand.logo}
                alt={brand.name}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 220px"
                onError={() => {
                  setHasError(true);
                  setHasFallbackText(true);
                }}
                className={cn(
                  'object-contain p-1.5 duration-500 group-hover:scale-105',
                  hasBgImage
                    ? 'brightness-0 drop-shadow-sm invert'
                    : isBlack
                      ? 'brightness-0 invert dark:invert-0'
                      : 'brightness-0 drop-shadow-sm invert',
                )}
              />
            </div>
          ) : (
            <span
              className={cn(
                'px-2 text-center text-xs font-black tracking-widest uppercase sm:text-sm md:text-base',
                hasBgImage
                  ? 'text-white drop-shadow-sm'
                  : isBlack
                    ? 'text-white dark:text-black'
                    : 'text-white drop-shadow-sm',
              )}
            >
              {brand.name}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
};
