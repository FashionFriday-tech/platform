'use client';

import Image from 'next/image';
import Link from 'next/link';

import { ArrowRightIcon, ShieldCheckIcon, SparklesIcon, WalletIcon } from '@ff/ui';

const PARTNER_POSTER_URL =
  'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/affiliates/ff-partners-og.jpg';

export default function PartnerProgramBanner() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <Link
        href="/account/earn"
        className="group grid grid-cols-1 items-center gap-8 lg:grid-cols-12"
      >
        {/* Left: FF Partners Poster Banner */}
        <div className="lg:col-span-7">
          <div className="rounded-border border-border/60 relative mx-auto aspect-[1200/630] w-full max-w-[620px] overflow-hidden border bg-black shadow-2xl transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-[1.01]">
            <Image
              src={PARTNER_POSTER_URL}
              alt="Fashion Friday Partners — Your Brand. Our Store."
              fill
              sizes="(max-width: 1024px) 100vw, 620px"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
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

          <h2 className="text-foreground font-goldman text-3xl leading-[1.03] font-bold tracking-tight uppercase italic md:text-4xl">
            Get Paid Every Time They Shop.
          </h2>

          <p className="text-foreground/70 text-xs leading-relaxed md:text-sm">
            Launch your co-branded Fashion Friday store with your logo in the header. Share one
            link and earn <span className="text-foreground font-bold">up to 40% margin share</span>{' '}
            straight to your UPI — no caps on total monthly payouts.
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
              <span className="font-goldman flex skew-x-[12deg] items-center gap-2 text-[11px] font-normal tracking-[0.22em] uppercase">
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
