'use client';

import React, { Suspense, useEffect, useState } from 'react';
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
  const [status, setStatus] = useState<'loading' | 'valid' | 'invalid'>('loading');
  const [partnerName, setPartnerName] = useState<string>('');

  useEffect(() => {
    const slug = typeof params?.slug === 'string' ? params.slug : '';
    const rawTo = searchParams.get('to') || '/';
    const safeTarget = rawTo.startsWith('/') && !rawTo.startsWith('//') ? rawTo : '/';

    if (!slug) {
      setStatus('invalid');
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

          setPartnerName(res.partner.displayName);
          setStatus('valid');
          router.replace(safeTarget);
        } else {
          setStatus('invalid');
          router.replace(safeTarget);
        }
      } catch {
        if (!cancelled) {
          setStatus('invalid');
          router.replace(safeTarget);
        }
      }
    };

    void resolveAndEnter();
    return () => {
      cancelled = true;
    };
  }, [clearPromo, params?.slug, router, searchParams]);

  return (
    <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
      <div className="border-border bg-background max-w-md space-y-3 rounded-3xl border p-8 text-center shadow-lg">
        {status === 'loading' && (
          <>
            <p className="text-[10px] font-black tracking-[0.28em] uppercase opacity-50">
              Fashion Friday Partner
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              Opening partner store...
            </h1>
          </>
        )}
        {status === 'valid' && (
          <>
            <p className="text-[10px] font-black tracking-[0.28em] text-emerald-500 uppercase">
              Affiliate Store Active
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              {partnerName} × Fashion Friday
            </h1>
            <p className="text-xs opacity-60">Taking you to the store...</p>
          </>
        )}
        {status === 'invalid' && (
          <>
            <p className="text-[10px] font-black tracking-[0.28em] text-orange-500 uppercase">
              Link Unavailable
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              Partner link not found
            </h1>
            <p className="text-xs opacity-60">Redirecting you to Fashion Friday...</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function AffiliateRedirectPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
          <div className="border-border bg-background max-w-md space-y-3 rounded-3xl border p-8 text-center shadow-lg">
            <p className="text-[10px] font-black tracking-[0.28em] uppercase opacity-50">
              Fashion Friday Partner
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              Opening partner store...
            </h1>
          </div>
        </div>
      }
    >
      <AffiliateRedirectInner />
    </Suspense>
  );
}
