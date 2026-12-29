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
 * Ultra-minimal geometric 4-point partner mark shown ONLY while "FASHION FRIDAY" is visible.
 */
export function PartnerBadgeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8 1.2c.35 3.45 3.35 6.45 6.8 6.8-3.45.35-6.45 3.35-6.8 6.8-.35-3.45-3.35-6.45-6.8-6.8 3.45-.35 6.45-3.35 6.8-6.8Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Dead-centered flip logo for full-website affiliate mode.
 * Alternates between the partner's logo/name and "FASHION FRIDAY".
 * The pulsing verified-partner icon appears ONLY when "FASHION FRIDAY" is shown,
 * positioned outside the layout flow so the wordmark stays mathematically centered.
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
    <span className="relative inline-flex items-center justify-center select-none">
      <span
        className="relative inline-grid h-8 items-center justify-items-center overflow-hidden align-middle"
        style={{ perspective: '600px' }}
      >
        <span
          className="col-start-1 row-start-1 inline-flex items-center justify-center transition-all duration-500 ease-in-out"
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
          className="col-start-1 row-start-1 inline-flex items-center justify-center transition-all duration-500 ease-in-out"
          style={{
            transform: showPartner ? 'rotateX(-90deg)' : 'rotateX(0deg)',
            opacity: showPartner ? 0 : 1,
            backfaceVisibility: 'hidden',
          }}
        >
          <span className={className}>FASHION FRIDAY</span>
        </span>
      </span>

      {/* Minimal partner mark — visible ONLY while "FASHION FRIDAY" is showing */}
      <span
        aria-label="Affiliate partner store"
        title={`Partner: ${partner.displayName}`}
        className={`pointer-events-none absolute left-full ml-1.5 inline-flex h-3.5 w-3.5 items-center justify-center transition-all duration-400 ${
          !showPartner
            ? 'scale-100 animate-pulse text-[#d4a238] opacity-100'
            : 'scale-50 opacity-0'
        }`}
      >
        <PartnerBadgeIcon className="h-3 w-3" />
      </span>
    </span>
  );
}
