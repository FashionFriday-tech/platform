'use client';

import React, { Suspense, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';

import {
  type ActiveAffiliatePartner,
  saveActiveAffiliate,
} from '@/features/affiliates/utils/affiliate-storage';
import { fetcher } from '@/lib/api-client';
import { useCartStore } from '@/store/cart-store';

interface ResolveAffiliateResponse {
  valid: boolean;
  partner: Omit<ActiveAffiliatePartner, 'savedAt'> | null;
}

function AffiliateRedirectInner() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const clearPromo = useCartStore((state) => state.clearPromo);

  useEffect(() => {
    const slug = typeof params?.slug === 'string' ? params.slug : '';
    const rawTo = searchParams.get('to') || '/';
    const safeTarget = rawTo.startsWith('/') && !rawTo.startsWith('//') ? rawTo : '/';

    if (!slug) {
      router.replace(safeTarget);
      return;
    }

    let cancelled = false;
    const resolveAndEnter = async () => {
      try {
        const res = await fetcher<ResolveAffiliateResponse>(
          `/affiliates/resolve/${encodeURIComponent(slug)}`,
        );
        if (cancelled) {
          return;
        }
        if (res.valid && res.partner) {
          saveActiveAffiliate(res.partner);
          clearPromo();

          // Lightweight daily-deduped visit tracking (non-blocking, batched on server)
          try {
            const today = new Date().toISOString().slice(0, 10);
            const seenKey = `ff_aff_seen_${res.partner.slug}_${today}`;
            const isUnique = !window.localStorage.getItem(seenKey);
            if (isUnique) {
              window.localStorage.setItem(seenKey, '1');
            }
            void fetcher('/affiliates/track-visit', {
              method: 'POST',
              body: JSON.stringify({ slug: res.partner.slug, isUnique }),
            }).catch(() => undefined);
          } catch {
            // Never block redirect if storage/tracking fails
          }
        }
        router.replace(safeTarget);
      } catch {
        if (!cancelled) {
          router.replace(safeTarget);
        }
      }
    };

    void resolveAndEnter();
    return () => {
      cancelled = true;
    };
  }, [clearPromo, params?.slug, router, searchParams]);

  return <div className="bg-background min-h-screen" />;
}

export default function AffiliateRedirectPage() {
  return (
    <Suspense fallback={<div className="bg-background min-h-screen" />}>
      <AffiliateRedirectInner />
    </Suspense>
  );
}
