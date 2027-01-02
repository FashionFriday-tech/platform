'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

import {
  CheckIcon,
  CopyIcon,
  PackageIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WalletIcon,
} from '@ff/ui';
import { toast } from 'sonner';

import { useAuthStore } from '@/store/auth-store';

import {
  type AffiliateAnalyticsSummary,
  type AffiliateCommissionItem,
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

type PartnerTierKey = 'SILVER' | 'GOLD' | 'PLATINUM' | 'ELITE';

interface PartnerTierTheme {
  key: PartnerTierKey;
  label: string;
  cardBg: string;
  borderClass: string;
  shadowClass: string;
  badgeClass: string;
  accentText: string;
  stripeColor: string;
  glowTop: string;
  glowBottom: string;
  glareRgba: string;
  chipStops: [string, string, string];
  logoFilter: string;
  shareBtnClass: string;
  iconColor: string;
  uiAccentText: string;
  uiHoverBorder: string;
  uiActionBorder: string;
}

function getPartnerTier(totalOrders: number): PartnerTierTheme {
  if (totalOrders >= 75) {
    return {
      key: 'ELITE',
      label: 'Elite',
      cardBg: 'linear-gradient(135deg, #09090b 0%, #1c1917 48%, #050507 100%)',
      borderClass: 'border-violet-300/45',
      shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.75),0_0_40px_-14px_rgba(167,139,250,0.35)]',
      badgeClass: 'border-violet-300/40 bg-black/45 text-violet-200',
      accentText: 'text-violet-200',
      stripeColor: '#c4b5fd',
      glowTop: 'bg-violet-400/20',
      glowBottom: 'bg-fuchsia-400/12',
      glareRgba: '196,181,253',
      chipStops: ['#f5f3ff', '#a78bfa', '#5b21b6'],
      logoFilter:
        'brightness(0) saturate(100%) invert(88%) sepia(14%) saturate(900%) hue-rotate(210deg) brightness(105%) contrast(96%)',
      shareBtnClass: 'bg-gradient-to-r from-violet-400 via-violet-200 to-violet-400 text-zinc-950',
      iconColor: 'text-violet-300',
      uiAccentText: 'text-violet-600 dark:text-violet-300',
      uiHoverBorder: 'hover:border-violet-400/60',
      uiActionBorder: 'border-violet-300/60 hover:border-violet-400 dark:border-violet-300/30 dark:hover:border-violet-300/60',
    };
  }
  if (totalOrders >= 30) {
    return {
      key: 'PLATINUM',
      label: 'Platinum',
      cardBg: 'linear-gradient(135deg, #111827 0%, #334155 48%, #0f172a 100%)',
      borderClass: 'border-slate-200/50',
      shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.7),0_0_40px_-14px_rgba(203,213,225,0.3)]',
      badgeClass: 'border-slate-200/45 bg-black/40 text-slate-100',
      accentText: 'text-slate-100',
      stripeColor: '#e2e8f0',
      glowTop: 'bg-sky-200/20',
      glowBottom: 'bg-slate-200/12',
      glareRgba: '226,232,240',
      chipStops: ['#f8fafc', '#94a3b8', '#475569'],
      logoFilter:
        'brightness(0) saturate(100%) invert(94%) sepia(8%) saturate(220%) hue-rotate(180deg) brightness(104%) contrast(96%)',
      shareBtnClass: 'bg-gradient-to-r from-slate-300 via-white to-slate-300 text-zinc-950',
      iconColor: 'text-slate-200',
      uiAccentText: 'text-slate-600 dark:text-slate-200',
      uiHoverBorder: 'hover:border-slate-400/70',
      uiActionBorder: 'border-slate-300/80 hover:border-slate-500 dark:border-slate-200/30 dark:hover:border-slate-200/60',
    };
  }
  if (totalOrders >= 10) {
    return {
      key: 'GOLD',
      label: 'Gold',
      cardBg: 'linear-gradient(135deg, #0b0b0c 0%, #1c1608 48%, #0b0b0c 100%)',
      borderClass: 'border-[#d4a238]/55',
      shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_40px_-12px_rgba(212,162,56,0.35)]',
      badgeClass: 'border-[#d4a238]/40 bg-black/40 text-[#f5d68a]',
      accentText: 'text-[#f5d68a]',
      stripeColor: '#f5d68a',
      glowTop: 'bg-[#d4a238]/20',
      glowBottom: 'bg-[#f5d68a]/10',
      glareRgba: '245,214,138',
      chipStops: ['#f8e3a8', '#c9972c', '#8c6213'],
      logoFilter:
        'brightness(0) saturate(100%) invert(89%) sepia(28%) saturate(500%) hue-rotate(6deg) brightness(106%) contrast(94%)',
      shareBtnClass: 'bg-gradient-to-r from-[#c8962e] via-[#f5d68a] to-[#c8962e] text-zinc-950',
      iconColor: 'text-[#f5d68a]',
      uiAccentText: 'text-[#9a6b10] dark:text-[#f5d68a]',
      uiHoverBorder: 'hover:border-[#d4a238]/60',
      uiActionBorder: 'border-[#d4a238]/50 hover:border-[#b8860b] dark:border-[#d4a238]/35 dark:hover:border-[#f5d68a]/60',
    };
  }
  return {
    key: 'SILVER',
    label: 'Silver',
    cardBg: 'linear-gradient(135deg, #18181b 0%, #3f3f46 50%, #18181b 100%)',
    borderClass: 'border-zinc-300/45',
    shadowClass: 'shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_36px_-14px_rgba(212,212,216,0.28)]',
    badgeClass: 'border-zinc-300/40 bg-black/35 text-zinc-200',
    accentText: 'text-zinc-200',
    stripeColor: '#d4d4d8',
    glowTop: 'bg-zinc-200/18',
    glowBottom: 'bg-zinc-400/10',
    glareRgba: '228,228,231',
    chipStops: ['#fafafa', '#a1a1aa', '#52525b'],
    logoFilter:
      'brightness(0) saturate(100%) invert(90%) sepia(0%) saturate(0%) brightness(102%) contrast(94%)',
    shareBtnClass: 'bg-gradient-to-r from-zinc-300 via-zinc-100 to-zinc-300 text-zinc-950',
    iconColor: 'text-zinc-200',
    uiAccentText: 'text-zinc-600 dark:text-zinc-300',
    uiHoverBorder: 'hover:border-zinc-400/70',
    uiActionBorder: 'border-zinc-300 hover:border-zinc-500 dark:border-zinc-400/30 dark:hover:border-zinc-300/60',
  };
}

/** Minimal brushed-metal EMV chip SVG matching partner tier */
function CardChipSvg({ stops }: { stops: [string, string, string] }) {
  return (
    <svg
      viewBox="0 0 46 34"
      fill="none"
      className="h-8 w-11 shrink-0 sm:h-9 sm:w-12"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="ff-partner-chip-tier"
          x1="0"
          y1="0"
          x2="46"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={stops[0]} />
          <stop offset="45%" stopColor={stops[1]} />
          <stop offset="100%" stopColor={stops[2]} />
        </linearGradient>
      </defs>
      <rect
        x="0.75"
        y="0.75"
        width="44.5"
        height="32.5"
        rx="6"
        fill="url(#ff-partner-chip-tier)"
        stroke="#ffffff"
        strokeOpacity="0.4"
      />
      <path
        d="M15 1v32M31 1v32M1 12h14M1 22h14M31 12h14M31 22h14M15 17h16"
        stroke="#18181b"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
    </svg>
  );
}

/** Minimal contactless NFC wave icon radiating outward (right) like a real debit card */
function ContactlessSvg({ colorClass }: { colorClass: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`h-5 w-5 opacity-80 sm:h-6 sm:w-6 ${colorClass}`}
      aria-hidden="true"
    >
      <path
        d="M8.5 9.2a4.5 4.5 0 0 1 0 5.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12.2 6.8a8.2 8.2 0 0 1 0 10.4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M16 4.4a12 12 0 0 1 0 15.2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PartnerDashboardView({
  profile,
  analytics,
  returnWindowDays,
  onRefresh,
}: PartnerDashboardViewProps) {
  const user = useAuthStore((state) => state.user);
  const [copied, setCopied] = useState(false);
  const [showEditStore, setShowEditStore] = useState(false);

  // Interactive 3D tilt/press state for the metal partner card
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, pressed: false, gx: 50, gy: 50 });

  const updateCardTilt = (clientX: number, clientY: number, el: HTMLDivElement, pressed: boolean) => {
    const rect = el.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const maxAngle = pressed ? 14 : 10;
    // Pressing top tilts top away (negative rx); pressing right tilts right away (positive ry)
    const rx = (py - 0.5) * -2 * maxAngle;
    const ry = (px - 0.5) * 2 * maxAngle;
    setCardTilt({ rx, ry, pressed, gx: px * 100, gy: py * 100 });
  };

  const resetCardTilt = () => {
    setCardTilt({ rx: 0, ry: 0, pressed: false, gx: 50, gy: 50 });
  };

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
    toast.success('Store link copied!');
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile.displayName} × Fashion Friday`,
          text: `Shop my store on Fashion Friday!`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy();
  };

  const statusTone = {
    PENDING: 'border-[#d4a238]/50 bg-[#d4a238]/10 text-[#f5d68a]',
    APPROVED: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400',
    SUSPENDED: 'border-red-500/40 bg-red-500/10 text-red-400',
    REJECTED: 'border-red-500/40 bg-red-500/10 text-red-400',
  }[profile.status];

  const tier = getPartnerTier(profile.totalOrders ?? 0);

  return (
    <div className="bg-background text-foreground min-h-screen overflow-x-clip px-3 pt-4 pb-28 transition-colors duration-500 sm:px-6 md:px-8 md:pt-24 lg:pb-20">
      <main className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
        {/* Hero: Clean Metal Partner Card (no outer gold bg/border) + Share Link + Edit Store / Wallet / Sales row */}
        <section className="text-foreground relative space-y-4 py-2 sm:space-y-5 sm:py-4">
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

            {/* Personalized Tier Metal Partner Card (Interactive 3D Tilt/Press) */}
            <div className="ff-card-tilt-stage py-2 sm:py-3">
              <div
                onPointerMove={(e) => {
                  updateCardTilt(e.clientX, e.clientY, e.currentTarget, e.buttons === 1);
                }}
                onPointerDown={(e) => {
                  updateCardTilt(e.clientX, e.clientY, e.currentTarget, true);
                }}
                onPointerUp={(e) => {
                  if (e.pointerType === 'mouse') {
                    updateCardTilt(e.clientX, e.clientY, e.currentTarget, false);
                  } else {
                    resetCardTilt();
                  }
                }}
                onPointerLeave={resetCardTilt}
                onPointerCancel={resetCardTilt}
                style={{
                  background: tier.cardBg,
                  transform: `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg) scale(${cardTilt.pressed ? 0.985 : 1})`,
                  transition:
                    cardTilt.rx === 0 && cardTilt.ry === 0
                      ? 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)'
                      : cardTilt.pressed
                        ? 'transform 0.08s ease-out'
                        : 'transform 0.14s ease-out',
                }}
                className={`ff-card-tilt relative mx-auto flex aspect-[1.62/1] w-full max-w-[460px] cursor-pointer flex-col justify-between rounded-[18px] border p-4 text-white select-none sm:rounded-[20px] sm:p-6 ${tier.borderClass} ${tier.shadowClass}`}
              >
                {/* Clipped background surface layer + interactive pointer glare */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px] sm:rounded-[20px]">
                  <div
                    className={`pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full blur-3xl ${tier.glowTop}`}
                  />
                  <div
                    className={`pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full blur-3xl ${tier.glowBottom}`}
                  />
                  <div
                    className="pointer-events-none absolute inset-0 opacity-[0.06]"
                    style={{
                      backgroundImage: `repeating-linear-gradient(-35deg, ${tier.stripeColor} 0px, ${tier.stripeColor} 1px, transparent 1px, transparent 14px)`,
                    }}
                  />
                  {/* Subtle metallic specular sheen following hover/press point */}
                  <div
                    className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                    style={{
                      opacity: cardTilt.rx !== 0 || cardTilt.ry !== 0 ? 1 : 0,
                      background: `radial-gradient(circle at ${cardTilt.gx}% ${cardTilt.gy}%, rgba(${tier.glareRgba},0.24) 0%, rgba(${tier.glareRgba},0.06) 28%, transparent 62%)`,
                    }}
                  />
                </div>

                <div
                  className="relative z-10 flex items-start justify-between gap-2"
                  style={{ transform: 'translateZ(28px)' }}
                >
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-black tracking-[0.2em] uppercase italic sm:text-base sm:tracking-[0.22em] ${tier.accentText}`}
                    >
                      Fashion Friday
                    </p>
                    <p className="text-[7px] font-bold tracking-[0.28em] text-white/50 uppercase sm:text-[8px] sm:tracking-[0.32em]">
                      {tier.label} Metal Card
                    </p>
                  </div>
                  <div
                    className={`flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 sm:gap-1.5 sm:px-2.5 sm:py-1 ${tier.badgeClass}`}
                  >
                    <PartnerBadgeIcon className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${tier.iconColor}`} />
                    <span className="text-[7px] font-black tracking-[0.16em] uppercase sm:text-[8px] sm:tracking-[0.2em]">
                      {profile.status === 'APPROVED' ? `${tier.label} Partner` : profile.status}
                    </span>
                  </div>
                </div>

                <div
                  className="relative z-10 space-y-2 sm:space-y-4"
                  style={{ transformStyle: 'preserve-3d' }}
                >
                  <div
                    className="flex items-center gap-2.5 sm:gap-3"
                    style={{ transform: 'translateZ(36px)' }}
                  >
                    <CardChipSvg stops={tier.chipStops} />
                    <ContactlessSvg colorClass={tier.iconColor} />
                  </div>

                  <div
                    className={`flex items-center justify-between gap-1 font-mono text-[10px] font-bold tracking-[0.12em] whitespace-nowrap uppercase drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] sm:text-sm sm:tracking-[0.2em] ${tier.accentText}`}
                    style={{ transform: 'translateZ(48px)' }}
                  >
                    <span>UP TO 40%</span>
                    <span>•</span>
                    <span>MARGIN SHARE</span>
                  </div>
                </div>

                <div
                  className="relative z-10 flex items-end justify-between gap-2 sm:gap-4"
                  style={{ transform: 'translateZ(20px)' }}
                >
                  <div className="flex min-w-0 items-center gap-3 sm:gap-5">
                    <div className="min-w-0">
                      <p className="text-[6px] font-bold tracking-[0.22em] text-white/40 uppercase sm:text-[7px] sm:tracking-[0.25em]">
                        Card Holder
                      </p>
                      <p
                        className={`max-w-[120px] truncate text-[10px] font-black tracking-[0.12em] uppercase sm:max-w-[180px] sm:text-xs sm:tracking-[0.16em] ${tier.accentText}`}
                      >
                        {user?.name || profile.displayName}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <p className="text-[6px] font-bold tracking-[0.22em] text-white/40 uppercase sm:text-[7px] sm:tracking-[0.25em]">
                        Available Balance
                      </p>
                      <p className="font-mono text-[10px] font-bold tracking-wider whitespace-nowrap text-white/90 sm:text-xs">
                        ₹{Number(profile.availableBalance ?? 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  {/* Real Fashion Friday FF logo tinted to match partner tier */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp"
                    alt="Fashion Friday"
                    className="mr-1 h-10 w-auto shrink-0 object-contain drop-shadow-[0_1px_8px_rgba(255,255,255,0.25)] sm:mr-2 sm:h-12"
                    style={{ filter: tier.logoFilter }}
                  />
                </div>
              </div>
            </div>

            {/* Store Link + Copy + Share */}
            <div className="flex flex-col items-stretch gap-2.5 pt-1 sm:flex-row sm:gap-3">
              <div className="rounded-border border-border bg-background/80 flex min-w-0 flex-1 items-center gap-2 border px-3.5 py-2.5 sm:gap-3 sm:px-4 sm:py-3 dark:border-white/15 dark:bg-black/50">
                <span className="text-foreground min-w-0 flex-1 truncate font-mono text-[11px] font-bold tracking-wide dark:text-white/90">
                  {shareUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="bg-foreground/10 text-foreground hover:bg-foreground/15 ml-1 flex shrink-0 items-center gap-1 rounded-sm px-2.5 py-1.5 transition active:scale-95 dark:bg-white/10 dark:text-white/85 dark:hover:bg-white/20 dark:hover:text-white"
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
                  className={`rounded-border flex h-12 -skew-x-[12deg] items-center justify-center px-7 text-[11px] font-black tracking-[0.2em] uppercase shadow-lg transition-transform active:scale-95 ${tier.shareBtnClass}`}
                >
                  <span className="flex skew-x-[12deg] items-center gap-2">
                    <ShareIcon size={15} /> Share Store Link
                  </span>
                </button>
              )}
            </div>

            {/* Single-line Quick Actions right below Share Store Link: Edit Store | Wallet | Sales */}
            <div className="grid grid-cols-3 gap-2 pt-0.5 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowEditStore(true);
                }}
                className={`rounded-border bg-background/80 text-foreground hover:bg-background flex h-11 -skew-x-[12deg] items-center justify-center border px-2 text-[9px] font-black tracking-[0.16em] uppercase transition active:scale-95 sm:text-[10px] dark:bg-white/10 dark:text-white dark:hover:bg-white/20 ${tier.uiActionBorder}`}
              >
                <span className="flex skew-x-[12deg] items-center gap-1.5 whitespace-nowrap">
                  <SparklesIcon size={13} className={tier.uiAccentText} />
                  Edit Store
                </span>
              </button>

              <Link
                href="/account/earn/wallet"
                className={`rounded-border bg-background/80 text-foreground hover:bg-background flex h-11 -skew-x-[12deg] items-center justify-center border px-2 text-[9px] font-black tracking-[0.16em] uppercase transition active:scale-95 sm:text-[10px] dark:bg-white/10 dark:text-white dark:hover:bg-white/20 ${tier.uiActionBorder}`}
              >
                <span className="flex skew-x-[12deg] items-center gap-1.5 whitespace-nowrap">
                  <WalletIcon size={13} className={tier.uiAccentText} />
                  Wallet
                </span>
              </Link>

              <Link
                href="/account/earn/sales"
                className={`rounded-border bg-background/80 text-foreground hover:bg-background flex h-11 -skew-x-[12deg] items-center justify-center border px-2 text-[9px] font-black tracking-[0.16em] uppercase transition active:scale-95 sm:text-[10px] dark:bg-white/10 dark:text-white dark:hover:bg-white/20 ${tier.uiActionBorder}`}
              >
                <span className="flex skew-x-[12deg] items-center gap-1.5 whitespace-nowrap">
                  <PackageIcon size={13} className={tier.uiAccentText} />
                  Sales
                </span>
              </Link>
            </div>

            {profile.status !== 'APPROVED' && (
              <div className="rounded-border border-border bg-background/70 border p-4 dark:border-white/10 dark:bg-black/40">
                <p className={`text-[9px] font-black tracking-[0.22em] uppercase ${tier.uiAccentText}`}>
                  {profile.status === 'PENDING'
                    ? 'Pending Approval'
                    : profile.status === 'SUSPENDED'
                      ? 'Account Suspended'
                      : 'Application Declined'}
                </p>
                <p className="text-foreground/75 mt-1 text-xs leading-relaxed dark:text-white/75">
                  {profile.status === 'PENDING' &&
                    'Your store is under review by the Fashion Friday team. Your store link above will activate once approved.'}
                  {profile.status === 'SUSPENDED' &&
                    'Your partner store is currently suspended. Please contact support for assistance.'}
                  {profile.status === 'REJECTED' &&
                    'Your store application was not approved at this time.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Key Executive Metrics (2x2 mobile, 4-col desktop) */}
        <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div className="bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 sm:flex-row sm:items-center sm:gap-3 sm:p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <SparklesIcon size={17} className={tier.uiAccentText} />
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

          <Link
            href="/account/earn/wallet"
            className={`bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 transition sm:flex-row sm:items-center sm:gap-3 sm:p-5 ${tier.uiHoverBorder}`}
          >
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <WalletIcon size={17} className={tier.uiAccentText} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Available
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic sm:text-xl">
                ₹{profile.availableBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </Link>

          <Link
            href="/account/earn/wallet"
            className={`bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 transition sm:flex-row sm:items-center sm:gap-3 sm:p-5 ${tier.uiHoverBorder}`}
          >
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <ShieldCheckIcon size={17} className={tier.uiAccentText} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Pending ({returnWindowDays}d)
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic opacity-80 sm:text-xl">
                ₹{profile.pendingBalance.toLocaleString('en-IN')}
              </h3>
            </div>
          </Link>

          <Link
            href="/account/earn/sales"
            className={`bg-background border-border rounded-border flex flex-col items-start gap-2.5 border p-3.5 transition sm:flex-row sm:items-center sm:gap-3 sm:p-5 ${tier.uiHoverBorder}`}
          >
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-9 w-9 shrink-0 items-center justify-center border sm:h-10 sm:w-10">
              <CheckIcon size={17} className={tier.uiAccentText} />
            </div>
            <div className="min-w-0">
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-45">
                Paid Out
              </p>
              <h3 className="text-lg font-black tracking-tighter tabular-nums italic sm:text-xl">
                ₹{profile.totalPaidOut.toLocaleString('en-IN')}
              </h3>
            </div>
          </Link>
        </section>

        {/* Visitors & Orders Trends Graph (clean main dashboard overview) */}
        {analytics?.trends && analytics.trends.length > 0 && (
          <PartnerTrendsChart trends={analytics.trends} showEarningsTable={false} />
        )}
      </main>

      <PartnerEditProfileModal
        open={showEditStore}
        profile={profile}
        onClose={() => {
          setShowEditStore(false);
        }}
        onSaved={onRefresh}
      />
    </div>
  );
}
