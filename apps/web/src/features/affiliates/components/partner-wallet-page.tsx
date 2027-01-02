'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ArrowLeftIcon, CheckIcon, ShieldCheckIcon, SparklesIcon, WalletIcon } from '@ff/ui';
import { toast } from 'sonner';

import { fetcher } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';

import { getMyAffiliateDashboardAction } from '../services/affiliate.actions';
import { type MyAffiliateDashboardResponse } from '../types';
import { setHeaderPreviewPartner } from '../utils/affiliate-storage';
import { getPartnerTier } from '../utils/partner-tier';

export function PartnerWalletPage() {
  const user = useAuthStore((state) => state.user);
  const router = useRouter();
  const [data, setData] = useState<MyAffiliateDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [upiInput, setUpiInput] = useState('');
  const [requesting, setRequesting] = useState(false);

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
      if (res.profile?.upiId) {
        setUpiInput((prev) => prev || res.profile?.upiId || '');
      }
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
  const config = data?.config ?? {
    defaultRate: 5,
    defaultMaxCommission: 100,
    returnWindowDays: 7,
    minPayoutAmount: 500,
  };
  const trends = data?.analytics?.trends ?? [];
  const payouts = data?.payouts ?? [];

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

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      return;
    }
    const amt = Number(payoutAmount);
    if (!Number.isFinite(amt) || amt < config.minPayoutAmount) {
      toast.error(`Minimum payout is ₹${config.minPayoutAmount}.`);
      return;
    }
    if (amt > profile.availableBalance) {
      toast.error('Amount exceeds your available balance.');
      return;
    }
    if (!upiInput.trim()) {
      toast.error('Enter your UPI ID.');
      return;
    }

    setRequesting(true);
    try {
      await fetcher('/affiliates/payouts', {
        method: 'POST',
        body: JSON.stringify({ amount: amt, upiId: upiInput.trim() }),
      });
      toast.success('Payout request submitted!');
      setPayoutAmount('');
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to request payout.');
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-background text-foreground min-h-screen px-3 pt-4 pb-28 sm:px-6 md:px-8 md:pt-24">
        <main className="mx-auto max-w-5xl space-y-4">
          <div className="bg-foreground/5 rounded-border h-12 w-48 animate-pulse" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-foreground/5 rounded-border h-24 animate-pulse" />
            ))}
          </div>
          <div className="bg-foreground/5 rounded-border h-36 animate-pulse" />
        </main>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
        <div className="border-border rounded-border max-w-sm space-y-4 border p-6 text-center">
          <p className="text-xs font-bold uppercase opacity-60">
            {!user ? 'Please sign in to view your partner wallet.' : 'Join Fashion Friday Partners first.'}
          </p>
          <button
            type="button"
            onClick={() => {
              router.replace(!user ? '/login?next=/account/earn/wallet' : '/account/earn');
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

  const earningRows = [...trends]
    .reverse()
    .filter((d) => d.orders > 0 || d.earnings > 0 || d.visitors > 0);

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
                Store Wallet
              </h1>
            </div>
          </div>

          <Link
            href="/account/earn/sales"
            className="border-border hover:bg-foreground/5 rounded-border inline-flex h-9 -skew-x-[12deg] items-center border px-4 text-[10px] font-black tracking-[0.18em] uppercase transition"
          >
            <span className="skew-x-[12deg]">View Sales</span>
          </Link>
        </div>

        {/* Balance & Margin Summary */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div className={`rounded-border flex flex-col gap-2 border p-4 sm:p-5 ${tier.uiHighlightCard}`}>
            <div className={`flex items-center gap-2 ${tier.accentText}`}>
              <WalletIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">Available</span>
            </div>
            <h3 className="text-xl font-black tracking-tighter tabular-nums italic sm:text-2xl">
              ₹{profile.availableBalance.toLocaleString('en-IN')}
            </h3>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col gap-2 border p-4 sm:p-5">
            <div className="flex items-center gap-2 opacity-50">
              <ShieldCheckIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">
                Pending ({config.returnWindowDays}d)
              </span>
            </div>
            <h3 className="text-xl font-black tracking-tighter tabular-nums italic opacity-80 sm:text-2xl">
              ₹{profile.pendingBalance.toLocaleString('en-IN')}
            </h3>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col gap-2 border p-4 sm:p-5">
            <div className="flex items-center gap-2 opacity-50">
              <CheckIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">Paid Out</span>
            </div>
            <h3 className="text-xl font-black tracking-tighter tabular-nums italic sm:text-2xl">
              ₹{profile.totalPaidOut.toLocaleString('en-IN')}
            </h3>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col gap-2 border p-4 sm:p-5">
            <div className={`flex items-center gap-2 ${tier.uiAccentText}`}>
              <SparklesIcon size={16} />
              <span className="text-[8px] font-black tracking-[0.2em] uppercase">
                Margin Share
              </span>
            </div>
            <h3 className="text-lg font-black tracking-tighter italic sm:text-xl">
              Up to 40%
            </h3>
          </div>
        </section>

        {/* Withdrawal / UPI Payout Form */}
        <section className="bg-background border-border rounded-border space-y-4 border p-4 sm:p-6">
          <div className="space-y-1">
            <h2 className="text-[10px] font-black tracking-[0.28em] uppercase opacity-65">
              Withdraw to UPI
            </h2>
            <p className="text-xs opacity-60">
              Minimum ₹{config.minPayoutAmount} • No max limit • Zero platform fees • Transferred
              directly to your UPI ID.
            </p>
          </div>

          {profile.status !== 'APPROVED' ? (
            <div className="border-border bg-background-muted/30 rounded-border border p-4 text-xs opacity-70">
              Withdrawals unlock once your store is approved by the Fashion Friday team.
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleRequestPayout(e)}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                value={upiInput}
                onChange={(e) => {
                  setUpiInput(e.target.value);
                }}
                placeholder="yourname@upi"
                className={`border-border bg-foreground/[0.03] rounded-border h-11 flex-1 border px-3.5 text-sm font-medium outline-none ${tier.uiFocusBorder}`}
              />
              <input
                type="number"
                min={config.minPayoutAmount}
                step="1"
                value={payoutAmount}
                onChange={(e) => {
                  setPayoutAmount(e.target.value);
                }}
                placeholder={`₹${config.minPayoutAmount}+`}
                className={`border-border bg-foreground/[0.03] rounded-border h-11 border px-3.5 text-sm font-bold outline-none sm:w-36 ${tier.uiFocusBorder}`}
              />
              <button
                type="submit"
                disabled={requesting || profile.availableBalance < config.minPayoutAmount}
                className="bg-foreground text-background rounded-border h-11 -skew-x-[12deg] px-7 text-[10px] font-black tracking-[0.2em] uppercase transition-opacity disabled:opacity-40"
              >
                <span className="inline-block skew-x-[12deg]">
                  {requesting ? 'Requesting...' : 'Withdraw'}
                </span>
              </button>
            </form>
          )}
        </section>

        {/* Daily Earnings Breakdown */}
        <section className="bg-background border-border rounded-border overflow-hidden border">
          <div className="border-border bg-background-muted/20 flex items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
            <h2 className="text-[9px] font-black tracking-[0.24em] uppercase opacity-60">
              Daily Earnings (30D)
            </h2>
            <span className="font-mono text-[10px] font-bold tabular-nums">
              Total: ₹
              {trends.reduce((sum, d) => sum + d.earnings, 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-border/60 border-b text-[9px] font-black tracking-[0.18em] uppercase opacity-45">
                <tr>
                  <th className="px-4 py-2.5 sm:px-5">Date</th>
                  <th className="px-3 py-2.5 text-right sm:px-5">Visitors</th>
                  <th className="px-3 py-2.5 text-right sm:px-5">Orders</th>
                  <th className="px-4 py-2.5 text-right sm:px-5">Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-border/40 divide-y">
                {earningRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-[11px] opacity-45">
                      No earnings recorded in the last 30 days yet.
                    </td>
                  </tr>
                ) : (
                  earningRows.map((row) => (
                    <tr key={row.date} className="hover:bg-foreground/[0.02]">
                      <td className="px-4 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap sm:px-5">
                        {new Date(`${row.date}T00:00:00Z`).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums sm:px-5">
                        {row.visitors}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums sm:px-5">
                        {row.orders}
                      </td>
                      <td className="px-4 py-2.5 text-right font-black whitespace-nowrap tabular-nums italic sm:px-5">
                        ₹{row.earnings.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Payout History */}
        <section className="space-y-3">
          <h2 className="text-[9px] font-black tracking-[0.28em] uppercase opacity-55">
            Payout History ({payouts.length})
          </h2>
          {payouts.length === 0 ? (
            <div className="bg-background-muted/20 border-border rounded-border border p-8 text-center">
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase opacity-45">
                No payouts requested yet.
              </p>
            </div>
          ) : (
            <div className="bg-background border-border rounded-border divide-border/50 divide-y overflow-hidden border">
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
                  <div className="min-w-0">
                    <p className="text-sm font-black tabular-nums italic">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </p>
                    <p className="truncate font-mono text-[10px] opacity-45">
                      {p.upiId} • {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                      {p.utrReference ? ` • UTR: ${p.utrReference}` : ''}
                    </p>
                  </div>
                  <span className="border-border bg-background-muted/40 rounded-border shrink-0 border px-3 py-1 text-[8px] font-black tracking-[0.2em] uppercase">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
