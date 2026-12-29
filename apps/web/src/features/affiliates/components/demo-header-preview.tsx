'use client';

import { useEffect, useState } from 'react';

import { SearchIcon, ShoppingBagIcon, WishlistIcon } from '@ff/ui';

import { PartnerBadgeIcon } from './affiliate-brand-logo';

interface DemoHeaderPreviewProps {
  partnerName?: string;
  logoImageUrl?: string;
  dark?: boolean;
  label?: string;
}

/**
 * Realistic mini preview of the Fashion Friday Header bar
 * showing the hamburger menu, dead-center flipping logo + verified partner icon
 * (only shown when "FASHION FRIDAY" is visible), and Search / Wishlist / Cart icons.
 */
export function DemoHeaderPreview({
  partnerName = 'YOUR BRAND',
  logoImageUrl,
  dark = true,
  label,
}: DemoHeaderPreviewProps) {
  const [showPartner, setShowPartner] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => {
      setShowPartner((p) => !p);
    }, 2600);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[9px] font-black tracking-[0.22em] uppercase opacity-50">
            {label}
          </span>
          <span className="inline-flex items-center gap-1 text-[8px] font-bold tracking-widest text-[#d4a238] uppercase">
            <PartnerBadgeIcon className="h-3 w-3 text-[#f5d68a]" /> Live Header Preview
          </span>
        </div>
      )}

      <div
        className={`rounded-border relative flex h-12 w-full items-center justify-between border px-3.5 shadow-sm transition-colors ${
          dark
            ? 'border-white/15 bg-zinc-950 text-white'
            : 'border-zinc-200 bg-white text-zinc-950'
        }`}
      >
        {/* Left: Hamburger Menu Icon (matches Header.tsx) */}
        <div className="flex items-center">
          <svg
            width="22"
            height="18"
            viewBox="0 0 28 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-85"
            aria-hidden="true"
          >
            <line x1="1.5" y1="8" x2="26.5" y2="8" />
            <line x1="1.5" y1="16" x2="26.5" y2="16" />
          </svg>
        </div>

        {/* Center: Flipping Partner Logo <-> FASHION FRIDAY + Verified Partner Icon (FF frame only) */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <span className="relative inline-flex items-center justify-center whitespace-nowrap select-none">
            <span
              className="relative inline-grid h-7 items-center justify-items-center overflow-hidden"
              style={{ perspective: '600px' }}
            >
              <span
                className="col-start-1 row-start-1 inline-flex items-center justify-center transition-all duration-500 ease-in-out"
                style={{
                  transform: showPartner ? 'rotateX(0deg)' : 'rotateX(90deg)',
                  opacity: showPartner ? 1 : 0,
                }}
              >
                {logoImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoImageUrl}
                    alt={partnerName}
                    className="h-6 max-w-[115px] object-contain"
                  />
                ) : (
                  <span className="text-xs font-black tracking-tighter uppercase italic sm:text-sm">
                    {partnerName}
                  </span>
                )}
              </span>

              <span
                className="col-start-1 row-start-1 inline-flex items-center justify-center transition-all duration-500 ease-in-out"
                style={{
                  transform: showPartner ? 'rotateX(-90deg)' : 'rotateX(0deg)',
                  opacity: showPartner ? 0 : 1,
                }}
              >
                <span className="text-xs font-black tracking-tighter uppercase sm:text-sm">
                  FASHION FRIDAY
                </span>
              </span>
            </span>

            <span
              title="Affiliate Partner Store"
              className={`pointer-events-none absolute left-full ml-1.5 inline-flex h-4 w-4 items-center justify-center transition-all duration-400 ${
                !showPartner
                  ? 'scale-100 animate-pulse text-[#f5d68a] opacity-100 drop-shadow-[0_0_8px_rgba(212,162,56,0.7)]'
                  : 'scale-50 opacity-0'
              }`}
            >
              <PartnerBadgeIcon className="h-3.5 w-3.5" />
            </span>
          </span>
        </div>

        {/* Right: Real Header Icons (Search, Wishlist, Bag) */}
        <div className="flex items-center gap-2.5 opacity-85">
          <SearchIcon size={15} className="hidden sm:block" />
          <WishlistIcon size={16} />
          <div className="relative">
            <ShoppingBagIcon size={16} />
            <span className="bg-brand text-brand-foreground absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full text-[6px] font-black">
              2
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
