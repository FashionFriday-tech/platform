'use client';

import React, { useEffect, useState } from 'react';

import { ShieldCheckIcon } from '@ff/ui';

import { getMyAffiliateDashboardAction } from '@/features/affiliates/services/affiliate.actions';
import { type MyAffiliateDashboardResponse } from '@/features/affiliates/types';
import { getPartnerTier, type PartnerTierTheme } from '@/features/affiliates/utils/partner-tier';
import { fetcher } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';

function getInitials(name?: string | null, phone?: string | null): string {
  const source = (name || '').trim();
  if (source) {
    const parts = source.split(/\s+/);
    if (parts.length === 1) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  if (phone) {
    return phone.replace(/\D/g, '').slice(-2) || 'FF';
  }
  return 'FF';
}

export function ProfileHero() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const [isAffiliate, setIsAffiliate] = useState(false);
  const [partnerTier, setPartnerTier] = useState<PartnerTierTheme | null>(null);

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) {
      setIsAffiliate(false);
      setPartnerTier(null);
      return;
    }
    let cancelled = false;

    const applyResult = (res?: MyAffiliateDashboardResponse | null) => {
      if (cancelled) {
        return;
      }
      const approved = Boolean(res?.enrolled && res.profile?.status === 'APPROVED');
      setIsAffiliate(approved);
      setPartnerTier(
        approved && res?.profile
          ? getPartnerTier(res.profile.totalOrders ?? 0, res.profile.tier ?? null)
          : null,
      );
    };

    const checkPartnerStatus = async () => {
      try {
        const actionRes = await getMyAffiliateDashboardAction();
        if (actionRes.success) {
          applyResult(actionRes.data);
          return;
        }
        const hasLocalToken =
          typeof window !== 'undefined' &&
          Boolean(localStorage.getItem('accessToken') || localStorage.getItem('refreshToken'));
        if (actionRes.status === 401 && hasLocalToken) {
          const res = await fetcher<MyAffiliateDashboardResponse>('/affiliates/me', {
            cache: 'no-store',
          });
          applyResult(res);
          return;
        }
        applyResult(null);
      } catch {
        applyResult(null);
      }
    };

    void checkPartnerStatus();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading && !user) {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-6 md:px-8 md:pt-16">
        <div className="border-border bg-background-muted/30 rounded-border h-32 animate-pulse border" />
      </section>
    );
  }

  if (!user) {
    return null;
  }

  const displayName = user.name || user.phone || 'Member';
  const initials = getInitials(user.name, user.phone);
  const isVerified = Boolean(user.isPhoneVerified || user.isEmailVerified);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-6 md:px-8 md:pt-14">
      <div className="border-border bg-background rounded-border flex flex-col justify-between gap-6 border p-5 sm:flex-row sm:items-center sm:p-8">
        {/* Real User Identity */}
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <div
            className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-xl font-black tracking-tight uppercase sm:h-20 sm:w-20 sm:text-2xl ${
              isAffiliate && partnerTier
                ? partnerTier.avatarClass
                : 'bg-foreground text-background'
            }`}
          >
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-foreground truncate text-xl font-black tracking-tight uppercase sm:text-2xl">
                {displayName}
              </h1>
              {isVerified && (
                <span
                  title={isAffiliate && partnerTier ? `${partnerTier.label} Partner` : 'Verified Member'}
                  aria-label={isAffiliate && partnerTier ? `${partnerTier.label} Partner` : 'Verified Member'}
                  className={`inline-flex shrink-0 items-center justify-center ${
                    isAffiliate && partnerTier
                      ? partnerTier.verifiedBadgeClass
                      : 'text-emerald-500'
                  }`}
                >
                  <ShieldCheckIcon size={18} />
                </span>
              )}
            </div>

            <div className="text-foreground-muted flex flex-col gap-0.5 text-xs sm:flex-row sm:items-center sm:gap-3 sm:text-sm">
              {user.phone && <span className="font-mono">{user.phone}</span>}
              {user.phone && user.email && <span className="hidden opacity-40 sm:inline">•</span>}
              {user.email && <span className="truncate">{user.email}</span>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
