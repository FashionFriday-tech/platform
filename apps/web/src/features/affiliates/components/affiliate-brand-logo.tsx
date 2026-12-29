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
 * Crisp minimal verified-partner emblem shown ONLY while "FASHION FRIDAY" is visible.
 */
export function PartnerBadgeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2.5l2.6 2.1 3.3-.2 1.2 3.1 2.9 1.6-.9 3.2.9 3.2-2.9 1.6-1.2 3.1-3.3-.2L12 21.5l-2.6-2.1-3.3.2-1.2-3.1L2 14.9l.9-3.2L2 8.5l2.9-1.6 1.2-3.1 3.3.2L12 2.5z"
        fill="currentColor"
      />
      <path
        d="M8.7 12.1l2.2 2.2 4.6-4.7"
        stroke="#09090b"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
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

      {/* Verified partner icon — visible ONLY while "FASHION FRIDAY" is showing */}
      <span
        aria-label="Affiliate partner store"
        title={`Partner: ${partner.displayName}`}
        className={`pointer-events-none absolute left-full ml-1.5 inline-flex h-4.5 w-4.5 items-center justify-center transition-all duration-400 ${
          !showPartner
            ? 'scale-100 animate-pulse text-[#f5d68a] opacity-100 drop-shadow-[0_0_8px_rgba(212,162,56,0.7)]'
            : 'scale-50 opacity-0'
        }`}
      >
        <PartnerBadgeIcon className="h-4 w-4" />
      </span>
    </span>
  );
}
