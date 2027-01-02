'use client';

import React, { useCallback, useEffect, useState } from 'react';

import { fetcher } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';

import { getMyAffiliateDashboardAction } from '../services/affiliate.actions';
import { type MyAffiliateDashboardResponse } from '../types';
import { PartnerApplyModal } from './partner-apply-modal';
import { PartnerDashboardView } from './partner-dashboard-view';
import { PartnerMarketingView } from './partner-marketing-view';

const DEFAULT_CONFIG = {
  defaultRate: 5,
  defaultMaxCommission: 100,
  returnWindowDays: 7,
  minPayoutAmount: 500,
};

export function EarnPage() {
  const user = useAuthStore((state) => state.user);
  const authLoading = useAuthStore((state) => state.loading);
  const userId = user?.id ?? null;
  const [data, setData] = useState<MyAffiliateDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showApply, setShowApply] = useState(false);

  const load = useCallback(async () => {
    if (!userId) {
      setData(null);
      setLoadError(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // Prefer server action so HttpOnly auth cookies work across subdomains
        const actionRes = await getMyAffiliateDashboardAction();
        if (actionRes.success) {
          setData(actionRes.data);
          setLoadError(null);
          setLoading(false);
          return;
        }

        // Fall back to browser fetcher if cookies aren't set but localStorage token exists
        const hasLocalToken =
          typeof window !== 'undefined' &&
          Boolean(localStorage.getItem('accessToken') || localStorage.getItem('refreshToken'));

        if (actionRes.status === 401 && hasLocalToken) {
          const res = await fetcher<MyAffiliateDashboardResponse>('/affiliates/me', {
            signal: AbortSignal.timeout(20000),
            cache: 'no-store',
          });
          setData(res);
          setLoadError(null);
          setLoading(false);
          return;
        }

        if (actionRes.status === 401) {
          setLoadError('Your session expired. Please sign in again to access your partner store.');
          setLoading(false);
          return;
        }

        throw new Error(actionRes.error);
      } catch (err: unknown) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 600));
          continue;
        }
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Unable to load your partner store right now. Please retry.',
        );
      }
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    if (authLoading) {
      return;
    }
    void load();
  }, [authLoading, load]);

  const handleJoinClick = () => {
    setShowApply(true);
  };

  if ((authLoading || loading) && !showApply) {
    return (
      <div className="bg-background text-foreground min-h-screen px-4 pt-6 pb-48 md:px-8 md:pt-24 lg:pb-32">
        <main className="mx-auto max-w-5xl space-y-6">
          {/* Hero skeleton matching latest rounded-border card + demo header strip */}
          <div className="border-border bg-background-muted/30 rounded-border space-y-5 border p-6 md:p-10">
            <div className="bg-foreground/10 h-6 w-52 animate-pulse -skew-x-[12deg]" />
            <div className="space-y-2">
              <div className="bg-foreground/10 h-9 w-3/4 animate-pulse rounded-sm md:h-12" />
              <div className="bg-foreground/5 h-4 w-full max-w-xl animate-pulse rounded-sm" />
              <div className="bg-foreground/5 h-4 w-2/3 max-w-md animate-pulse rounded-sm" />
            </div>
            <div className="bg-foreground/10 rounded-border h-12 w-full animate-pulse" />
          </div>

          {/* 3-col metrics skeleton */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="border-border bg-background-muted/30 rounded-border flex items-center gap-4 border p-5"
              >
                <div className="bg-foreground/10 rounded-border h-11 w-11 shrink-0 animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="bg-foreground/5 h-2.5 w-20 animate-pulse rounded-sm" />
                  <div className="bg-foreground/10 h-5 w-28 animate-pulse rounded-sm" />
                </div>
              </div>
            ))}
          </div>

          {/* Marquee skeleton */}
          <div className="border-border bg-background-muted/20 rounded-border h-16 w-full animate-pulse border" />

          {/* Stacked cards skeleton */}
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="border-border bg-background-muted/25 rounded-border h-32 w-full animate-pulse border"
              />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (loadError && !data && !showApply) {
    return (
      <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
        <div className="border-border rounded-border max-w-sm space-y-4 border p-6 text-center">
          <p className="text-xs font-black tracking-[0.2em] uppercase opacity-60">
            Partner Store Unavailable
          </p>
          <p className="text-xs opacity-70">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              void load();
            }}
            className="bg-foreground text-background rounded-border h-10 -skew-x-[12deg] px-6 text-[10px] font-black tracking-[0.2em] uppercase"
          >
            <span className="inline-block skew-x-[12deg]">Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const config = data?.config || DEFAULT_CONFIG;

  if (data?.enrolled && data.profile) {
    return (
      <PartnerDashboardView
        profile={data.profile}
        analytics={data.analytics}
        commissions={data.commissions}
        payouts={data.payouts}
        minPayoutAmount={config.minPayoutAmount}
        returnWindowDays={config.returnWindowDays}
        onRefresh={load}
      />
    );
  }

  return (
    <>
      <PartnerMarketingView
        defaultRate={config.defaultRate}
        defaultMaxCommission={config.defaultMaxCommission}
        returnWindowDays={config.returnWindowDays}
        minPayoutAmount={config.minPayoutAmount}
        onJoinClick={handleJoinClick}
      />
      <PartnerApplyModal
        open={showApply}
        onClose={() => {
          setShowApply(false);
        }}
        onSuccess={() => {
          void load();
        }}
      />
    </>
  );
}
