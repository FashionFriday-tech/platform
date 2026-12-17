'use client';

import dynamic from 'next/dynamic';

const PWAInstallSection = dynamic(() => import('./pwa-install-section'), { ssr: false });
const HomeFeedbackSection = dynamic(() => import('@/components/ui/sections/HomeFeedback'), {
  ssr: false,
});

export function DeferredHomeSections() {
  return (
    <>
      <PWAInstallSection />
      <HomeFeedbackSection />
    </>
  );
}
