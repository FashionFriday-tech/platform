'use client';

import React, { useEffect } from 'react';

import type Lenis from 'lenis';

export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Disable Lenis smooth scrolling on mobile/touch devices.
    // Native 120Hz momentum scrolling is far superior on phones and tablets,
    // and running Lenis touch interception causes mobile browsers (especially iOS Safari)
    // to detach position:fixed elements from the bottom of the viewport.
    const isTouchOrMobile =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent));

    if (isTouchOrMobile) {
      return;
    }

    let cancelled = false;
    let animId = 0;
    let lenisInstance: Lenis | null = null;

    void import('lenis').then(({ default: LenisCtor }) => {
      if (cancelled) {
        return;
      }

      const lenis = new LenisCtor({
        duration: 1.8,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 0.8,
      });

      lenisInstance = lenis;
      (window as unknown as { lenis?: typeof lenis }).lenis = lenis;

      const raf = (time: number) => {
        lenis.raf(time);
        animId = requestAnimationFrame(raf);
      };

      animId = requestAnimationFrame(raf);
    });

    return () => {
      cancelled = true;
      if (animId) {
        cancelAnimationFrame(animId);
      }
      if (lenisInstance) {
        delete (window as unknown as { lenis?: typeof lenisInstance }).lenis;
        lenisInstance.destroy();
      }
    };
  }, []);

  return <>{children}</>;
}
