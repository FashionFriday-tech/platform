'use client';

import React, { useEffect, useState } from 'react';

import { CheckIcon, SparklesIcon } from '@ff/ui';
import { motion } from 'motion/react';

import { type AffiliateProfileData } from '../types';
import { DemoHeaderPreview } from './demo-header-preview';

interface PartnerStoreSetupAnimationProps {
  profile: AffiliateProfileData;
  onComplete: () => void;
}

const STEPS = [
  'Optimizing your partner logo on Cloudflare',
  'Building your co-branded header animation',
  'Creating your personal /a/ store link',
];

export function PartnerStoreSetupAnimation({
  profile,
  onComplete,
}: PartnerStoreSetupAnimationProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const done = stepIndex >= STEPS.length;

  useEffect(() => {
    if (done) {
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((i) => i + 1);
    }, 1050);
    return () => {
      window.clearTimeout(timer);
    };
  }, [done, stepIndex]);

  return (
    <div className="space-y-6 py-4 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-[#d4a238]/40 bg-[#d4a238]/10 px-3 py-1 text-[9px] font-black tracking-[0.22em] uppercase">
        <SparklesIcon size={12} className="text-[#f5d68a]" />
        <span className="ff-gold-text-gloss">
          {done ? 'Partner Store Ready' : 'Setting Up Your Store'}
        </span>
      </div>

      {/* Live Co-Branded Header Animation (with real header icons) */}
      <div className="space-y-2 text-left">
        <DemoHeaderPreview
          partnerName={profile.logoText || profile.displayName}
          logoImageUrl={
            profile.logoType === 'IMAGE' && profile.logoImageUrl ? profile.logoImageUrl : undefined
          }
          dark
        />
        <p className="text-center font-mono text-[11px] opacity-60">/a/{profile.slug}</p>
      </div>

      {/* Progress steps */}
      <div className="mx-auto max-w-xs space-y-2.5 text-left">
        {STEPS.map((label, idx) => {
          const completed = idx < stepIndex;
          const active = idx === stepIndex;
          return (
            <motion.div
              key={label}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.15 }}
              className="flex items-center gap-2.5 text-xs"
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  completed
                    ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                    : active
                      ? 'border-[#d4a238] animate-pulse bg-[#d4a238]/20'
                      : 'border-border opacity-30'
                }`}
              >
                {completed ? <CheckIcon size={11} /> : idx + 1}
              </span>
              <span className={completed ? 'font-bold' : active ? 'opacity-90' : 'opacity-40'}>
                {label}
              </span>
            </motion.div>
          );
        })}
      </div>

      {done && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3 pt-2"
        >
          <p className="text-xs opacity-70">
            Your application is now submitted for quick admin approval.
          </p>
          <button
            type="button"
            onClick={onComplete}
            className="bg-foreground text-background rounded-border h-12 w-full -skew-x-[12deg] text-[11px] font-black tracking-[0.2em] uppercase"
          >
            <span className="inline-block skew-x-[12deg]">Open Partner Dashboard</span>
          </button>
        </motion.div>
      )}
    </div>
  );
}
