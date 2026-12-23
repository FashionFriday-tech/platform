'use client';

import React from 'react';
import Link from 'next/link';

import { useReferral } from '../hooks/use-referral';
import { ReferralActivity } from './referral-activity';
import { ReferralHero } from './referral-hero';
import { ReferralMetrics } from './referral-metrics';

export function ReferralsPage() {
  const {
    copied,
    isLoading,
    error,
    isUnauthorized,
    reload,
    sortCriteria,
    setSortCriteria,
    referralCode,
    metrics,
    sortedUsers,
    handleCopy,
    onShareClick,
  } = useReferral();

  if (isLoading) {
    return (
      <div className="bg-background text-foreground min-h-screen px-4 py-10 md:px-8">
        <main className="mx-auto max-w-4xl space-y-4 md:pt-20">
          <div className="bg-foreground/5 h-52 animate-pulse rounded-xl rounded-tr-[4rem] rounded-bl-[4rem]" />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="bg-foreground/5 h-24 animate-pulse rounded-2xl" />
            <div className="bg-foreground/5 h-24 animate-pulse rounded-2xl" />
            <div className="bg-foreground/5 h-24 animate-pulse rounded-2xl" />
          </div>
        </main>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-background text-foreground min-h-screen px-4 py-10 md:px-8">
        <main className="mx-auto max-w-4xl space-y-4 md:pt-20">
          <div className="border-border rounded-3xl border p-8 text-center">
            <p className="text-sm font-bold opacity-70">{error}</p>
            {isUnauthorized ? (
              <Link
                href="/login?next=/account/referrals"
                className="bg-foreground text-background mt-4 inline-block rounded-xl px-5 py-2 text-xs font-black tracking-widest uppercase"
              >
                Sign In
              </Link>
            ) : (
              <button
                onClick={() => {
                  void reload();
                }}
                className="bg-foreground text-background mt-4 rounded-xl px-5 py-2 text-xs font-black tracking-widest uppercase"
              >
                Retry
              </button>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="bg-background text-foreground min-h-screen px-4 py-10 transition-colors duration-500 md:px-8">
      <main className="mx-auto max-w-4xl space-y-4 md:pt-20">
        <ReferralHero
          referralCode={referralCode || 'LOADING...'}
          copied={copied}
          handleCopy={handleCopy}
          onShareClick={onShareClick}
        />

        <ReferralMetrics metrics={metrics} />

        <ReferralActivity
          sortedUsers={sortedUsers}
          sortCriteria={sortCriteria}
          setSortCriteria={setSortCriteria}
        />
      </main>
    </div>
  );
}
