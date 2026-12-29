'use client';

import { useEffect, useState } from 'react';

import { AnimatedLogo } from '@/components/ui/animated-logo';

import {
  type ActiveAffiliatePartner,
  getActiveAffiliate,
  subscribeActiveAffiliate,
} from '../utils/affiliate-storage';

interface AffiliateBrandLogoProps {
  className?: string;
}

/**
 * Pure CSS flip logo for full-website affiliate mode.
 * Alternates between the affiliate's logo/name and "FASHION FRIDAY"
 * with a subtle blinking "AFFILIATE" badge beside it.
 * Falls back to the standard AnimatedLogo when no partner is active.
 */
export function AffiliateBrandLogo({ className }: AffiliateBrandLogoProps) {
  const [partner, setPartner] = useState<ActiveAffiliatePartner | null>(null);
  const [showPartner, setShowPartner] = useState(true);

  useEffect(() => {
    setPartner(getActiveAffiliate());
    return subscribeActiveAffiliate((next) => {
      setPartner(next);
    });
  }, []);

  useEffect(() => {
    if (!partner) {
      return;
    }
    const timer = window.setInterval(() => {
      setShowPartner((prev) => !prev);
    }, 3200);
    return () => {
      window.clearInterval(timer);
    };
  }, [partner]);

  if (!partner) {
    return <AnimatedLogo className={className} />;
  }

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <span
        className="relative inline-grid h-8 items-center overflow-hidden align-middle"
        style={{ perspective: '600px' }}
      >
        <span
          className="col-start-1 row-start-1 inline-flex items-center transition-all duration-500 ease-in-out"
          style={{
            transform: showPartner ? 'rotateX(0deg)' : 'rotateX(90deg)',
            opacity: showPartner ? 1 : 0,
            backfaceVisibility: 'hidden',
          }}
        >
          {partner.logoType === 'IMAGE' && partner.logoImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={partner.logoImageUrl}
              alt={partner.displayName}
              className="h-7 max-w-[140px] object-contain"
            />
          ) : (
            <span className={className}>{partner.logoText || partner.displayName}</span>
          )}
        </span>

        <span
          className="col-start-1 row-start-1 inline-flex items-center transition-all duration-500 ease-in-out"
          style={{
            transform: showPartner ? 'rotateX(-90deg)' : 'rotateX(0deg)',
            opacity: showPartner ? 0 : 1,
            backfaceVisibility: 'hidden',
          }}
        >
          <span className={className}>FASHION FRIDAY</span>
        </span>
      </span>

      <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[8px] font-black tracking-[0.18em] text-emerald-500 uppercase">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Affiliate
      </span>
    </span>
  );
}
