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
  'DRIP HOUSE',
  'URBAN KERALA',
  'KICKS CLUB',
  'MONO STUDIO',
  'STREET ARCHIVE',
  'CALICUT FITS',
  'VELVET EDIT',
  'SUNDAY DROP',
];

const DUMMY_RECENT_PAYOUTS = [
  { id: '1', name: 'Arjun M.', amount: 2450, date: '2h ago', orders: 26 },
  { id: '2', name: 'Neha K.', amount: 1800, date: '5h ago', orders: 19 },
  { id: '3', name: 'Ramees P.', amount: 3200, date: 'Yesterday', orders: 34 },
  { id: '4', name: 'Fathima S.', amount: 950, date: 'Yesterday', orders: 10 },
  { id: '5', name: 'Vishnu R.', amount: 1450, date: '2 days ago', orders: 15 },
  { id: '6', name: 'Ananya V.', amount: 4100, date: '3 days ago', orders: 43 },
];

export function PartnerMarketingView({
  defaultRate,
  defaultMaxCommission,
  returnWindowDays,
  minPayoutAmount,
  onJoinClick,
}: PartnerMarketingViewProps) {
  return (
    <div className="bg-background text-foreground min-h-screen px-4 pt-6 pb-48 md:px-8 md:pt-24 lg:pb-32">
      <main className="mx-auto max-w-5xl space-y-6">
        {/* Hero Card — Fashion Friday Branded Sharp Editorial Style */}
        <section className="ff-gold-bg-gloss rounded-border relative border p-6 text-white shadow-2xl md:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#d4a238]/15 blur-3xl" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex -skew-x-[12deg] items-center gap-2 border border-[#d4a238]/50 bg-[#d4a238]/10 px-3.5 py-1.5">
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

            {/* Full Realistic Header Demo Preview (with Menu, Search, Wishlist, Cart icons) */}
            <DemoHeaderPreview partnerName="DRIP HOUSE" dark label="How Your Store Looks" />
          </div>
        </section>

        {/* Key Numbers — Branded 3-col Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="bg-background-muted/30 border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background rounded-border flex h-11 w-11 shrink-0 items-center justify-center border text-[#d4a238]">
              <WalletIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Commission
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
                Order Hold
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
        </div>

        {/* Partner Logo Marquee (dummy showcase) */}
        <section className="space-y-2.5 pt-2">
          <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
            Featured Partners & Creators
          </p>
          <div className="border-border bg-background-muted/20 rounded-border overflow-hidden border py-3.5">
            <div className="flex w-max animate-[marquee_24s_linear_infinite] items-center gap-4 px-4">
              {[...DUMMY_PARTNERS, ...DUMMY_PARTNERS].map((brand, idx) => (
                <div
                  key={`${brand}-${idx}`}
                  className="border-border bg-background flex h-10 shrink-0 -skew-x-[12deg] items-center border px-5"
                >
                  <span className="flex skew-x-[12deg] items-center gap-2 text-[11px] font-black tracking-[0.18em] whitespace-nowrap uppercase italic">
                    <HandshakeIcon size={12} className="text-[#d4a238]" />
                    {brand}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-3 pt-2">
          <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
            How It Works
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Apply & Upload Logo',
                desc: 'Set your partner name, crop & remove background from your logo, and add your UPI ID.',
                icon: <CheckCircleIcon size={18} />,
              },
              {
                step: '02',
                title: 'Share One Link',
                desc: 'Post your /a/your-name link on Instagram or WhatsApp. Your logo appears in the header store-wide.',
                icon: <ShareIcon size={18} />,
              },
              {
                step: '03',
                title: 'Withdraw to UPI',
                desc: `Delivered orders unlock after ${returnWindowDays} days. Request payout directly to UPI from ₹${minPayoutAmount}.`,
                icon: <WalletIcon size={18} />,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-background-muted/30 border-border rounded-border space-y-3 border p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="border-border bg-background rounded-border flex h-9 w-9 items-center justify-center border">
                    {item.icon}
                  </span>
                  <span className="font-mono text-xs font-black tracking-widest opacity-25">
                    {item.step}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight uppercase italic">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed opacity-65">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Payouts Showcase (dummy data) */}
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
              Recent Partner Payouts
            </p>
            <span className="text-[8px] font-bold tracking-widest uppercase opacity-30">
              Sample Preview
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {DUMMY_RECENT_PAYOUTS.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bg-background border-border rounded-border flex h-28 flex-col justify-between border p-4 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_emerald]" />
                  <span className="text-[8px] font-black tracking-widest text-emerald-500 uppercase">
                    Paid
                  </span>
                </div>
                <div>
                  <h4 className="truncate text-[11px] font-black tracking-tight uppercase italic">
                    {p.name}
                  </h4>
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[8px] font-bold tracking-widest uppercase opacity-35">
                      {p.orders} orders • {p.date}
                    </span>
                    <span className="text-xs font-black italic">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Terms */}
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

      {/* Bottom Sticky CTA — positioned cleanly ABOVE the mobile bottom nav bar! */}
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
            className="ff-gold-bg-gloss group flex h-12 w-full -skew-x-[12deg] items-center justify-center border px-8 shadow-xl transition-transform active:scale-[0.98] sm:w-auto"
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

      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}
