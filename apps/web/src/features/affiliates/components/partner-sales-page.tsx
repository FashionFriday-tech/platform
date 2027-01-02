'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ArrowLeftIcon, PackageIcon, SparklesIcon, WalletIcon } from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';

import { fetcher } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';

import { getMyAffiliateDashboardAction } from '../services/affiliate.actions';
import {
  type AffiliateCommissionStatus,
  type MyAffiliateDashboardResponse,
} from '../types';
import { setHeaderPreviewPartner } from '../utils/affiliate-storage';
import { getPartnerTier } from '../utils/partner-tier';

export function PartnerSalesPage() {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  const [data, setData] = useState<MyAffiliateDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | AffiliateCommissionStatus>('ALL');

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const actionRes = await getMyAffiliateDashboardAction();
      const res = actionRes.success
        ? actionRes.data
        : await fetcher<MyAffiliateDashboardResponse>('/affiliates/me', { cache: 'no-store' });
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

  const profile = data?.profile ?? null;
  const tier = getPartnerTier(profile?.totalOrders ?? 0, profile?.tier ?? null);
  const commissions = data?.commissions ?? [];
  const totalVisitors = data?.analytics?.totalVisitors ?? 0;

  useEffect(() => {
    if (!profile) {
      return;
    }
    setHeaderPreviewPartner({
      id: profile.id,
      slug: profile.slug,
      displayName: profile.displayName,
      logoType: profile.logoType,
      logoText: profile.logoText,
      logoImageUrl: profile.logoImageUrl,
    });
    return () => {
      setHeaderPreviewPartner(null);
    };
  }, [profile]);

  if (loading) {
    return (
      <div className="bg-background text-foreground min-h-screen px-3 pt-4 pb-28 sm:px-6 md:px-8 md:pt-24">
        <main className="mx-auto max-w-5xl space-y-4">
          <div className="bg-foreground/5 rounded-border h-12 w-48 animate-pulse" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-foreground/5 rounded-border h-24 animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-foreground/5 rounded-border h-36 animate-pulse" />
            ))}
          </div>
        </main>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
        <div className="border-border rounded-border max-w-sm space-y-4 border p-6 text-center">
          <p className="text-xs font-bold uppercase opacity-60">
            {!user ? 'Please sign in to view your store sales.' : 'Join Fashion Friday Partners first.'}
          </p>
          <button
            type="button"
            onClick={() => {
              router.replace(!user ? '/login?next=/account/earn/sales' : '/account/earn');
            }}
            className="bg-foreground text-background rounded-border h-10 -skew-x-[12deg] px-6 text-[10px] font-black tracking-[0.2em] uppercase"
          >
            <span className="inline-block skew-x-[12deg]">
              {!user ? 'Sign In' : 'Open Store Hub'}
            </span>
          </button>
        </div>
      </div>
    );
  }

  const filtered = filter === 'ALL' ? commissions : commissions.filter((c) => c.status === filter);
  const conversionRate =
    totalVisitors > 0 ? ((commissions.length / totalVisitors) * 100).toFixed(1) : '0.0';

  return (
    <div className="bg-background text-foreground min-h-screen overflow-x-clip px-3 pt-4 pb-28 sm:px-6 md:px-8 md:pt-24 lg:pb-20">
      <main className="mx-auto max-w-5xl space-y-5">
        {/* Back + Title */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/account/earn"
              className="border-border hover:bg-foreground/5 rounded-border flex h-10 w-10 shrink-0 items-center justify-center border transition"
              aria-label="Back to Store Dashboard"
            >
              <ArrowLeftIcon size={16} />
            </Link>
            <div>
              <p className="text-[9px] font-black tracking-[0.24em] uppercase opacity-45">
                {profile.displayName}
              </p>
              <h1 className="text-xl font-black tracking-tight uppercase italic sm:text-2xl">
                Store Sales
              </h1>
            </div>
          </div>

          <Link
            href="/account/earn/wallet"
            className="border-border hover:bg-foreground/5 rounded-border inline-flex h-9 -skew-x-[12deg] items-center border px-4 text-[10px] font-black tracking-[0.18em] uppercase transition"
          >
            <span className="skew-x-[12deg]">Wallet</span>
          </Link>
        </div>

        {/* Sales Summary */}
        <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          <div className="bg-background border-border rounded-border flex flex-col gap-2 border p-4 sm:p-5">
            <div className="flex items-center gap-2 opacity-50">
              <PackageIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">Total Orders</span>
            </div>
            <h3 className="text-xl font-black tracking-tighter tabular-nums italic sm:text-2xl">
              {commissions.length}
            </h3>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col gap-2 border p-4 sm:p-5">
            <div className={`flex items-center gap-2 ${tier.uiAccentText}`}>
              <SparklesIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">Conversion</span>
            </div>
            <h3 className="text-xl font-black tracking-tighter tabular-nums italic sm:text-2xl">
              {conversionRate}%
            </h3>
          </div>

          <div className="bg-background border-border rounded-border col-span-2 flex flex-col gap-2 border p-4 sm:col-span-1 sm:p-5">
            <div className="flex items-center gap-2 opacity-50">
              <WalletIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">
                Lifetime Earned
              </span>
            </div>
            <h3 className="text-xl font-black tracking-tighter tabular-nums italic sm:text-2xl">
              ₹{profile.totalEarned.toLocaleString('en-IN')}
            </h3>
          </div>
        </section>

        {/* Filter Tabs + Orders Grid */}
        <section className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[9px] font-black tracking-[0.28em] uppercase opacity-55">
              Orders ({filtered.length})
            </h2>
            <div className="bg-background-muted/40 border-border rounded-border flex max-w-full items-center gap-1 overflow-x-auto border p-1">
              {(['ALL', 'PENDING', 'RELEASED', 'CANCELLED'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setFilter(s);
                  }}
                  className={`rounded-border shrink-0 px-3 py-1.5 text-[8px] font-black tracking-widest whitespace-nowrap uppercase transition-all ${
                    filter === s ? 'bg-foreground text-background shadow-xs' : 'opacity-45'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-background-muted/20 border-border rounded-border border p-10 text-center">
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase opacity-45">
                No store orders yet. Share your link to start earning!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filtered.map((item) => {
                  const dateLabel = new Date(item.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: '2-digit',
                  });
                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      key={item.id}
                      className="bg-background border-border rounded-border flex flex-col justify-between gap-4 border p-5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[9px] font-bold uppercase opacity-40">
                          {dateLabel}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[8px] font-black tracking-[0.18em] uppercase">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.status === 'RELEASED'
                                ? 'bg-emerald-500'
                                : item.status === 'CANCELLED'
                                  ? 'bg-red-500'
                                  : tier.dotBgClass
                            }`}
                          />
                          {item.status}
                        </span>
                      </div>

                      <div>
                        <h4 className="truncate text-sm font-black tracking-tight uppercase italic">
                          {item.buyerName}
                        </h4>

                        {item.items && item.items.length > 0 && (
                          <div className="mt-2.5 space-y-1.5">
                            {item.items.slice(0, 2).map((prod) => (
                              <div key={prod.id} className="flex items-center gap-2.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={prod.image}
                                  alt={prod.name}
                                  className="border-border rounded-border h-9 w-9 shrink-0 border object-cover"
                                />
                                <p className="line-clamp-1 text-[11px] font-semibold opacity-80">
                                  {prod.name}
                                </p>
                              </div>
                            ))}
                            {item.items.length > 2 && (
                              <p className="text-[9px] font-bold uppercase opacity-40">
                                +{item.items.length - 2} more item
                                {item.items.length - 2 > 1 ? 's' : ''}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex items-end justify-between border-t border-dashed border-current/10 pt-2">
                          <span className="text-[10px] font-semibold uppercase opacity-45">
                            Order ₹{item.orderAmount.toLocaleString('en-IN')}
                          </span>
                          <span
                            className={`text-base font-black italic ${
                              item.status === 'CANCELLED' ? 'line-through opacity-35' : ''
                            }`}
                          >
                            +₹{item.commissionAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
