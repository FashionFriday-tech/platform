'use client';

import { useEffect, useState } from 'react';

import { HandshakeIcon } from '@ff/ui';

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
 * Dead-centered flip logo for full-website affiliate mode.
 * Alternates between the partner's logo/name and "FASHION FRIDAY".
 * A small pulsing Affiliate icon sits outside the flow on the right
 * so the logo itself remains perfectly centered in the Header.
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

      {/* Pulsing Affiliate icon placed outside layout flow so the logo stays dead-center */}
      <span
        aria-label="Affiliate partner store"
        title={`Partner: ${partner.displayName}`}
        className="absolute left-full ml-1.5 inline-flex h-5 w-5 animate-pulse items-center justify-center rounded-full border border-[#d4a238]/60 bg-[#d4a238]/15 text-[#f5d68a] shadow-[0_0_10px_rgba(212,162,56,0.45)]"
      >
        <HandshakeIcon size={11} />
      </span>
    </span>
  );
}
