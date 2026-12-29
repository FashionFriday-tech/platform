import React, { useEffect, useState } from 'react';

import { getActiveAffiliateSlug } from '@/features/affiliates/utils/affiliate-storage';

import { VerifiedUserIcon } from '@ff/ui';

interface ProfileSetupStepProps {
  profile: { name: string; email: string };
  setProfile: (p: { name: string; email: string }) => void;
  referralCode: string;
  setReferralCode: (code: string) => void;
  hasPendingReferral: boolean;
  errors: Record<string, string>;
  clearError: (key: string) => void;
  phoneNumber: string;
}

export function ProfileSetupStep({
  profile,
  setProfile,
  referralCode,
  setReferralCode,
  hasPendingReferral,
  errors,
  clearError,
  phoneNumber,
}: ProfileSetupStepProps) {
  const [showReferralInput, setShowReferralInput] = useState(hasPendingReferral);
  const [hasActiveAffiliate, setHasActiveAffiliate] = useState(false);

  useEffect(() => {
    setHasActiveAffiliate(Boolean(getActiveAffiliateSlug()));
  }, []);
  const hasNameError = Boolean(errors.name);
  const hasEmailError = Boolean(errors.email);

  return (
    <div className="space-y-2.5">
      {/* Full Name Crossed Box Input */}
      <div>
        <div
          className={`group relative -skew-x-[12deg] rounded-md border bg-black transition-all duration-200 sm:-skew-x-[14deg] sm:rounded-lg ${
            hasNameError
              ? 'animate-shake border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
              : 'border-zinc-800 focus-within:border-zinc-400 focus-within:ring-1 focus-within:ring-zinc-500 hover:border-zinc-700'
          }`}
        >
          <input
            type="text"
            placeholder="FULL NAME"
            value={profile.name}
            onChange={(e) => {
              setProfile({ ...profile, name: e.target.value });
              clearError('name');
            }}
            className="w-full skew-x-[12deg] bg-transparent px-4 py-2.5 font-mono text-xs font-bold tracking-widest text-white placeholder-zinc-500 transition-all outline-none sm:skew-x-[14deg] sm:px-5 sm:py-3 sm:text-sm"
          />
        </div>
        {hasNameError && (
          <div className="mt-1 px-2">
            <p className="animate-in fade-in flex items-center gap-1.5 text-[9px] font-black tracking-widest text-red-500 uppercase">
              <span>[!]</span>
              <span>{errors.name}</span>
            </p>
          </div>
        )}
      </div>

      {/* Email Address Crossed Box Input */}
      <div>
        <div
          className={`group relative -skew-x-[12deg] rounded-md border bg-black transition-all duration-200 sm:-skew-x-[14deg] sm:rounded-lg ${
            hasEmailError
              ? 'animate-shake border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
              : 'border-zinc-800 focus-within:border-zinc-400 focus-within:ring-1 focus-within:ring-zinc-500 hover:border-zinc-700'
          }`}
        >
          <input
            type="email"
            placeholder="EMAIL ADDRESS"
            value={profile.email}
            onChange={(e) => {
              setProfile({ ...profile, email: e.target.value });
              clearError('email');
            }}
            className="w-full skew-x-[12deg] bg-transparent px-4 py-2.5 font-mono text-xs font-bold tracking-widest text-white placeholder-zinc-500 transition-all outline-none sm:skew-x-[14deg] sm:px-5 sm:py-3 sm:text-sm"
          />
        </div>
        {hasEmailError && (
          <div className="mt-1 px-2">
            <p className="animate-in fade-in flex items-center gap-1.5 text-[9px] font-black tracking-widest text-red-500 uppercase">
              <span>[!]</span>
              <span>{errors.email}</span>
            </p>
          </div>
        )}
      </div>

      {/* Verified Phone Indicator */}
      <div className="flex items-center justify-between px-1 text-[9px] font-black tracking-widest text-zinc-500 uppercase sm:text-[10px]">
        <span>WHATSAPP: +91 {phoneNumber}</span>
        <span className="flex items-center gap-1 text-emerald-400">
          <VerifiedUserIcon className="text-xs" /> VERIFIED
        </span>
      </div>

      {/* Collapsible Referral Code Field (hidden when shopping via an affiliate link) */}
      {!hasActiveAffiliate && (
      <div className="pt-0.5">
        {!showReferralInput ? (
          <div className="px-1">
            <button
              type="button"
              onClick={() => {
                setShowReferralInput(true);
              }}
              className="text-[10px] font-bold tracking-widest text-zinc-400 underline underline-offset-4 transition-colors hover:text-white uppercase"
            >
              Have a referral code?
            </button>
          </div>
        ) : (
          <div className="animate-in fade-in space-y-1.5 duration-200">
            <div className="group relative -skew-x-[12deg] rounded-md border border-zinc-800 bg-black transition-all duration-200 focus-within:border-zinc-400 focus-within:ring-1 focus-within:ring-zinc-500 hover:border-zinc-700 sm:-skew-x-[14deg] sm:rounded-lg">
              <input
                type="text"
                placeholder="REFERRAL CODE (OPTIONAL)"
                value={referralCode}
                onChange={(e) => {
                  setReferralCode(e.target.value.toUpperCase());
                }}
                autoFocus={!hasPendingReferral}
                className="w-full skew-x-[12deg] bg-transparent px-4 py-2.5 font-mono text-xs font-bold tracking-widest text-white uppercase placeholder-zinc-500 transition-all outline-none sm:skew-x-[14deg] sm:px-5 sm:py-3 sm:text-sm"
              />
            </div>
            <div className="flex items-center justify-between px-1 text-[9px] font-bold tracking-widest uppercase">
              <span className={hasPendingReferral ? 'text-emerald-400' : 'text-zinc-500'}>
                {hasPendingReferral ? 'Invite link applied' : 'Optional bonus code'}
              </span>
              {!hasPendingReferral && (
                <button
                  type="button"
                  onClick={() => {
                    setShowReferralInput(false);
                    setReferralCode('');
                  }}
                  className="text-zinc-500 transition-colors hover:text-white"
                >
                  Hide
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
}
