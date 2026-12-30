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
import { PartnerBadgeIcon } from './affiliate-brand-logo';
import { DemoHeaderPreview } from './demo-header-preview';
import { PartnerEditProfileModal } from './partner-edit-profile-modal';

interface PartnerDashboardViewProps {
  profile: AffiliateProfileData;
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
    <div className="bg-background text-foreground min-h-screen px-4 pt-6 pb-28 transition-colors duration-500 md:px-8 md:pt-24 lg:pb-20">
      <main className="mx-auto max-w-5xl space-y-6">
        {/* Hero Card — Latest Luxury Black + Brushed Gold Editorial Style */}
        <section className="ff-gold-bg-gloss rounded-border relative space-y-6 border p-6 text-white shadow-2xl md:p-8">
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#d4a238]/12 blur-3xl" />

          <div className="relative z-10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex -skew-x-[12deg] items-center border border-[#d4a238]/45 bg-[#d4a238]/10 px-3 py-1">
                <span className="flex skew-x-[12deg] items-center gap-1.5 text-[9px] font-black tracking-[0.24em] uppercase">
                  <SparklesIcon size={11} className="text-[#f5d68a]" />
                  <span className="ff-gold-text-gloss">FF Partners</span>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditProfile(true);
                  }}
                  className="rounded-border inline-flex -skew-x-[12deg] items-center border border-white/20 bg-white/10 px-3 py-1 text-[9px] font-black tracking-[0.2em] text-white uppercase transition hover:bg-white/20"
                >
                  <span className="skew-x-[12deg]">Edit Profile</span>
                </button>
                <span
                  className={`inline-flex -skew-x-[12deg] items-center border px-3 py-1 text-[9px] font-black tracking-[0.22em] uppercase ${statusTone}`}
                >
                  <span className="skew-x-[12deg]">{profile.status}</span>
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tighter uppercase italic md:text-3xl">
                  <span className="ff-gold-text-gloss">{profile.displayName}</span>
                </h1>
                {profile.status === 'APPROVED' && (
                  <PartnerBadgeIcon className="h-3.5 w-3.5 text-[#f5d68a]" />
                )}
              </div>
              <p className="text-xs leading-relaxed text-white/65 md:text-sm">
                {profile.commissionRate}% commission (max ₹{profile.maxCommissionPerOrder}/order) •{' '}
                {returnWindowDays}-day delivery hold • UPI payout min ₹{minPayoutAmount}
              </p>
            </div>

            {/* Live Header Preview */}
            <DemoHeaderPreview
              partnerName={profile.logoText || profile.displayName}
              logoImageUrl={
                profile.logoType === 'IMAGE' && profile.logoImageUrl
                  ? profile.logoImageUrl
                  : undefined
              }
              dark
              label="Your Store Header"
            />

            {/* Personalized Luxury Matte-Black & Gold Metal Partner Card */}
            <div className="ff-gold-bg-gloss relative mx-auto flex aspect-[1.62/1] w-full max-w-[460px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#d4a238]/55 p-5 text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_40px_-12px_rgba(212,162,56,0.35)] sm:p-6">
              <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#d4a238]/20 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-[#f5d68a]/10 blur-3xl" />
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.06]"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(-35deg, #f5d68a 0px, #f5d68a 1px, transparent 1px, transparent 14px)',
                }}
              />

              <div className="relative z-10 flex items-start justify-between">
                <div>
                  <p className="ff-gold-text-gloss text-sm font-black tracking-[0.22em] uppercase italic sm:text-base">
                    Fashion Friday
                  </p>
                  <p className="text-[8px] font-bold tracking-[0.32em] text-white/50 uppercase">
                    Partners Metal Card
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-full border border-[#d4a238]/40 bg-black/40 px-2.5 py-1">
                  <PartnerBadgeIcon className="h-3.5 w-3.5 text-[#f5d68a]" />
                  <span className="text-[8px] font-black tracking-[0.2em] text-[#f5d68a] uppercase">
                    {profile.status}
                  </span>
                </div>
              </div>

              <div className="relative z-10 space-y-3 sm:space-y-4">
                <div className="flex items-center gap-3">
                  <CardChipSvg />
                  <ContactlessSvg />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold tracking-[0.2em] text-[#f7e2a8] uppercase drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] sm:text-sm">
                  <span>{profile.commissionRate}%</span>
                  <span>•</span>
                  <span>UPTO ₹{profile.maxCommissionPerOrder}</span>
                  <span>•</span>
                  <span>PER ORDER</span>
                </div>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-4">
                <div className="flex items-center gap-5">
                  <div>
                    <p className="text-[7px] font-bold tracking-[0.25em] text-white/40 uppercase">
                      Card Holder
                    </p>
                    <p className="ff-gold-text-gloss max-w-[180px] truncate text-[11px] font-black tracking-[0.16em] uppercase sm:text-xs">
                      {profile.displayName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[7px] font-bold tracking-[0.25em] text-white/40 uppercase">
                      Payout Min
                    </p>
                    <p className="font-mono text-[11px] font-bold tracking-wider text-white/90 sm:text-xs">
                      ₹{minPayoutAmount} / UPI
                    </p>
                  </div>
                </div>

                <div className="flex items-center -space-x-2.5 opacity-90" aria-hidden="true">
                  <span className="h-6 w-6 rounded-full bg-[#c9972c]/90 sm:h-7 sm:w-7" />
                  <span className="h-6 w-6 rounded-full border border-[#f5d68a]/40 bg-[#f5d68a]/75 backdrop-blur-xs sm:h-7 sm:w-7" />
                </div>
              </div>
            </div>

            {/* Affiliate Store Link + Copy right at the top (always visible) */}
            <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row">
              <div className="rounded-border flex flex-1 items-center gap-3 border border-white/15 bg-black/50 px-4 py-3">
                <span className="truncate font-mono text-[11px] font-bold tracking-wide text-white/90">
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

        {/* Metrics — Clean Monochrome Branded Grid */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="bg-background border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <WalletIcon size={19} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Available to Withdraw
              </p>
              <h3 className="text-xl font-black tracking-tighter italic">
                ₹{profile.availableBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <ShieldCheckIcon size={19} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Pending ({returnWindowDays}d Hold)
              </p>
              <h3 className="text-xl font-black tracking-tighter italic opacity-80">
                ₹{profile.pendingBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>

          <div className="bg-background border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <CheckIcon size={19} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Total Paid Out
              </p>
              <h3 className="text-xl font-black tracking-tighter italic">
                ₹{profile.totalPaidOut.toLocaleString('en-IN')}
              </h3>
            </div>
          </div>
        </section>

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
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <h3 className="text-[9px] font-black tracking-[0.28em] uppercase opacity-55">
              Partner Orders ({commissions.length})
            </h3>
            <div className="bg-background-muted/40 border-border rounded-border flex items-center gap-1 border p-1">
              {(['ALL', 'PENDING', 'RELEASED', 'CANCELLED'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setFilter(s);
                  }}
                  className={`rounded-border px-3 py-1.5 text-[8px] font-black tracking-widest uppercase transition-all ${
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
                        <div className="mt-2 flex items-end justify-between border-t border-dashed border-current/10 pt-2">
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
