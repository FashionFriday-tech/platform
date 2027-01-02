'use client';

import { useEffect, useState } from 'react';

import { AnimatedLogo } from '@/components/ui/animated-logo';

import {
  type ActiveAffiliatePartner,
  getActiveAffiliate,
  getHeaderPreviewPartner,
  subscribeActiveAffiliate,
  subscribeHeaderPreviewPartner,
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
  const [activePartner, setActivePartner] = useState<ActiveAffiliatePartner | null>(null);
  const [previewPartner, setPreviewPartner] = useState<Omit<
    ActiveAffiliatePartner,
    'savedAt'
  > | null>(null);
  const [showPartner, setShowPartner] = useState(true);

  const partner = previewPartner ?? activePartner;

  useEffect(() => {
    setActivePartner(getActiveAffiliate());
    setPreviewPartner(getHeaderPreviewPartner());
    const unsubActive = subscribeActiveAffiliate((next) => {
      setActivePartner(next);
    });
    const unsubPreview = subscribeHeaderPreviewPartner((next) => {
      setPreviewPartner(next);
    });
    return () => {
      unsubActive();
      unsubPreview();
    };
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
              className="h-7 max-w-[140px] object-contain dark:invert dark:hue-rotate-180"
            />
          ) : (
            <span className={className}>{partner.logoText || partner.displayName}</span>
          )}
        </span>

        <span
          className="col-start-1 row-start-1 inline-flex items-center justify-center gap-0.5 whitespace-nowrap transition-all duration-500 ease-in-out"
          style={{
            transform: showPartner ? 'rotateX(-90deg)' : 'rotateX(0deg)',
            opacity: showPartner ? 0 : 1,
            backfaceVisibility: 'hidden',
          }}
        >
          <span className="-mr-1 inline-block -rotate-90 text-[10px] leading-none font-black tracking-[-0.08em] text-transparent uppercase [-webkit-text-stroke:0.9px_#09090b] sm:text-xs dark:[-webkit-text-stroke:0.9px_#ffffff]">
            BY
          </span>
          <span className={className}>FASHION FRIDAY</span>
        </span>
      </span>
    </span>
  );
}
