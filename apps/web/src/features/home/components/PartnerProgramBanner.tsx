'use client';

import Link from 'next/link';

import { ArrowRightIcon, HandshakeIcon, SparklesIcon } from '@ff/ui';

export default function PartnerProgramBanner() {
  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <Link
        href="/account/earn"
        className="ff-gold-bg-gloss group relative block rounded-xl rounded-tr-[3.5rem] rounded-bl-[3.5rem] border p-6 text-white transition-transform duration-500 hover:-translate-y-1 md:p-10"
      >
        <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-[#d4a238]/15 blur-3xl" />

        <div className="relative z-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d4a238]/40 bg-[#d4a238]/10 px-3 py-1 text-[9px] font-black tracking-[0.25em] uppercase">
              <SparklesIcon size={12} className="text-[#f5d68a]" />
              <span className="ff-gold-text-gloss">FF Partners • Affiliate Program</span>
            </div>

            <h2 className="text-2xl leading-[1.08] font-black tracking-tight uppercase italic md:text-4xl">
              <span className="ff-gold-text-gloss">Earn With Fashion Friday</span>
            </h2>

            <p className="max-w-xl text-xs leading-relaxed text-white/70 md:text-sm">
              Launch your co-branded Fashion Friday store with your logo in the header. Share your
              link and earn <span className="font-bold text-[#f5d68a]">5% real cash</span> (up to
              ₹100 per order) straight to your UPI.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden h-12 w-12 items-center justify-center rounded-2xl border border-[#d4a238]/35 bg-[#d4a238]/10 text-[#f5d68a] sm:flex">
              <HandshakeIcon size={22} />
            </div>
            <span className="inline-flex h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#c8962e] via-[#f5d68a] to-[#c8962e] px-6 text-[11px] font-black tracking-[0.2em] text-zinc-950 uppercase shadow-lg transition-transform duration-300 group-hover:scale-[1.03]">
              Join Now
              <ArrowRightIcon
                size={15}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </span>
          </div>
        </div>
      </Link>
    </section>
  );
}
