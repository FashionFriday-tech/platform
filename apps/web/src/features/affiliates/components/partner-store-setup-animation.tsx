'use client';

import React, { useEffect, useState } from 'react';

import { CheckIcon, SparklesIcon } from '@ff/ui';
import { motion } from 'motion/react';

import { type AffiliateProfileData } from '../types';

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
  const [flip, setFlip] = useState(true);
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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFlip((f) => !f);
    }, 1900);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return (
    <div className="space-y-6 py-4 text-center">
      <div className="inline-flex items-center gap-2 rounded-full border border-[#d4a238]/40 bg-[#d4a238]/10 px-3 py-1 text-[9px] font-black tracking-[0.22em] uppercase">
        <SparklesIcon size={12} className="text-[#f5d68a]" />
        <span className="ff-gold-text-gloss">
          {done ? 'Partner Store Ready' : 'Setting Up Your Store'}
        </span>
      </div>

      {/* Live Co-Branded Header Animation */}
      <div className="ff-gold-bg-gloss mx-auto flex max-w-sm flex-col items-center gap-3 rounded-2xl border p-6 text-white">
        <div className="inline-flex items-center gap-2">
          <span className="relative inline-grid h-9 items-center overflow-hidden">
            <span
              className="col-start-1 row-start-1 inline-flex items-center transition-all duration-500"
              style={{
                transform: flip ? 'rotateX(0deg)' : 'rotateX(90deg)',
                opacity: flip ? 1 : 0,
              }}
            >
              {profile.logoType === 'IMAGE' && profile.logoImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.logoImageUrl}
                  alt={profile.displayName}
                  className="h-8 max-w-[140px] object-contain"
                />
              ) : (
                <span className="text-lg font-black tracking-tight uppercase italic">
                  {profile.logoText || profile.displayName}
                </span>
              )}
            </span>
            <span
              className="col-start-1 row-start-1 inline-flex items-center text-lg font-black tracking-tight uppercase transition-all duration-500"
              style={{
                transform: flip ? 'rotateX(-90deg)' : 'rotateX(0deg)',
                opacity: flip ? 0 : 1,
              }}
            >
              FASHION FRIDAY
            </span>
          </span>
          <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[8px] font-black tracking-[0.18em] text-emerald-400 uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Affiliate
          </span>
        </div>
        <p className="font-mono text-[11px] text-white/60">/a/{profile.slug}</p>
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
            className="bg-foreground text-background h-12 w-full rounded-2xl text-[11px] font-black tracking-[0.2em] uppercase"
          >
            Open Partner Dashboard
          </button>
        </motion.div>
      )}
    </div>
  );
}
