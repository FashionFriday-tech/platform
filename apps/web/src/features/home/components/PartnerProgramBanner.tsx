'use client';

import Link from 'next/link';

import { ArrowRightIcon, ShieldCheckIcon, SparklesIcon, WalletIcon } from '@ff/ui';

import { PartnerBadgeIcon } from '@/features/affiliates/components/affiliate-brand-logo';

/** Minimal brushed-gold EMV chip SVG */
function CardChipSvg() {
  return (
    <svg viewBox="0 0 46 34" fill="none" className="h-8 w-11 shrink-0 sm:h-9 sm:w-12" aria-hidden="true">
      <defs>
        <linearGradient id="ff-chip-gold" x1="0" y1="0" x2="46" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8e3a8" />
          <stop offset="45%" stopColor="#c9972c" />
          <stop offset="100%" stopColor="#8c6213" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="44.5" height="32.5" rx="6" fill="url(#ff-chip-gold)" stroke="#fff3c9" strokeOpacity="0.45" />
      <path d="M15 1v32M31 1v32M1 12h14M1 22h14M31 12h14M31 22h14M15 17h16" stroke="#3b2805" strokeOpacity="0.55" strokeWidth="1.2" />
    </svg>
  );
}

/** Minimal contactless NFC wave icon */
function ContactlessSvg() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-[#f5d68a]/70" aria-hidden="true">
      <path d="M8.5 15.5a5 5 0 0 1 0-7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M11.8 18a8.5 8.5 0 0 1 0-12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M15.2 20.5a12 12 0 0 1 0-17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export default function PartnerProgramBanner() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <Link
        href="/account/earn"
        className="group grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
      >
        {/* Left: Luxury Matte-Black & Gold Metal Debit Card */}
        <div className="lg:col-span-7">
          <div className="ff-gold-bg-gloss relative mx-auto flex aspect-[1.62/1] w-full max-w-[540px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#d4a238]/55 p-5 text-white shadow-[0_24px_60px_-18px_rgba(0,0,0,0.65),0_0_40px_-12px_rgba(212,162,56,0.35)] transition-transform duration-500 group-hover:-translate-y-1.5 group-hover:scale-[1.01] sm:p-7">
            {/* Subtle radial gold glow + fine guilloche diagonal line texture */}
            <div className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-[#d4a238]/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-[#f5d68a]/10 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(-35deg, #f5d68a 0px, #f5d68a 1px, transparent 1px, transparent 14px)',
              }}
            />

            {/* Top Row: Brand Mark & Verified Partner Seal */}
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
                  Partner
                </span>
              </div>
            </div>

            {/* Middle Row: EMV Gold Chip + Contactless + Embossed Number */}
            <div className="relative z-10 space-y-3 sm:space-y-4">
              <div className="flex items-center gap-3">
                <CardChipSvg />
                <ContactlessSvg />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold tracking-[0.22em] text-[#f7e2a8] uppercase drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] sm:text-sm md:text-base">
                <span>5%</span>
                <span>•</span>
                <span>UPTO ₹100</span>
                <span>•</span>
                <span>PER ORDER</span>
              </div>
            </div>

            {/* Bottom Row: Cardholder / Min Payout / Network Mark */}
            <div className="relative z-10 flex items-end justify-between gap-4">
              <div className="flex items-center gap-6">
                <div>
                  <p className="text-[7px] font-bold tracking-[0.25em] text-white/40 uppercase">
                    Card Holder
                  </p>
                  <p className="ff-gold-text-gloss text-[11px] font-black tracking-[0.16em] uppercase sm:text-xs">
                    Your Brand Name
                  </p>
                </div>
                <div>
                  <p className="text-[7px] font-bold tracking-[0.25em] text-white/40 uppercase">
                    Payout Min
                  </p>
                  <p className="font-mono text-[11px] font-bold tracking-wider text-white/90 sm:text-xs">
                    ₹500 / UPI
                  </p>
                </div>
              </div>

              {/* Dual intersecting circles (classic debit card emblem) */}
              <div className="flex items-center -space-x-2.5 opacity-90" aria-hidden="true">
                <span className="h-6 w-6 rounded-full bg-[#c9972c]/90 sm:h-7 sm:w-7" />
                <span className="h-6 w-6 rounded-full border border-[#f5d68a]/40 bg-[#f5d68a]/75 backdrop-blur-xs sm:h-7 sm:w-7" />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Editorial Copy & Skewed Branded CTA */}
        <div className="space-y-4 lg:col-span-5">
          <div className="inline-flex -skew-x-[12deg] items-center border border-[#d4a238]/45 bg-[#d4a238]/10 px-3 py-1">
            <span className="flex skew-x-[12deg] items-center gap-1.5 text-[9px] font-black tracking-[0.24em] uppercase">
              <SparklesIcon size={11} className="text-[#d4a238]" />
              <span className="text-[#b88928] dark:text-[#f5d68a]">Earn With Fashion Friday</span>
            </span>
          </div>

          <h2 className="text-foreground text-3xl leading-[1.03] font-black tracking-tighter uppercase italic md:text-4xl">
            Get Paid Every Time They Shop.
          </h2>

          <p className="text-foreground/70 text-xs leading-relaxed md:text-sm">
            Launch your co-branded Fashion Friday store with your logo in the header. Share one
            link and earn real cash straight to your UPI — no caps on total monthly payouts.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="border-border bg-background-muted/40 rounded-border inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase">
              <WalletIcon size={12} className="text-[#d4a238]" /> Zero Fees
            </span>
            <span className="border-border bg-background-muted/40 rounded-border inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-bold tracking-wider uppercase">
              <ShieldCheckIcon size={12} className="text-emerald-500" /> 7-Day Verified Hold
            </span>
          </div>

          <div className="pt-2">
            <span className="ff-gold-bg-gloss rounded-border inline-flex h-12 -skew-x-[12deg] items-center border px-8 shadow-xl transition-transform duration-300 group-hover:scale-[1.03]">
              <span className="flex skew-x-[12deg] items-center gap-2 text-[11px] font-black tracking-[0.22em] uppercase">
                <SparklesIcon size={14} className="text-[#f5d68a]" />
                <span className="ff-gold-text-gloss">Join Fashion Friday Partners</span>
                <ArrowRightIcon
                  size={15}
                  className="text-[#f5d68a] transition-transform duration-300 group-hover:translate-x-1"
                />
              </span>
            </span>
          </div>
        </div>
      </Link>
    </section>
  );
}
