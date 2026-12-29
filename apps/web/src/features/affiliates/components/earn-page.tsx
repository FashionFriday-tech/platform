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
      <div className="bg-background text-foreground min-h-screen px-4 py-10 md:px-8">
        <main className="mx-auto max-w-4xl space-y-4 md:pt-20">
          <div className="bg-foreground/5 h-56 animate-pulse rounded-xl rounded-tr-[4rem] rounded-bl-[4rem]" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="bg-foreground/5 h-24 animate-pulse rounded-2xl" />
            <div className="bg-foreground/5 h-24 animate-pulse rounded-2xl" />
            <div className="bg-foreground/5 h-24 animate-pulse rounded-2xl" />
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
