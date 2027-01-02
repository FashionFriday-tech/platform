'use client';

import React from 'react';

import {
  ArrowRightIcon,
  CheckCircleIcon,
  HandshakeIcon,
  PackageIcon,
  ShareIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StoreIcon,
  TruckIcon,
  UsersIcon,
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

// Dummy showcase partners for launch preview (replace with live list later)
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

export function PartnerMarketingView({
  defaultRate: _defaultRate,
  defaultMaxCommission: _defaultMaxCommission,
  returnWindowDays,
  minPayoutAmount,
  onJoinClick,
}: PartnerMarketingViewProps) {
  const steps = [
    {
      step: '01',
      title: 'Apply & Upload Your Logo',
      desc: 'Choose your partner name, upload your logo with built-in crop, center snap, and background removal. Add your UPI ID and submit for approval.',
      badge: 'Takes 2 min',
      icon: <CheckCircleIcon size={18} />,
    },
    {
      step: '02',
      title: 'Share One Partner Link',
      desc: 'Share your /a/your-name link on Instagram, WhatsApp, or YouTube. Visitors browse the whole store with your logo flipping in the header.',
      badge: 'Whole Cart Earns',
      icon: <ShareIcon size={18} />,
    },
    {
      step: '03',
      title: 'Withdraw Cash to UPI',
      desc: `Every delivered order unlocks after ${returnWindowDays} days. Request payouts directly to your UPI starting from ₹${minPayoutAmount} with zero fees.`,
      badge: 'Up to 40% Margin Share',
      icon: <WalletIcon size={18} />,
    },
  ];

  const benefits = [
    {
      title: '₹0 Investment',
      tag: 'Save Lakhs',
      desc: 'Building a custom e-commerce web app normally costs lakhs of rupees. Launch your own co-branded store with us for ₹0.',
      icon: <WalletIcon size={18} />,
    },
    {
      title: 'Zero Running Costs',
      tag: 'No Bills',
      desc: 'No server fees, no database bills, no domain or hosting renewals, and zero maintenance or developer expenses — ever.',
      icon: <ShieldCheckIcon size={18} />,
    },
    {
      title: 'Complete Store Affiliated',
      tag: 'Whole Cart',
      desc: 'Your partner link activates our entire Fashion Friday store under your brand logo — earn on every item in the customer’s cart.',
      icon: <StoreIcon size={18} />,
    },
    {
      title: 'No Product Management',
      tag: 'Auto-Synced',
      desc: 'No need to source stock, shoot photos, upload products, or update prices. Fresh drops and live inventory stay synced automatically.',
      icon: <PackageIcon size={18} />,
    },
    {
      title: 'No Packing or Orders',
      tag: 'We Fulfill',
      desc: 'Zero warehouse, zero boxes, zero couriers. Our team handles quality checks, packing, dispatch, and pan-India tracked delivery.',
      icon: <TruckIcon size={18} />,
    },
    {
      title: 'No Customer Support',
      tag: 'Zero Headache',
      desc: 'We manage every customer query, delivery update, return request, and order issue directly — you just focus on sharing.',
      icon: <UsersIcon size={18} />,
    },
    {
      title: 'Ready Payments & Payouts',
      tag: 'Zero Fees',
      desc: 'Built-in UPI, cards, and COD checkout with live tracking. Request direct bank/UPI payouts with zero platform fees.',
      icon: <ShieldCheckIcon size={18} />,
    },
  ];

  const terms = [
    {
      title: 'Eligibility & Approval',
      body: 'Anyone can apply to join Fashion Friday Partners. All applications are reviewed and approved by the Fashion Friday team before your partner link becomes active.',
    },
    {
      title: 'Commission Structure',
      body: 'Partners earn up to 40% share of product margin on qualifying orders (excluding shipping). Exact payout is calculated automatically by Fashion Friday, and high-performing partners may unlock custom higher tiers.',
    },
    {
      title: 'Whole-Cart Attribution & No Stacking',
      body: 'Orders placed through your active partner link earn on the entire cart. Promo codes and other discounts are disabled on partner orders, and partner commissions take priority over referral rewards.',
    },
    {
      title: 'Hold Period & Cancellations',
      body: `Commissions remain pending for ${returnWindowDays} days after order delivery. Cancelled, undelivered, or refunded orders are not eligible and their pending commission is automatically cancelled.`,
    },
    {
      title: 'Self-Orders & Fair Use',
      body: 'Self-orders matching your account ID or phone number are blocked. Misleading promotions, spam links, or unauthorized brand claims may result in account suspension.',
    },
    {
      title: 'Payouts & UPI Transfers',
      body: `Once your available balance reaches ₹${minPayoutAmount}, you can request a payout to your verified UPI ID. There is no maximum payout cap and zero platform fee. Payouts are processed manually by our team.`,
    },
    {
      title: 'Brand & Logo Usage',
      body: 'You confirm you have permission to use the partner name and logo you upload. Fashion Friday reserves the right to edit, hide, or remove inappropriate branding at any time.',
    },
  ];

  return (
    <div className="bg-background text-foreground min-h-screen px-4 pt-6 pb-48 md:px-8 md:pt-24 lg:pb-32">
      <main className="mx-auto max-w-5xl space-y-10">
        {/* Hero Card — Clean Branded Gold (light: champagne ivory, dark: obsidian) */}
        <section className="ff-gold-bg-gloss rounded-border text-foreground relative border p-6 shadow-xl md:p-10 dark:text-white dark:shadow-2xl">
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#d4a238]/12 blur-3xl" />

          <div className="relative z-10 space-y-6">
            <div className="inline-flex -skew-x-[12deg] items-center border border-[#b8860b]/45 bg-[#d4a238]/10 px-3.5 py-1.5 dark:border-[#d4a238]/45">
              <span className="flex skew-x-[12deg] items-center gap-1.5 text-[9px] font-black tracking-[0.25em] uppercase">
                <SparklesIcon size={12} className="text-[#9c6f12] dark:text-[#f5d68a]" />
                <span className="ff-gold-text-gloss">FF Partners • Affiliate Program</span>
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="max-w-2xl text-3xl leading-[1.03] font-black tracking-tighter uppercase italic md:text-5xl">
                <span className="ff-gold-text-gloss">Your Brand. Our Store. Real Cash.</span>
              </h1>
              <p className="text-zinc-700 max-w-xl text-xs leading-relaxed md:text-sm dark:text-white/75">
                Launch a co-branded Fashion Friday store with your logo flipping in the center of
                the header. Share one link and{' '}
                <span className="font-bold text-[#7a540e] dark:text-[#f5d68a]">
                  make unlimited money without any stress
                </span>{' '}
                — earn{' '}
                <span className="font-bold text-[#7a540e] dark:text-[#f5d68a]">
                  up to 40% margin share
                </span>{' '}
                in real cash on the entire cart.
              </p>
            </div>

            <DemoHeaderPreview partnerName="DRIP HOUSE" dark label="How Your Store Looks" />
          </div>
        </section>

        {/* Key Numbers — Clean Standard Monochrome */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="bg-background border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <WalletIcon size={19} />
            </div>
            <div>
              <p className="text-[8px] font-black tracking-[0.22em] uppercase opacity-45">
                Default Commission
              </p>
              <h3 className="text-lg font-black tracking-tighter italic">
                Up to 40% Margin Share
              </h3>
            </div>
          </div>

          <div className="bg-background border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <ShieldCheckIcon size={19} />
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

          <div className="bg-background border-border rounded-border flex items-center gap-4 border p-5">
            <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-11 w-11 shrink-0 items-center justify-center border">
              <HandshakeIcon size={19} />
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

        {/* Partner Benefits — Zero Cost Full E-Commerce Store */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[9px] font-black tracking-[0.3em] uppercase opacity-55">
                Why Become a Partner
              </p>
              <h2 className="mt-1 text-2xl font-black tracking-tighter uppercase italic md:text-3xl">
                Build a Store Worth Lakhs for{' '}
                <span className="ff-gold-text-gloss">₹0 Cost</span>
              </h2>
            </div>
            <span className="border-border bg-background-muted/30 inline-flex -skew-x-[12deg] items-center rounded-sm border px-2.5 py-1 text-[9px] font-black tracking-[0.2em] uppercase">
              <span className="skew-x-[12deg]">Zero Risk • Zero Investment</span>
            </span>
          </div>

          {/* Comparison Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="border-border bg-background-muted/20 rounded-border border p-5">
              <p className="text-[9px] font-black tracking-[0.22em] uppercase opacity-45">
                Building Your Own E-Commerce App
              </p>
              <p className="text-foreground/60 mt-1 text-2xl font-black tracking-tighter line-through">
                ₹1,50,000 – ₹5,00,000+
              </p>
              <p className="mt-1.5 text-xs opacity-60">
                App development, servers, database, hosting, inventory, product shoots, packing
                staff, courier setup &amp; ongoing maintenance.
              </p>
            </div>

            <div className="ff-gold-bg-gloss rounded-border text-foreground border p-5 dark:text-white">
              <p className="text-[9px] font-black tracking-[0.22em] text-[#7a540e] uppercase dark:text-[#f5d68a]">
                With Fashion Friday Partners
              </p>
              <p className="ff-gold-text-gloss mt-1 text-2xl font-black tracking-tighter">
                ₹0 To Launch
              </p>
              <p className="mt-1.5 text-xs text-zinc-700 dark:text-white/75">
                Complete store ready instantly under your logo — make unlimited money without any
                stress. No products, no packing, no customers to manage.
              </p>
            </div>
          </div>

          {/* Benefits Grid */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map((item) => (
              <div
                key={item.title}
                className="bg-background border-border hover:border-foreground/30 rounded-border flex flex-col gap-3 border p-5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="border-border bg-background-muted/40 text-foreground rounded-border flex h-10 w-10 shrink-0 items-center justify-center border">
                    {item.icon}
                  </div>
                  <span className="border-border bg-background-muted/30 inline-flex -skew-x-[12deg] items-center rounded-sm border px-2 py-0.5 text-[8px] font-black tracking-[0.18em] uppercase opacity-80">
                    <span className="skew-x-[12deg]">{item.tag}</span>
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-black tracking-tight uppercase">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-65">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Partners Marquee — Clean Standard Brand Style */}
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
                      className="border-border bg-background rounded-border flex h-14 shrink-0 items-center gap-3 border px-4"
                    >
                      <span className="border-border bg-background-muted/50 text-foreground rounded-border flex h-8 w-8 items-center justify-center border text-[10px] font-black">
                        {brand.name.slice(0, 2)}
                      </span>
                      <div className="leading-tight">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-black tracking-[0.12em] whitespace-nowrap uppercase italic">
                            {brand.name}
                          </span>
                          <PartnerBadgeIcon className="h-2.5 w-2.5 shrink-0 text-[#d4a238]" />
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

        {/* How It Works — Clean Monochrome Stacking Cards */}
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
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                style={{ top: `calc(5.5rem + ${idx * 16}px)`, zIndex: idx + 1 }}
                className="bg-background border-border rounded-border sticky overflow-hidden border p-6 shadow-md md:p-8"
              >
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="border-border bg-background-muted/40 text-foreground rounded-border flex h-10 w-10 items-center justify-center border">
                        {item.icon}
                      </span>
                      <span className="font-mono text-xs font-black tracking-[0.22em] opacity-40">
                        STEP {item.step}
                      </span>
                      <span className="border-border bg-background-muted/30 inline-flex -skew-x-[12deg] items-center border px-2.5 py-0.5 text-[8px] font-black tracking-[0.18em] uppercase">
                        <span className="skew-x-[12deg]">{item.badge}</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-black tracking-tight uppercase italic md:text-2xl">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 max-w-2xl text-xs leading-relaxed opacity-65 md:text-sm">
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

        {/* Terms & Conditions — Clean Structured Legal Section */}
        <section className="border-border bg-background rounded-border overflow-hidden border">
          <div className="border-border bg-background-muted/20 border-b px-6 py-4">
            <p className="text-[10px] font-black tracking-[0.28em] uppercase">
              Terms & Conditions
            </p>
            <p className="mt-0.5 text-[11px] opacity-55">
              Please review the FF Partners program rules before applying.
            </p>
          </div>

          <div className="divide-border/50 divide-y">
            {terms.map((item, idx) => (
              <div key={item.title} className="grid grid-cols-1 gap-1.5 px-6 py-4 sm:grid-cols-12 sm:gap-4">
                <div className="sm:col-span-4">
                  <p className="text-xs font-black tracking-tight uppercase">
                    <span className="mr-2 font-mono opacity-35">0{idx + 1}</span>
                    {item.title}
                  </p>
                </div>
                <p className="text-xs leading-relaxed opacity-65 sm:col-span-8">{item.body}</p>
              </div>
            ))}
          </div>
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
              Free to join • Earn up to 40% margin share
            </p>
          </div>
          <button
            type="button"
            onClick={onJoinClick}
            className="ff-gold-bg-gloss rounded-border group flex h-12 w-full -skew-x-[12deg] items-center justify-center border px-8 shadow-xl transition-transform active:scale-[0.98] sm:w-auto"
          >
            <span className="flex skew-x-[12deg] items-center gap-2 text-[11px] font-black tracking-[0.22em] uppercase">
              <SparklesIcon size={14} className="text-[#9c6f12] dark:text-[#f5d68a]" />
              <span className="ff-gold-text-gloss">Join Fashion Friday Partners</span>
              <ArrowRightIcon
                size={14}
                className="text-[#9c6f12] transition-transform group-hover:translate-x-0.5 dark:text-[#f5d68a]"
              />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
