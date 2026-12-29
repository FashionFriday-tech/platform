'use client';

import React from 'react';

import { ShieldCheckIcon } from '@ff/ui';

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

  if (loading) {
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
          <div className="bg-foreground text-background rounded-border flex h-16 w-16 shrink-0 items-center justify-center text-xl font-black tracking-tight uppercase sm:h-20 sm:w-20 sm:text-2xl">
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-foreground truncate text-xl font-black tracking-tight uppercase sm:text-2xl">
                {displayName}
              </h1>
              {isVerified && (
                <span className="inline-flex shrink-0 items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                  <ShieldCheckIcon size={12} />
                  Verified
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
