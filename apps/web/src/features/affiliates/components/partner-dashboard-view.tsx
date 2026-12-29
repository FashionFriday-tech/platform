'use client';

import React, { useState } from 'react';

import {
  CheckIcon,
  CopyIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WalletIcon,
} from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import { fetcher } from '@/lib/api-client';

import {
  type AffiliateCommissionItem,
  type AffiliateCommissionStatus,
  type AffiliatePayoutItem,
  type AffiliateProfileData,
} from '../types';

interface PartnerDashboardViewProps {
  profile: AffiliateProfileData;
  commissions: AffiliateCommissionItem[];
  payouts: AffiliatePayoutItem[];
  minPayoutAmount: number;
  returnWindowDays: number;
  onRefresh: () => Promise<void>;
}

export function PartnerDashboardView({
  profile,
  commissions,
  payouts,
  minPayoutAmount,
  returnWindowDays,
  onRefresh,
}: PartnerDashboardViewProps) {
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<'ALL' | AffiliateCommissionStatus>('ALL');
  const [payoutAmount, setPayoutAmount] = useState('');
  const [upiInput, setUpiInput] = useState(profile.upiId || '');
  const [requesting, setRequesting] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/a/${profile.slug}`
      : `/a/${profile.slug}`;

  const handleCopy = () => {
    void navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    toast.success('Partner link copied!');
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile.displayName} × Fashion Friday`,
          text: `Shop my curated picks on Fashion Friday!`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy();
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payoutAmount);
    if (!Number.isFinite(amt) || amt < minPayoutAmount) {
      toast.error(`Minimum payout is ₹${minPayoutAmount}.`);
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
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to request payout.');
    } finally {
      setRequesting(false);
    }
  };

  const filteredCommissions =
    filter === 'ALL' ? commissions : commissions.filter((c) => c.status === filter);

  const statusBadge = {
    PENDING: 'bg-orange-500/10 text-orange-500 border-orange-500/30',
    APPROVED: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30',
    SUSPENDED: 'bg-red-500/10 text-red-500 border-red-500/30',
    REJECTED: 'bg-red-500/10 text-red-500 border-red-500/30',
  }[profile.status];

  return (
    <div className="bg-background text-foreground min-h-screen px-4 py-10 transition-colors duration-500 md:px-8">
      <main className="mx-auto max-w-4xl space-y-4 md:pt-20">
        {/* Hero Card (matches ReferralHero design) */}
        <section className="relative space-y-6 overflow-hidden rounded-xl rounded-tr-[4rem] rounded-bl-[4rem] bg-zinc-950 p-6 text-white shadow-xl md:p-8">
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />

          <div className="relative z-10 space-y-6">
            <div className="flex flex-col items-start gap-4 md:flex-row md:items-center">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10">
                <SparklesIcon size={24} className="text-white" />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black tracking-tight uppercase italic md:text-2xl">
                    {profile.displayName}
                  </h2>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[9px] font-black tracking-widest uppercase ${statusBadge}`}
                  >
                    {profile.status}
                  </span>
                </div>
                <p className="mt-1.5 max-w-xl text-xs text-white/70 md:text-sm">
                  {profile.commissionRate}% commission (max ₹{profile.maxCommissionPerOrder}/order) •{' '}
                  {returnWindowDays}-day delivery hold • UPI payout min ₹{minPayoutAmount}
                </p>
              </div>
            </div>

            {profile.status === 'APPROVED' ? (
              <div className="flex flex-col items-stretch gap-3 rounded-2xl border border-white/10 bg-black/50 p-3 lg:flex-row">
                <div className="flex flex-1 items-center gap-3 rounded-xl bg-black/70 px-4 py-3">
                  <span className="truncate font-mono text-[11px] font-bold tracking-wide text-white">
                    {shareUrl}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="ml-auto flex shrink-0 items-center gap-1 text-white/60 transition hover:text-white"
                  >
                    {copied ? (
                      <>
                        <CheckIcon size={14} className="text-emerald-400" />
                        <span className="text-[10px] font-bold uppercase">Copied</span>
                      </>
                    ) : (
                      <>
                        <CopyIcon size={14} />
                        <span className="text-[10px] font-bold uppercase">Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="rounded-border flex h-12 -skew-x-[12deg] items-center justify-center bg-white px-8 text-[11px] font-black tracking-widest text-black uppercase shadow-xl transition-all active:scale-95"
                >
                  <span className="flex skew-x-[12deg] items-center gap-2">
                    <ShareIcon size={16} /> Share Store Link
                  </span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-white/80">
                {profile.status === 'PENDING' &&
                  'Your application is under review by the Fashion Friday team. Once approved, your co-branded store link will appear here.'}
                {profile.status === 'SUSPENDED' &&
                  'Your partner account is currently suspended. Please contact support for assistance.'}
                {profile.status === 'REJECTED' &&
                  'Your partner application was not approved at this time.'}
              </div>
            )}
          </div>
        </section>

        {/* Metrics (matches ReferralMetrics 3-card grid) */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="bg-background border-border flex items-center gap-4 rounded-2xl border p-5 shadow-sm">
            <div className="bg-emerald-500/10 rounded-xl p-2.5 text-emerald-500">
              <WalletIcon size={20} />
            </div>
            <div>
              <p className="mb-0.5 text-[7px] font-black tracking-[0.2em] uppercase opacity-40">
                Available to Withdraw
              </p>
              <h3 className="text-lg font-black tracking-tighter text-emerald-500 italic">
                ₹{profile.availableBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border flex items-center gap-4 rounded-2xl border p-5 shadow-sm">
            <div className="bg-orange-500/10 rounded-xl p-2.5 text-orange-500">
              <ShieldCheckIcon size={20} />
            </div>
            <div>
              <p className="mb-0.5 text-[7px] font-black tracking-[0.2em] uppercase opacity-40">
                Pending ({returnWindowDays}d Hold)
              </p>
              <h3 className="text-lg font-black tracking-tighter text-orange-500 italic">
                ₹{profile.pendingBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border flex items-center gap-4 rounded-2xl border p-5 shadow-sm">
            <div className="bg-foreground/5 rounded-xl p-2.5">
              <CheckIcon size={20} />
            </div>
            <div>
              <p className="mb-0.5 text-[7px] font-black tracking-[0.2em] uppercase opacity-40">
                Total Paid Out
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                ₹{profile.totalPaidOut.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>
        </div>

        {/* Payout Request Card */}
        {profile.status === 'APPROVED' && (
          <section className="bg-background border-border rounded-3xl border p-5 shadow-sm">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="space-y-1">
                <h3 className="text-[9px] font-black tracking-[0.3em] uppercase opacity-60">
                  Request UPI Payout
                </h3>
                <p className="text-xs opacity-60">
                  Minimum ₹{minPayoutAmount} • Zero fee • Manual admin transfer to your UPI
                </p>
              </div>
              <form
                onSubmit={(e) => void handleRequestPayout(e)}
                className="flex w-full flex-col gap-2 sm:flex-row md:w-auto"
              >
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => {
                    setUpiInput(e.target.value);
                  }}
                  placeholder="yourname@upi"
                  className="border-border bg-foreground/[0.03] h-10 rounded-xl border px-3 text-xs font-medium outline-none sm:w-44"
                />
                <input
                  type="number"
                  min={minPayoutAmount}
                  step="1"
                  value={payoutAmount}
                  onChange={(e) => {
                    setPayoutAmount(e.target.value);
                  }}
                  placeholder={`₹${minPayoutAmount}+`}
                  className="border-border bg-foreground/[0.03] h-10 rounded-xl border px-3 text-xs font-bold outline-none sm:w-28"
                />
                <button
                  type="submit"
                  disabled={requesting || profile.availableBalance < minPayoutAmount}
                  className="bg-foreground text-background rounded-border h-10 -skew-x-[12deg] px-5 text-[10px] font-black tracking-widest uppercase transition-opacity disabled:opacity-40"
                >
                  <span className="inline-block skew-x-[12deg]">
                    {requesting ? 'Sending...' : 'Withdraw'}
                  </span>
                </button>
              </form>
            </div>
          </section>
        )}

        {/* Orders / Commissions Grid (matches ReferralActivity card grid) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3">
            <h3 className="text-[9px] font-black tracking-[0.3em] uppercase opacity-60">
              Partner Orders ({commissions.length})
            </h3>
            <div className="bg-foreground/5 border-border flex items-center gap-1 rounded-xl border p-1">
              {(['ALL', 'PENDING', 'RELEASED', 'CANCELLED'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setFilter(s);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-[8px] font-black tracking-widest uppercase transition-all ${
                    filter === s ? 'bg-background text-foreground shadow-sm' : 'opacity-40'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {filteredCommissions.length === 0 ? (
            <div className="bg-background border-border rounded-3xl border p-8 text-center shadow-sm">
              <p className="text-xs font-bold tracking-wide uppercase opacity-50">
                No partner orders yet. Share your link to start earning!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <AnimatePresence mode="popLayout">
                {filteredCommissions.map((item) => {
                  const dateLabel = new Date(item.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: '2-digit',
                  });
                  return (
                    <motion.div
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      key={item.id}
                      className="bg-background border-border flex h-36 flex-col justify-between rounded-3xl border p-5 shadow-sm"
                    >
                      <div className="flex items-start justify-between">
                        <div
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.status === 'RELEASED'
                              ? 'bg-emerald-500 shadow-[0_0_8px_emerald]'
                              : item.status === 'CANCELLED'
                                ? 'bg-red-500'
                                : 'bg-orange-500'
                          }`}
                        />
                        <span
                          className={`text-[8px] font-black tracking-widest uppercase ${
                            item.status === 'RELEASED'
                              ? 'text-emerald-500'
                              : item.status === 'CANCELLED'
                                ? 'text-red-500'
                                : 'text-orange-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <div>
                        <h4 className="truncate text-[11px] font-black tracking-tight uppercase italic">
                          {item.buyerName}
                        </h4>
                        <p className="text-[8px] font-bold tracking-wider uppercase opacity-40">
                          Order ₹{item.orderAmount.toLocaleString('en-IN')}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between">
                          <span className="text-[8px] font-bold tracking-widest uppercase opacity-30">
                            {dateLabel}
                          </span>
                          <span
                            className={`text-xs font-black italic ${
                              item.status === 'RELEASED'
                                ? 'text-emerald-500'
                                : item.status === 'CANCELLED'
                                  ? 'line-through opacity-30'
                                  : 'text-foreground'
                            }`}
                          >
                            ₹{item.commissionAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Payout History */}
        {payouts.length > 0 && (
          <div className="space-y-3 pt-4 pb-20">
            <h3 className="px-2 text-[9px] font-black tracking-[0.3em] uppercase opacity-60">
              Payout History
            </h3>
            <div className="bg-background border-border divide-border/40 divide-y overflow-hidden rounded-3xl border shadow-sm">
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="text-xs font-black italic">
                      ₹{p.amount.toLocaleString('en-IN')} → {p.upiId}
                    </p>
                    <p className="text-[9px] font-bold uppercase opacity-40">
                      {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                      {p.utrReference ? ` • UTR: ${p.utrReference}` : ''}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[8px] font-black tracking-widest uppercase ${
                      p.status === 'PAID'
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : p.status === 'REJECTED'
                          ? 'bg-red-500/10 text-red-500'
                          : 'bg-orange-500/10 text-orange-500'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
