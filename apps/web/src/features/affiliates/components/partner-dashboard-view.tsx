'use client';

import React, { useEffect, useState } from 'react';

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
  type AffiliateAnalyticsSummary,
  type AffiliateCommissionItem,
  type AffiliateCommissionStatus,
  type AffiliatePayoutItem,
  type AffiliateProfileData,
} from '../types';
import { setHeaderPreviewPartner } from '../utils/affiliate-storage';
import { PartnerBadgeIcon } from './affiliate-brand-logo';
import { PartnerEditProfileModal } from './partner-edit-profile-modal';
import { PartnerTrendsChart } from './partner-trends-chart';

interface PartnerDashboardViewProps {
  profile: AffiliateProfileData;
  analytics?: AffiliateAnalyticsSummary;
  commissions: AffiliateCommissionItem[];
  payouts: AffiliatePayoutItem[];
  minPayoutAmount: number;
  returnWindowDays: number;
  onRefresh: () => Promise<void>;
}

/** Minimal brushed-gold EMV chip SVG */
function CardChipSvg() {
  return (
    <svg
      viewBox="0 0 46 34"
      fill="none"
      className="h-8 w-11 shrink-0 sm:h-9 sm:w-12"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="ff-partner-chip-gold"
          x1="0"
          y1="0"
          x2="46"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f8e3a8" />
          <stop offset="45%" stopColor="#c9972c" />
          <stop offset="100%" stopColor="#8c6213" />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="44.5"
        height="32.5"
        rx="6"
        fill="url(#ff-partner-chip-gold)"
        stroke="#fff3c9"
        strokeOpacity="0.45"
      />
      <path
        d="M15 1v32M31 1v32M1 12h14M1 22h14M31 12h14M31 22h14M15 17h16"
        stroke="#3b2805"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Minimal contactless NFC wave icon */
function ContactlessSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-[#f5d68a]/70" aria-hidden="true">
      <path
        d="M8.5 15.5a5 5 0 0 1 0-7"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M11.8 18a8.5 8.5 0 0 1 0-12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M15.2 20.5a12 12 0 0 1 0-17"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PartnerDashboardView({
  profile,
  analytics,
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
  const [showEditProfile, setShowEditProfile] = useState(false);

  // Show the partner's own flipping store header in the real top Header bar
  // while on /account/earn (without setting any checkout/affiliate cookie).
  useEffect(() => {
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
  }, [
    profile.id,
    profile.slug,
    profile.displayName,
    profile.logoType,
    profile.logoText,
    profile.logoImageUrl,
  ]);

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

  const statusTone = {
    PENDING: 'border-[#d4a238]/50 bg-[#d4a238]/10 text-[#f5d68a]',
    APPROVED: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
    SUSPENDED: 'border-red-500/40 bg-red-500/10 text-red-400',
    REJECTED: 'border-red-500/40 bg-red-500/10 text-red-400',
  }[profile.status];

  return (
    <div className="bg-background text-foreground min-h-screen overflow-x-clip px-3 pt-4 pb-28 transition-colors duration-500 sm:px-6 md:px-8 md:pt-24 lg:pb-20">
      <main className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
        {/* Hero Card — Latest Luxury Black + Brushed Gold Editorial Style */}
        <section className="ff-gold-bg-gloss rounded-border relative space-y-4 border p-4 text-white shadow-2xl sm:space-y-6 sm:p-6 md:p-8">
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#d4a238]/12 blur-3xl" />

          <div className="relative z-10 space-y-4">
            {/* Show status badge only when not approved */}
            {profile.status !== 'APPROVED' && (
              <div className="flex items-center justify-start">
                <span
                  className={`inline-flex -skew-x-[12deg] items-center border px-3 py-1 text-[9px] font-black tracking-[0.22em] uppercase ${statusTone}`}
                >
                  <span className="skew-x-[12deg]">{profile.status}</span>
                </span>
              </div>
            )}

            {/* Personalized Luxury Matte-Black & Gold Metal Partner Card */}
            <div className="ff-gold-bg-gloss relative mx-auto flex aspect-[1.62/1] w-full max-w-[460px] flex-col justify-between overflow-hidden rounded-[18px] border border-[#d4a238]/55 p-4 text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_40px_-12px_rgba(212,162,56,0.35)] sm:rounded-[20px] sm:p-6">
              <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#d4a238]/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-[#f5d68a]/10 blur-3xl" />
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(-35deg, #f5d68a 0px, #f5d68a 1px, transparent 1px, transparent 14px)',
                }}
              />

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="ff-gold-text-gloss text-xs font-black tracking-[0.2em] uppercase italic sm:text-base sm:tracking-[0.22em]">
                    Fashion Friday
                  </p>
                  <p className="text-[7px] font-bold tracking-[0.28em] text-white/50 uppercase sm:text-[8px] sm:tracking-[0.32em]">
                    Partners Metal Card
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-full border border-[#d4a238]/40 bg-black/40 px-2 py-0.5 sm:gap-1.5 sm:px-2.5 sm:py-1">
                  <PartnerBadgeIcon className="h-3 w-3 text-[#f5d68a] sm:h-3.5 sm:w-3.5" />
                  <span className="text-[7px] font-black tracking-[0.16em] text-[#f5d68a] uppercase sm:text-[8px] sm:tracking-[0.2em]">
                    {profile.status === 'APPROVED' ? 'Partner' : profile.status}
                  </span>
                </div>
              </div>

              <div className="relative z-10 space-y-2 sm:space-y-4">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <CardChipSvg />
                  <ContactlessSvg />
                </div>

                <div className="flex items-center justify-between gap-1 font-mono text-[10px] font-bold tracking-[0.12em] whitespace-nowrap text-[#f7e2a8] uppercase drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] sm:text-sm sm:tracking-[0.2em]">
                  <span>UP TO 40%</span>
                  <span>•</span>
                  <span>MARGIN SHARE</span>
                </div>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-2 sm:gap-4">
                <div className="flex min-w-0 items-center gap-3 sm:gap-5">
                  <div className="min-w-0">
                    <p className="text-[6px] font-bold tracking-[0.22em] text-white/40 uppercase sm:text-[7px] sm:tracking-[0.25em]">
                      Card Holder
                    </p>
                    <p className="ff-gold-text-gloss max-w-[120px] truncate text-[10px] font-black tracking-[0.12em] uppercase sm:max-w-[180px] sm:text-xs sm:tracking-[0.16em]">
                      {profile.displayName}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <p className="text-[6px] font-bold tracking-[0.22em] text-white/40 uppercase sm:text-[7px] sm:tracking-[0.25em]">
                      Payout Min
                    </p>
                    <p className="font-mono text-[10px] font-bold tracking-wider whitespace-nowrap text-white/90 sm:text-xs">
                      ₹{minPayoutAmount} / UPI
                    </p>
                  </div>
                </div>

                {/* Real Fashion Friday FF logo in bright champagne gold — Mastercard corner */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp"
                  alt="Fashion Friday"
                  className="mr-1 h-10 w-auto shrink-0 object-contain drop-shadow-[0_1px_8px_rgba(245,214,138,0.4)] sm:mr-2 sm:h-12"
                  style={{
                    filter:
                      'brightness(0) saturate(100%) invert(89%) sepia(28%) saturate(500%) hue-rotate(6deg) brightness(106%) contrast(94%)',
                  }}
                />
              </div>
            </div>

            {/* Affiliate Store Link + Copy right at the top (always visible, mobile-safe truncation) */}
            <div className="flex flex-col items-stretch gap-2.5 pt-1 sm:flex-row sm:gap-3">
              <div className="rounded-border flex min-w-0 flex-1 items-center gap-2 border border-white/15 bg-black/50 px-3.5 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-bold tracking-wide text-white/90">
                  {shareUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="ml-1 flex shrink-0 items-center gap-1 rounded-sm bg-white/10 px-2.5 py-1.5 text-white/85 transition hover:bg-white/20 hover:text-white active:scale-95"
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

              {profile.status === 'APPROVED' && (
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="rounded-border flex h-12 -skew-x-[12deg] items-center justify-center bg-gradient-to-r from-[#c8962e] via-[#f5d68a] to-[#c8962e] px-7 text-[11px] font-black tracking-[0.2em] text-zinc-950 uppercase shadow-lg transition-transform active:scale-95"
                >
                  <span className="flex skew-x-[12deg] items-center gap-2">
                    <ShareIcon size={15} /> Share Store Link
                  </span>
                </button>
              )}
            </div>

            {profile.status !== 'APPROVED' && (
              <div className="rounded-border border border-white/10 bg-black/40 p-4">
                <p className="text-[9px] font-black tracking-[0.22em] text-[#f5d68a] uppercase">
                  {profile.status === 'PENDING'
                    ? 'Pending Approval'
                    : profile.status === 'SUSPENDED'
                      ? 'Account Suspended'
                      : 'Application Declined'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  {profile.status === 'PENDING' &&
                    'Your application is under review by the Fashion Friday team. Your store link above will activate once approved.'}
                  {profile.status === 'SUSPENDED' &&
                    'Your partner account is currently suspended. Please contact support for assistance.'}
                  {profile.status === 'REJECTED' &&
                    'Your partner application was not approved at this time.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Metrics — Clean Monochrome Branded Grid (mobile 2x2 stacked, desktop 4-col) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div className="bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <SparklesIcon size={17} className="text-[#d4a238]" />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Visitors
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic sm:text-xl">
                {(analytics?.totalVisitors ?? 0).toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <WalletIcon size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Available
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic sm:text-xl">
                ₹{profile.availableBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <ShieldCheckIcon size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Pending ({returnWindowDays}d)
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic opacity-80 sm:text-xl">
                ₹{profile.pendingBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <CheckIcon size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Paid Out
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic sm:text-xl">
                ₹{profile.totalPaidOut.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>
        </section>

        {/* Visitors & Orders Trends Graph + Separate Daily Earnings Table */}
        {analytics?.trends && analytics.trends.length > 0 && (
          <PartnerTrendsChart trends={analytics.trends} />
        )}

        {/* Payout Request Card */}
        {profile.status === 'APPROVED' && (
          <section className="bg-background border-border rounded-border border p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="space-y-1">
                <h3 className="text-[9px] font-black tracking-[0.28em] uppercase opacity-60">
                  Request UPI Payout
                </h3>
                <p className="text-xs opacity-60">
                  Minimum ₹{minPayoutAmount} • Zero fee • Manual transfer to your UPI
                </p>
              </div>
              <form
                onSubmit={(e) => void handleRequestPayout(e)}
                className="flex w-full flex-col gap-2.5 sm:flex-row md:w-auto"
              >
                <input
                  type="text"
                  value={upiInput}
                  onChange={(e) => {
                    setUpiInput(e.target.value);
                  }}
                  placeholder="yourname@upi"
                  className="border-border bg-foreground/[0.03] rounded-border h-10 border px-3 text-xs font-medium outline-none sm:w-44"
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
                  className="border-border bg-foreground/[0.03] rounded-border h-10 border px-3 text-xs font-bold outline-none sm:w-28"
                />
                <button
                  type="submit"
                  disabled={requesting || profile.availableBalance < minPayoutAmount}
                  className="bg-foreground text-background rounded-border h-10 -skew-x-[12deg] px-6 text-[10px] font-black tracking-[0.2em] uppercase transition-opacity disabled:opacity-40"
                >
                  <span className="inline-block skew-x-[12deg]">
                    {requesting ? 'Sending...' : 'Withdraw'}
                  </span>
                </button>
              </form>
            </div>
          </section>
        )}

        {/* Orders / Commissions Section */}
        <section className="space-y-3">
          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-[9px] font-black tracking-[0.28em] uppercase opacity-55">
              Partner Orders ({commissions.length})
            </h3>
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

          {filteredCommissions.length === 0 ? (
            <div className="bg-background-muted/20 border-border rounded-border border p-10 text-center">
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase opacity-45">
                No partner orders yet. Share your link to start earning!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredCommissions.map((item) => {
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
                                  : 'bg-[#d4a238]'
                            }`}
                          />
                          {item.status}
                        </span>
                      </div>

                      <div>
                        <h4 className="truncate text-sm font-black tracking-tight uppercase italic">
                          {item.buyerName}
                        </h4>

                        {/* Products bought: thumbnail + name */}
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

        {/* Payout History */}
        {payouts.length > 0 && (
          <section className="space-y-3 pt-2">
            <h3 className="text-[9px] font-black tracking-[0.28em] uppercase opacity-55">
              Payout History
            </h3>
            <div className="bg-background border-border rounded-border divide-border/50 divide-y overflow-hidden border">
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-4">
                  <div>
                    <p className="text-sm font-black italic">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </p>
                    <p className="font-mono text-[10px] opacity-45">
                      {p.upiId} • {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                      {p.utrReference ? ` • UTR: ${p.utrReference}` : ''}
                    </p>
                  </div>
                  <span className="border-border bg-background-muted/40 rounded-border border px-3 py-1 text-[8px] font-black tracking-[0.2em] uppercase">
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
        {/* Store Settings Card (moved cleanly to the bottom) */}
        <section className="bg-background border-border rounded-border border p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="border-border bg-background-muted/40 rounded-border flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden border">
                {profile.logoType === 'IMAGE' && profile.logoImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.logoImageUrl}
                    alt={profile.displayName}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <span className="text-[10px] font-black uppercase">
                    {(profile.logoText || profile.displayName).slice(0, 2)}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-black tracking-[0.24em] uppercase opacity-45">
                  Your Store Settings
                </p>
                <p className="truncate text-sm font-black tracking-tight uppercase italic">
                  {profile.displayName}
                </p>
                <p className="truncate font-mono text-[10px] opacity-50">
                  /a/{profile.slug}
                  {profile.upiId ? ` • ${profile.upiId}` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowEditProfile(true);
              }}
              className="border-border bg-foreground text-background rounded-border h-10 w-full -skew-x-[12deg] border px-6 text-[10px] font-black tracking-[0.2em] uppercase transition-opacity hover:opacity-90 active:scale-95 sm:w-auto"
            >
              <span className="inline-block skew-x-[12deg]">Edit Store</span>
            </button>
          </div>
        </section>
      </main>

      <PartnerEditProfileModal
        open={showEditProfile}
        profile={profile}
        onClose={() => {
          setShowEditProfile(false);
        }}
        onSaved={onRefresh}
      />
    </div>
  );
}
