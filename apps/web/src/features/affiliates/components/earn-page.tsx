'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { fetcher } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';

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
  const router = useRouter();
  const [data, setData] = useState<MyAffiliateDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApply, setShowApply] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetcher<MyAffiliateDashboardResponse>('/affiliates/me');
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleJoinClick = () => {
    if (!user) {
      router.push('/login?next=/account/earn');
      return;
    }
    setShowApply(true);
  };

  if (loading) {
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

  const config = data?.config || DEFAULT_CONFIG;

  if (data?.enrolled && data.profile) {
    return (
      <PartnerDashboardView
        profile={data.profile}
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
