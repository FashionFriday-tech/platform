import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

import {
  ArrowUpRightIcon,
  GlobeIcon,
  MoveRightIcon,
  ShieldCheckIcon,
  StarIcon,
  ZapIcon,
} from '@ff/ui';

export function AboutPage() {
  return (
    <div className="selection:bg-brand overflow-x-hidden bg-[#0a0a0a] font-sans text-white selection:text-black">
      {/* 1. HERO: THE CINEMATIC STATEMENT */}
      <section className="relative flex min-h-screen w-full items-center justify-center overflow-hidden">
        <div
          className="absolute inset-0 scale-110 bg-cover bg-fixed bg-center bg-no-repeat transition-transform duration-3000 hover:scale-100"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1558769132-cb1aea458c5e?q=80&w=2000&auto=format&fit=crop')`,
            filter: 'brightness(0.3) grayscale(0.5)',
          }}
        />

        {/* Abstract linear Overlay */}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-black/40 to-[#0a0a0a]" />

        <div className="relative z-10 max-w-6xl px-4 text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="bg-brand absolute inline-flex h-full w-full animate-ping rounded-full opacity-75" />
              <span className="bg-brand relative inline-flex h-2 w-2 rounded-full" />
            </span>
            <p className="text-[10px] font-bold tracking-[0.3em] text-white/80 uppercase">
              Reclaiming the Indian Narrative
            </p>
          </div>

          <h1 className="text-7xl leading-[0.85] font-black tracking-tighter text-white uppercase drop-shadow-2xl md:text-[12vw]">
            Style <br />
            <span className="from-brand to-brand-muted bg-linear-to-r via-white bg-clip-text text-transparent">
              Without Borders.
            </span>
          </h1>

          <p className="mx-auto mt-12 max-w-2xl text-lg leading-relaxed font-light text-white/60 md:text-xl">
            Bridging the gap between{' '}
            <span className="font-medium text-white">Global Luxury Aesthetics</span> and{' '}
            <span className="font-medium text-white">India's Ambition.</span>
          </p>
        </div>

        {/* Floating Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 flex -translate-x-1/2 flex-col items-center gap-4 opacity-50">
          <p className="vertical-text text-[10px] tracking-[0.5em] uppercase">Scroll</p>
          <div className="from-brand h-12 w-px bg-linear-to-b to-transparent" />
        </div>
      </section>

      {/* 2. THE CATALYST: STORY & TRUST */}
      <section className="relative overflow-hidden px-6 py-32">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-16 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-7">
            <h2 className="text-5xl font-black tracking-tighter uppercase md:text-7xl">
              The Mission <br />
              <span className="text-brand italic">Behind the Brand.</span>
            </h2>

            <div className="space-y-8 text-xl leading-relaxed font-light text-white/70">
              <p className="border-brand border-l-4 py-2 pl-8">
                "It started with a realization: Why should the youth of India be mocked for their
                fashion sense just because global labels are priced out of reach? High fashion isn't
                a privilege—it's a form of self-expression."
              </p>

              <p>
                <span className="font-bold text-white">Fashion Friday</span> (fashionfriday.in) is
                an Indian online streetwear, sneaker, watch, and lifestyle store built for shoppers
                across India. We curate sneakers, oversized apparel, watches, clogs, and everyday
                accessories with transparent pricing and pan-India delivery.
              </p>

              <p className="text-white">
                Customers can shop directly online with free prepaid shipping via Razorpay (UPI,
                cards, netbanking) or Cash on Delivery (₹200 extra COD shipping fee paid upfront on
                eligible items, with the full product amount payable on delivery), and reach our
                support team anytime on WhatsApp (+91 75589 69093).
              </p>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="group relative aspect-4/5 overflow-hidden rounded-4xl border border-white/10">
              <div className="relative h-full w-full">
                <Image
                  src="/images/model/aj.png"
                  alt="Founder Vision"
                  fill
                  className="scale-125 object-cover grayscale transition-all duration-700"
                  sizes="100vw"
                />
              </div>
              <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />
              <div className="absolute right-8 bottom-8 left-8">
                <p className="text-brand mb-2 text-sm font-black tracking-widest uppercase italic">
                  India • Online Store
                </p>
                <p className="text-lg leading-tight font-medium text-white italic">
                  "Redefining what's possible for the Indian wardrobe."
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. TRUST PILLARS (The "Why Us") */}
      <section className="bg-white px-6 py-24 text-black">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-4">
            <div className="space-y-4">
              <ShieldCheckIcon size={40} className="text-brand-dark" />
              <h4 className="text-xl font-black tracking-tighter uppercase">Quality Checked</h4>
              <p className="text-sm leading-relaxed text-black/60">
                Every sneaker, watch, and garment is inspected for condition and packaging before
                dispatch.
              </p>
            </div>
            <div className="space-y-4">
              <GlobeIcon size={40} className="text-brand-dark" />
              <h4 className="text-xl font-black tracking-tighter uppercase">Curated Drops</h4>
              <p className="text-sm leading-relaxed text-black/60">
                Streetwear silhouettes, sneakers, clogs, and watches curated for Indian style.
              </p>
            </div>
            <div className="space-y-4">
              <StarIcon size={40} className="text-brand-dark" />
              <h4 className="text-xl font-black tracking-tighter uppercase">
                Transparent Policies
              </h4>
              <p className="text-sm leading-relaxed text-black/60">
                Clear prepaid &amp; COD terms, live order tracking, and 7-day support for damaged or
                wrong items.
              </p>
            </div>
            <div className="space-y-4">
              <ZapIcon size={40} className="text-brand-dark" />
              <h4 className="text-xl font-black tracking-tighter uppercase">Pan-India Delivery</h4>
              <p className="text-sm leading-relaxed text-black/60">
                Estimated 2–7 working day delivery after 24–48h dispatch with free shipping on
                prepaid orders.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. THE PHILOSOPHY: FULL-WIDTH IMPACT */}
      <section className="bg-brand group relative overflow-hidden py-40 text-black">
        <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-10 select-none">
          <p className="animate-pulse text-[20vw] leading-none font-black whitespace-nowrap uppercase">
            EVERYDAY FRIDAY
          </p>
        </div>

        <div className="relative z-10 mx-auto max-w-5xl px-6 text-center">
          <h3 className="tracking-[ -0.05em] mb-12 text-5xl leading-[0.9] font-[1000] uppercase md:text-8xl">
            Why wait for <br />
            the weekend?
          </h3>
          <p className="mx-auto max-w-4xl text-xl leading-tight font-medium italic md:text-3xl">
            "We believe that looking like a million bucks shouldn't cost a million bucks. True
            confidence is the only luxury that matters, and we’ve made it accessible to everyone."
          </p>
        </div>
      </section>

      {/* 5. FUTURE ROADMAP: THE CALL TO ACTION */}
      <section className="mx-auto max-w-7xl px-6 py-40">
        <div className="grid grid-cols-1 items-center gap-20 lg:grid-cols-2">
          <div>
            <span className="text-brand text-xs font-black tracking-[0.4em] uppercase">
              The Vision
            </span>
            <h2 className="mt-6 text-6xl leading-[0.85] font-black tracking-tighter uppercase md:text-8xl">
              More than <br /> a Store.
            </h2>
            <p className="mt-10 max-w-md text-lg text-white/50">
              We are evolving into India's premier fashion hub. From curated collections to original
              streetwear designs, we are building the future of Indian Gen-Z culture.
            </p>
          </div>

          <div className="flex flex-col gap-6">
            <Link
              href="/products"
              className="group relative overflow-hidden rounded-2xl bg-white px-12 py-8 text-xl font-black tracking-widest text-black uppercase transition-all hover:pr-16"
            >
              <span className="relative z-10 flex items-center justify-between">
                Explore The Drop{' '}
                <ArrowUpRightIcon className="transition-transform group-hover:rotate-45" />
              </span>
              <div className="bg-brand absolute inset-0 translate-y-full transition-transform duration-500 group-hover:translate-y-0" />
            </Link>

            <Link
              href="/help/contact"
              className="group rounded-2xl border border-white/20 px-12 py-8 text-xl font-black tracking-widest text-white uppercase backdrop-blur-sm transition-all hover:bg-white/10"
            >
              <span className="flex items-center justify-between">
                Contact Support{' '}
                <MoveRightIcon className="transition-transform group-hover:translate-x-2" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER MINI */}
      <footer className="border-t border-white/10 px-6 py-10 pb-20 text-center">
        <p className="text-[10px] tracking-[1em] text-white/30 uppercase">
          Fashion Friday © 2026 / Defined in India
        </p>
      </footer>
    </div>
  );
}
