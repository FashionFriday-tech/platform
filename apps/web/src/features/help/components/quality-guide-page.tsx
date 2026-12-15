'use client';
import React from 'react';

import { BoxIcon, ShieldCheckIcon, SparklesIcon, TruckIcon } from '@ff/ui';

const CARE_SECTIONS = [
  {
    id: 'footwear',
    title: 'Footwear & Sneakers',
    subtitle: 'Care & Inspection',
    icon: SparklesIcon,
    points: [
      'Checked for clean stitching, sole bonding, and matching pair sizing before dispatch.',
      'Spot-clean uppers with a soft brush and mild soap; avoid machine washing.',
      'Store in a cool, dry place away from direct sunlight to preserve color and shape.',
    ],
  },
  {
    id: 'apparel',
    title: 'Streetwear & Apparel',
    subtitle: 'Fabric & Wash Care',
    icon: BoxIcon,
    points: [
      'Wash inside out in cold water on a gentle cycle to protect prints and embroidery.',
      'Avoid harsh bleach or high-heat tumble drying; air dry in shade.',
      'Check our Size Guide for chest and length measurements before ordering.',
    ],
  },
  {
    id: 'watches',
    title: 'Watches & Accessories',
    subtitle: 'Protective Packaging',
    icon: ShieldCheckIcon,
    points: [
      'Every watch and accessory is packed in cushioned protective boxing for safe transit.',
      'Wipe metal straps and cases with a dry microfiber cloth after wear.',
      'Keep away from strong magnets and harsh perfumes to maintain finish.',
    ],
  },
  {
    id: 'dispatch',
    title: 'Pre-Dispatch Check',
    subtitle: 'Every Order',
    icon: TruckIcon,
    points: [
      'Each order is checked for correct size, colorway, and condition prior to packing.',
      'Record a continuous, uncut 360° unboxing video from the sealed parcel for any transit issue.',
      'Reach our support team on WhatsApp (+91 75589 69093) within 7 days of delivery.',
    ],
  },
];

export function QualityGuidePage() {
  return (
    <div className="bg-background text-foreground selection:bg-brand min-h-screen pb-32 transition-colors duration-500 selection:text-black">
      <header className="mx-auto max-w-6xl px-6 pt-32 pb-16 text-center">
        <div className="border-border bg-background-muted text-foreground-subtle mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[10px] font-black tracking-[0.3em] uppercase">
          Product Care &amp; Inspection
        </div>
        <h1 className="text-5xl leading-[0.9] font-black tracking-tighter uppercase italic md:text-7xl">
          Materials &amp; <span className="text-brand">Care Guide.</span>
        </h1>
        <p className="text-foreground-muted mx-auto mt-6 max-w-xl text-sm leading-relaxed font-medium">
          How we inspect and pack your orders before dispatch, plus simple care tips to keep your
          sneakers, streetwear, and watches looking fresh.
        </p>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-6 md:grid-cols-2">
        {CARE_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.id}
              className="border-border bg-background-muted/30 flex flex-col justify-between rounded-[2.5rem] border p-8 md:p-10"
            >
              <div>
                <div className="mb-6 flex items-center justify-between">
                  <div className="bg-background border-border text-brand rounded-2xl border p-3.5">
                    <Icon size={22} />
                  </div>
                  <span className="text-foreground-subtle text-[10px] font-black tracking-widest uppercase">
                    {section.subtitle}
                  </span>
                </div>
                <h2 className="mb-5 text-2xl font-black tracking-tight uppercase italic">
                  {section.title}
                </h2>
                <ul className="space-y-3">
                  {section.points.map((point) => (
                    <li
                      key={point}
                      className="text-foreground-muted flex items-start gap-2.5 text-xs leading-relaxed font-medium"
                    >
                      <span className="bg-brand mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
