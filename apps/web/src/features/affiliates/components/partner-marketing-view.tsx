'use client';

import React from 'react';

import {
  ArrowRightIcon,
  CheckCircleIcon,
  HandshakeIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WalletIcon,
} from '@ff/ui';
import { motion } from 'motion/react';

import { PartnerBadgeIcon } from './affiliate-brand-logo';
import { DemoHeaderPreview } from './demo-header-preview';

interface PartnerMarketingViewProps {
  defaultRate: number;
  defaultMaxCommission: number;
  returnWindowDays: number;
  minPayoutAmount: number;
  onJoinClick: () => void;
}

// Dummy showcase data for launch preview (replace with live stats later)
const DUMMY_PARTNERS = [
  { name: 'DRIP HOUSE', tag: 'Streetwear' },
  { name: 'URBAN KERALA', tag: 'Creator' },
  { name: 'KICKS CLUB', tag: 'Sneakers' },
  { name: 'MONO STUDIO', tag: 'Minimal' },
  { name: 'STREET ARCHIVE', tag: 'Fits' },
  { name: 'CALICUT FITS', tag: 'Stylist' },
  { name: 'VELVET EDIT', tag: 'Luxury' },
  { name: 'SUNDAY DROP', tag: 'Drops' },
];

const DUMMY_RECENT_PAYOUTS = [
  { id: '1', name: 'Arjun Menon', initials: 'AM', amount: 2450, date: '2h ago', orders: 26 },
  { id: '2', name: 'Neha Krishnan', initials: 'NK', amount: 1800, date: '5h ago', orders: 19 },
  { id: '3', name: 'Ramees P.', initials: 'RP', amount: 3200, date: 'Yesterday', orders: 34 },
  { id: '4', name: 'Fathima S.', initials: 'FS', amount: 950, date: 'Yesterday', orders: 10 },
  { id: '5', name: 'Vishnu Raj', initials: 'VR', amount: 1450, date: '2 days ago', orders: 15 },
];

export function PartnerMarketingView({
  defaultRate,
  defaultMaxCommission,
  returnWindowDays,
  minPayoutAmount,
  onJoinClick,
}: PartnerMarketingViewProps) {
  const steps = [
    {
      step: '01',
      title: 'Apply & Upload Your Logo',
      subtitle: 'Co-Branded Header Setup',
      desc: 'Pick your partner name, upload your logo with built-in crop, magnetic center snap, and one-tap background removal. Add your UPI ID and submit.',
      badge: 'Takes 2 min',
      icon: <CheckCircleIcon size={20} />,
      accent: 'from-[#d4a238]/20 to-transparent border-[#d4a238]/40',
    },
    {
      step: '02',
      title: 'Share One Partner Link',
      subtitle: 'Full-Website Attribution',
      desc: 'Share your /a/your-name link on Instagram, WhatsApp, or YouTube. Visitors browse the whole store with your logo flipping in the header.',
      badge: 'Whole Cart Earns',
      icon: <ShareIcon size={20} />,
      accent: 'from-blue-500/15 to-transparent border-blue-500/35',
    },
    {
      step: '03',
      title: 'Withdraw Real Cash to UPI',
      subtitle: 'Zero Platform Fees',
      desc: `Every delivered order unlocks automatically after ${returnWindowDays} days. Request payouts directly to your UPI starting from ₹${minPayoutAmount}.`,
      badge: `${defaultRate}% • Max ₹${defaultMaxCommission}`,
      icon: <WalletIcon size={20} />,
      accent: 'from-emerald-500/15 to-transparent border-emerald-500/35',
    },
  ];

  return (
    <div className="bg-background text-foreground min-h-screen px-4 pt-6 pb-48 md:px-8 md:pt-24 lg:pb-32">
      <main className="mx-auto max-w-5xl space-y-10">
        {/* Hero Card — Fashion Friday Branded Sharp Editorial Style */}
        <section className="ff-gold-bg-gloss rounded-border relative border p-6 text-white shadow-2xl md:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#d4a238]/15 blur-3xl" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex -skew-x-[12deg] items-center border border-[#d4a238]/50 bg-[#d4a238]/10 px-3.5 py-1.5">
              <span className="flex skew-x-[12deg] items-center gap-1.5 text-[9px] font-black tracking-[0.25em] uppercase">
                <SparklesIcon size={12} className="text-[#f5d68a]" />
                <span className="ff-gold-text-gloss">FF Partners • Affiliate Program</span>
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="max-w-2xl text-3xl leading-[1.03] font-black tracking-tighter uppercase italic md:text-5xl">
                <span className="ff-gold-text-gloss">Your Logo. Our Store. Real Cash.</span>
              </h1>
              <p className="max-w-xl text-xs leading-relaxed text-white/75 md:text-sm">
                Launch a co-branded Fashion Friday store with your logo flipping right in the
                center of the header. Share one link and earn{' '}
                <span className="font-bold text-[#f5d68a]">{defaultRate}% cash</span> (up to{' '}
                <span className="font-bold text-[#f5d68a]">₹{defaultMaxCommission}</span> per order)
                on the entire cart.
              </p>
            </div>

            <DemoHeaderPreview partnerName="DRIP HOUSE" dark label="How Your Store Looks" />
          </div>
        </section>

        {/* Key Numbers — Branded 3-col Grid */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="bg-background-muted/30 border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background rounded-border flex h-11 w-11 shrink-0 items-center justify-center border text-[#d4a238]">
              <WalletIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Default Commission
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                {defaultRate}% (Max ₹{defaultMaxCommission})
              </h3>
            </div>
          </div>

          <div className="bg-background-muted/30 border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background rounded-border flex h-11 w-11 shrink-0 items-center justify-center border text-emerald-500">
              <ShieldCheckIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Return Protection
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                {returnWindowDays} Days Post-Delivery
              </h3>
            </div>
          </div>

          <div className="bg-background-muted/30 border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <HandshakeIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                UPI Payout Min
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                ₹{minPayoutAmount} • Zero Fee
              </h3>
            </div>
          </div>
        </section>

        {/* Partners Marquee — uses global GPU marquee keyframes with clean edge fades */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-55">
              Featured Partners & Creators
            </p>
            <span className="text-[8px] font-bold tracking-widest uppercase opacity-35">
              Sample Showcase
            </span>
          </div>

          <div className="border-border bg-background-muted/20 rounded-border relative overflow-hidden border py-4">
            {/* Subtle edge fade masks */}
            <div className="from-background pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r to-transparent" />
            <div className="from-background pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l to-transparent" />

            <div
              className="flex w-max items-center will-change-transform"
              style={{ animation: 'marquee 32s linear infinite' }}
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="flex shrink-0 items-center gap-3 pr-3">
                  {DUMMY_PARTNERS.map((brand) => (
                    <div
                      key={`${dup}-${brand.name}`}
                      className="border-border bg-background rounded-border flex h-14 shrink-0 items-center gap-3 border px-4 shadow-xs"
                    >
                      <span className="rounded-border flex h-8 w-8 items-center justify-center border border-[#d4a238]/35 bg-[#d4a238]/10 text-[10px] font-black text-[#d4a238]">
                        {brand.name.slice(0, 2)}
                      </span>
                      <div className="leading-tight">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-black tracking-[0.12em] whitespace-nowrap uppercase italic">
                            {brand.name}
                          </span>
                          <PartnerBadgeIcon className="h-3 w-3 shrink-0 text-[#d4a238]" />
                        </div>
                        <span className="text-[8px] font-bold tracking-[0.2em] uppercase opacity-40">
                          {brand.tag}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works — Modern Sticky Stacking Cards */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-55">
              How It Works
            </p>
            <span className="text-[8px] font-bold tracking-widest uppercase opacity-35">
              3 Simple Steps
            </span>
          </div>

          <div className="relative space-y-5 pb-4">
            {steps.map((item, idx) => (
              <motion.article
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                style={{ top: `calc(5.5rem + ${idx * 18}px)`, zIndex: idx + 1 }}
                className={`bg-background rounded-border sticky overflow-hidden border bg-gradient-to-br p-6 shadow-lg md:p-8 ${item.accent}`}
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="border-border bg-background rounded-border flex h-10 w-10 items-center justify-center border">
                        {item.icon}
                      </span>
                      <span className="font-mono text-xs font-black tracking-[0.22em] opacity-40">
                        STEP {item.step}
                      </span>
                      <span className="border-border bg-background inline-flex -skew-x-[12deg] items-center border px-2.5 py-0.5 text-[8px] font-black tracking-[0.18em] uppercase">
                        <span className="skew-x-[12deg]">{item.badge}</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-black tracking-tight uppercase italic md:text-2xl">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 max-w-2xl text-xs leading-relaxed opacity-70 md:text-sm">
                        {item.desc}
                      </p>
                    </div>
                  </div>

                  <span className="hidden font-mono text-6xl font-black tracking-tighter opacity-[0.06] select-none sm:block">
                    {item.step}
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* Recent Partner Payouts — Modern Clean Payout Ledger */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-55">
              Recent Partner Payouts
            </p>
            <span className="text-[8px] font-bold tracking-widest uppercase opacity-35">
              Sample Preview
            </span>
          </div>

          <div className="border-border bg-background rounded-border divide-border/50 divide-y overflow-hidden border shadow-sm">
            {DUMMY_RECENT_PAYOUTS.map((p) => (
              <div
                key={p.id}
                className="hover:bg-foreground/[0.02] flex items-center justify-between gap-4 px-4 py-3.5 transition-colors sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="rounded-border flex h-10 w-10 shrink-0 items-center justify-center border border-[#d4a238]/35 bg-[#d4a238]/10 text-xs font-black text-[#d4a238]">
                    {p.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="truncate text-sm font-black tracking-tight uppercase italic">
                        {p.name}
                      </h4>
                      <PartnerBadgeIcon className="h-3.5 w-3.5 shrink-0 text-[#d4a238]" />
                    </div>
                    <p className="text-[9px] font-bold tracking-[0.16em] uppercase opacity-40">
                      {p.orders} orders • UPI Transfer • {p.date}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-base font-black tracking-tight italic">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </p>
                  <span className="inline-flex items-center gap-1 text-[8px] font-black tracking-[0.2em] text-emerald-500 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_emerald]" />
                    Paid
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Program Rules */}
        <section className="bg-background-muted/20 border-border rounded-border space-y-2 border p-5">
          <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
            Program Rules
          </p>
          <ul className="space-y-1.5 text-xs opacity-70">
            <li>• Earn on the full order cart (excluding shipping fees).</li>
            <li>• Coupons and promo discounts are disabled on partner orders.</li>
            <li>• Self-orders (matching your account or phone number) are not eligible.</li>
            <li>• High-performing partners can unlock custom higher rates from our team.</li>
          </ul>
        </section>
      </main>

      {/* Bottom Sticky CTA — positioned cleanly ABOVE the mobile bottom nav bar */}
      <div className="border-border bg-background/95 fixed inset-x-0 bottom-[calc(3.25rem+var(--bottom-nav-safe-pb))] z-[90] border-t px-4 py-3 backdrop-blur-xl lg:bottom-0">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
          <div className="hidden sm:block">
            <p className="ff-gold-text-gloss text-[10px] font-black tracking-[0.22em] uppercase">
              Fashion Friday Partners
            </p>
            <p className="text-xs font-bold opacity-80">
              Free to join • Earn {defaultRate}% up to ₹{defaultMaxCommission}/order
            </p>
          </div>
          <button
            type="button"
            onClick={onJoinClick}
            className="ff-gold-bg-gloss rounded-border group flex h-12 w-full -skew-x-[12deg] items-center justify-center border px-8 shadow-xl transition-transform active:scale-[0.98] sm:w-auto"
          >
            <span className="flex skew-x-[12deg] items-center gap-2 text-[11px] font-black tracking-[0.22em] uppercase">
              <SparklesIcon size={14} className="text-[#f5d68a]" />
              <span className="ff-gold-text-gloss">Join FF Partners</span>
              <ArrowRightIcon
                size={14}
                className="text-[#f5d68a] transition-transform group-hover:translate-x-0.5"
              />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
