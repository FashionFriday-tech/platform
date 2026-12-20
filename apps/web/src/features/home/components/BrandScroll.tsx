'use client';

import Image from 'next/image';
import Link from 'next/link';

import type { Brand } from '@ff/schemas';

import {
  ScrollVelocityContainer,
  ScrollVelocityRow,
} from '@/components/ui/magicUi/ScrollBasedVelocity';
import { useBrands } from '@/features/brand';
import { cn } from '@/lib/utils';

// Helper for clean URLs
const slugify = (text: string) => text.toLowerCase().replace(/\s+/g, '-');

// --- Reusable Sub-component ---
const BrandList = ({ logos }: { logos: Brand[] }) => (
  <>
    {logos.map(({ name, logo, slug }, idx) => (
      <div key={`${slug || name}-${idx}`} className="mx-2 shrink-0 sm:mx-3.5 md:mx-6 lg:mx-8">
        <Link
          href={`/brands/${slug || slugify(name)}`}
          className="relative block h-9 w-9 transition-transform hover:scale-110 active:scale-95 sm:h-10 sm:w-10 md:h-10 md:w-12 lg:h-11 lg:w-16"
        >
          {logo ? (
            <Image
              src={logo}
              alt={name}
              fill
              loading="lazy"
              fetchPriority="low"
              sizes="(max-width: 640px) 36px, (max-width: 768px) 40px, 64px"
              className="object-contain invert-0 dark:invert"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase sm:text-xs">
              {name}
            </span>
          )}
        </Link>
      </div>
    ))}
  </>
);

export default function BrandScroll({
  initialBrands,
  className,
}: {
  initialBrands?: Brand[];
  className?: string;
}) {
  const { brands, isLoading } = useBrands(initialBrands);

  const activeBrands = brands.filter((b) => b.isActive !== false);
  if (isLoading || activeBrands.length === 0) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'min-h-[80px] w-full overflow-hidden py-0 sm:min-h-[92px] lg:min-h-[108px] lg:py-2',
          className,
        )}
      />
    );
  }

  // Logic to split the array into two rows for the marquee
  const midIndex = Math.ceil(activeBrands.length / 2);
  const BRAND_ROW_A = activeBrands.slice(0, midIndex);
  const BRAND_ROW_B = activeBrands.slice(midIndex);

  return (
    <div className={cn('w-full overflow-hidden py-0 lg:py-2', className)}>
      <div className="relative flex w-full flex-col items-center justify-center">
        <ScrollVelocityContainer className="flex w-full flex-col gap-1 sm:gap-2">
          {/* Row 1: First Half (Moving Right) */}
          <ScrollVelocityRow baseVelocity={0.8} direction={1}>
            <BrandList logos={BRAND_ROW_A} />
          </ScrollVelocityRow>

          {/* Row 2: Second Half (Moving Left) */}
          <ScrollVelocityRow baseVelocity={0.8} direction={-1}>
            <BrandList logos={BRAND_ROW_B} />
          </ScrollVelocityRow>
        </ScrollVelocityContainer>

        {/* Side Gradients */}
        <div className="from-background pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r to-transparent sm:w-1/4" />
        <div className="from-background pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l to-transparent sm:w-1/4" />
      </div>
    </div>
  );
}
