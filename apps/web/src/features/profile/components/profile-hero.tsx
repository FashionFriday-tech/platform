'use client';

import React from 'react';
import Link from 'next/link';

import { ArrowRightIcon, ShieldCheckIcon } from '@ff/ui';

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
        <div className="border-border bg-background-muted/30 h-32 animate-pulse rounded-none border" />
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
      <div className="border-border bg-background flex flex-col justify-between gap-6 rounded-none border p-5 sm:flex-row sm:items-center sm:p-8">
        {/* Real User Identity */}
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <div className="bg-foreground text-background flex h-16 w-16 shrink-0 items-center justify-center rounded-none text-xl font-black tracking-tight uppercase sm:h-20 sm:w-20 sm:text-2xl">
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

        {/* Clean Edit Profile CTA */}
        <div className="group relative inline-flex shrink-0 self-start sm:self-center">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
          />
          <Link
            href="/account/profile"
            className="bg-foreground text-background relative z-10 inline-flex -skew-x-[12deg] items-center justify-center border border-zinc-800 px-6 py-3 text-xs font-black tracking-[0.18em] uppercase transition-opacity hover:opacity-90 active:scale-95 dark:border-zinc-300"
          >
            <span className="flex skew-x-[12deg] items-center gap-2">
              Edit Profile
              <ArrowRightIcon size={14} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
