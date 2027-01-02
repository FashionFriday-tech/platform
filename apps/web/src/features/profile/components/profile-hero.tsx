'use client';

import React, { useEffect, useState } from 'react';

import { ShieldCheckIcon } from '@ff/ui';

import { getMyAffiliateDashboardAction } from '@/features/affiliates/services/affiliate.actions';
import { type MyAffiliateDashboardResponse } from '@/features/affiliates/types';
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

  const userId = user?.id ?? null;

  useEffect(() => {
    if (!userId) {
      setIsAffiliate(false);
      return;
    }
    let cancelled = false;

    const checkPartnerStatus = async () => {
      try {
        const actionRes = await getMyAffiliateDashboardAction();
        if (actionRes.success) {
          if (!cancelled) {
            setIsAffiliate(Boolean(actionRes.data?.enrolled && actionRes.data.profile?.status === 'APPROVED'));
          }
          return;
        }
        const hasLocalToken =
          typeof window !== 'undefined' &&
          Boolean(localStorage.getItem('accessToken') || localStorage.getItem('refreshToken'));
        if (actionRes.status === 401 && hasLocalToken) {
          const res = await fetcher<MyAffiliateDashboardResponse>('/affiliates/me', {
            cache: 'no-store',
          });
          if (!cancelled) {
            setIsAffiliate(Boolean(res?.enrolled && res.profile?.status === 'APPROVED'));
          }
          return;
        }
        if (!cancelled) {
          setIsAffiliate(false);
        }
      } catch {
        if (!cancelled) {
          setIsAffiliate(false);
        }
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
              isAffiliate
                ? 'border border-amber-200/80 bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 text-black shadow-[0_0_20px_rgba(245,158,11,0.35)]'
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
                  title={isAffiliate ? 'Verified Partner' : 'Verified Member'}
                  aria-label={isAffiliate ? 'Verified Partner' : 'Verified Member'}
                  className={`inline-flex shrink-0 items-center justify-center ${
                    isAffiliate
                      ? 'text-amber-400 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]'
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
