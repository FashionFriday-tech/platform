'use client';

import React, { useEffect, useState } from 'react';

import {
  CheckCircleIcon,
  HandshakeIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WalletIcon,
} from '@ff/ui';
import { motion } from 'motion/react';

interface PartnerMarketingViewProps {
  defaultRate: number;
  defaultMaxCommission: number;
  returnWindowDays: number;
  minPayoutAmount: number;
  onJoinClick: () => void;
}

// Dummy showcase data for the initial launch (replace with live stats later)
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
  const [flipPreview, setFlipPreview] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => {
      setFlipPreview((p) => !p);
    }, 2800);
    return () => {
      window.clearInterval(id);
    };
  }, []);

  return (
    <div className="bg-background text-foreground min-h-screen px-4 pt-6 pb-32 md:px-8 md:pt-24">
      <main className="mx-auto max-w-4xl space-y-6">
        {/* Hero Card (matches Referral Hero shape) */}
        <section className="relative overflow-hidden rounded-xl rounded-tr-[4rem] rounded-bl-[4rem] bg-zinc-950 p-6 text-white shadow-2xl md:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[10px] font-black tracking-[0.22em] text-emerald-300 uppercase">
              <SparklesIcon size={12} />
              FF Partners • Earn With Fashion Friday
            </div>

            <div className="space-y-3">
              <h1 className="max-w-2xl text-3xl leading-[1.05] font-black tracking-tight uppercase italic md:text-5xl">
                Turn Your Style Into Real Cash.
              </h1>
              <p className="max-w-xl text-xs leading-relaxed text-white/70 md:text-sm">
                Get your own co-branded Fashion Friday store link with your logo in the header.
                Share it anywhere — earn up to <span className="font-bold text-white">{defaultRate}%</span> cash
                (up to <span className="font-bold text-white">₹{defaultMaxCommission}</span> per order)
                on the entire cart.
              </p>
            </div>

            {/* Live Header Flip Preview */}
            <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-black/50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-[10px] font-black tracking-[0.2em] text-white/50 uppercase">
                Live Header Preview
              </span>
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-4 py-2">
                <span className="relative inline-grid h-6 items-center overflow-hidden">
                  <span
                    className="col-start-1 row-start-1 text-sm font-black tracking-tight uppercase transition-all duration-500"
                    style={{
                      transform: flipPreview ? 'rotateX(0deg)' : 'rotateX(90deg)',
                      opacity: flipPreview ? 1 : 0,
                    }}
                  >
                    YOUR BRAND
                  </span>
                  <span
                    className="col-start-1 row-start-1 text-sm font-black tracking-tight uppercase transition-all duration-500"
                    style={{
                      transform: flipPreview ? 'rotateX(-90deg)' : 'rotateX(0deg)',
                      opacity: flipPreview ? 0 : 1,
                    }}
                  >
                    FASHION FRIDAY
                  </span>
                </span>
                <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[8px] font-black tracking-[0.18em] text-emerald-400 uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Affiliate
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Key Numbers (Referral Metrics style) */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="bg-background border-border flex items-center gap-4 rounded-2xl border p-5 shadow-sm">
            <div className="bg-emerald-500/10 rounded-xl p-2.5 text-emerald-500">
              <WalletIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-40">
                Default Commission
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                {defaultRate}% (Max ₹{defaultMaxCommission})
              </h3>
            </div>
          </div>

          <div className="bg-background border-border flex items-center gap-4 rounded-2xl border p-5 shadow-sm">
            <div className="bg-blue-500/10 rounded-xl p-2.5 text-blue-500">
              <ShieldCheckIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-40">
                Verification Hold
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                {returnWindowDays} Days Post-Delivery
              </h3>
            </div>
          </div>

          <div className="bg-background border-border flex items-center gap-4 rounded-2xl border p-5 shadow-sm">
            <div className="bg-foreground/5 text-foreground rounded-xl p-2.5">
              <HandshakeIcon size={20} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.2em] uppercase opacity-40">
                UPI Payout Min
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                ₹{minPayoutAmount} • Zero Fee
              </h3>
            </div>
          </div>
        </div>

        {/* Partner Logo Marquee (dummy data) */}
        <section className="space-y-2.5 pt-2">
          <p className="px-2 text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
            Featured Partners & Creators
          </p>
          <div className="border-border bg-foreground/[0.02] overflow-hidden rounded-3xl border py-4">
            <div className="flex w-max animate-[marquee_22s_linear_infinite] items-center gap-6 px-4">
              {[...DUMMY_PARTNERS, ...DUMMY_PARTNERS].map((brand, idx) => (
                <div
                  key={`${brand}-${idx}`}
                  className="border-border bg-background flex h-12 shrink-0 items-center gap-2 rounded-2xl border px-5 shadow-sm"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500/80" />
                  <span className="text-xs font-black tracking-[0.18em] whitespace-nowrap uppercase italic">
                    {brand}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-3 pt-2">
          <p className="px-2 text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
            How It Works
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Apply & Brand',
                desc: 'Choose your partner name, upload your logo (or text), and add your UPI ID. Our team approves quickly.',
                icon: <CheckCircleIcon size={18} />,
              },
              {
                step: '02',
                title: 'Share Store Link',
                desc: 'Send your personal link on Instagram, WhatsApp, or YouTube. Visitors see your logo across the whole store.',
                icon: <ShareIcon size={18} />,
              },
              {
                step: '03',
                title: 'Get Paid via UPI',
                desc: `Every delivered order unlocks after ${returnWindowDays} days. Withdraw directly to your UPI from ₹${minPayoutAmount}.`,
                icon: <WalletIcon size={18} />,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-background border-border space-y-3 rounded-3xl border p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="bg-foreground/5 rounded-xl p-2">{item.icon}</span>
                  <span className="text-[10px] font-black tracking-[0.2em] opacity-25">
                    {item.step}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight uppercase italic">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed opacity-60">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Payouts Showcase (dummy data) */}
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between px-2">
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
                className="bg-background border-border flex h-28 flex-col justify-between rounded-3xl border p-5 shadow-sm"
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
                    <span className="text-[8px] font-bold tracking-widest uppercase opacity-30">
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

        {/* Program Terms */}
        <section className="bg-foreground/[0.03] border-border space-y-2 rounded-3xl border p-5">
          <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-50">
            Good to Know
          </p>
          <ul className="space-y-1.5 text-xs opacity-70">
            <li>• Orders placed through your partner link earn on the whole cart (excl. shipping).</li>
            <li>• Other coupons and promo discounts are disabled on partner orders.</li>
            <li>• Self-orders (matching your account or phone number) are not eligible.</li>
            <li>• Top partners can unlock higher custom commission rates from our team.</li>
          </ul>
        </section>
      </main>

      {/* Bottom Sticky CTA */}
      <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-white/10 bg-background/85 px-4 py-3 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <div className="hidden sm:block">
            <p className="text-[10px] font-black tracking-[0.2em] uppercase opacity-50">
              Fashion Friday Partners
            </p>
            <p className="text-xs font-bold">
              Free to join • Earn {defaultRate}% up to ₹{defaultMaxCommission}/order
            </p>
          </div>
          <button
            type="button"
            onClick={onJoinClick}
            className="bg-foreground text-background flex h-12 w-full items-center justify-center gap-2 rounded-2xl px-8 text-[11px] font-black tracking-[0.2em] uppercase shadow-xl transition-transform active:scale-[0.98] sm:w-auto"
          >
            <SparklesIcon size={15} />
            Join FF Partners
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
