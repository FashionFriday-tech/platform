'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const InfluencerCarousel = dynamic(() => import('./InfluencerCarousel'), { ssr: false });
const PartnerProgramBanner = dynamic(() => import('./PartnerProgramBanner'), { ssr: false });
const WhyChooseUs = dynamic(() => import('./WhyChooseUs'), { ssr: false });
const PWAInstallSection = dynamic(() => import('./pwa-install-section'), { ssr: false });
const HomeFeedbackSection = dynamic(() => import('@/components/ui/sections/HomeFeedback'), {
  ssr: false,
});

interface DeferredHomeSectionsProps {
  influencerCampaigns?: any[];
  initialReviews?: { id: string; imageUrl: string }[];
}

export function DeferredHomeSections({
  influencerCampaigns,
  initialReviews,
}: DeferredHomeSectionsProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || shouldRender) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px' },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [shouldRender]);

  return (
    <div ref={sentinelRef} className="min-h-[2px]">
      {shouldRender && (
        <>
          <InfluencerCarousel initialCampaigns={influencerCampaigns} />
          <PartnerProgramBanner />
          <WhyChooseUs initialReviews={initialReviews} />
          <PWAInstallSection />
          <HomeFeedbackSection />
        </>
      )}
    </div>
  );
}
