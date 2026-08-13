'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';

import { savePendingReferralCode } from '@/features/referrals/utils/referral-storage';
import { fetcher } from '@/lib/api-client';

interface ValidateReferralResponse {
  valid: boolean;
  referralCode?: string;
  referrerFirstName?: string;
  rewardAmount: number;
}

export default function InviteLandingPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const [status, setStatus] = useState<'validating' | 'valid' | 'invalid'>('validating');
  const [referrerName, setReferrerName] = useState<string>('a friend');

  useEffect(() => {
    const code = typeof params?.code === 'string' ? params.code : '';
    if (!code) {
      setStatus('invalid');
      return;
    }

    let cancelled = false;
    const validateAndRedirect = async () => {
      try {
        const res = await fetcher<ValidateReferralResponse>(
          `/referrals/validate/${encodeURIComponent(code)}`,
        );
        if (cancelled) {
          return;
        }

        if (res.valid && res.referralCode) {
          savePendingReferralCode(res.referralCode);
          setReferrerName(res.referrerFirstName || 'a friend');
          setStatus('valid');
          setTimeout(() => {
            router.replace('/signup');
          }, 1200);
        } else {
          setStatus('invalid');
          setTimeout(() => {
            router.replace('/');
          }, 1800);
        }
      } catch {
        if (!cancelled) {
          setStatus('invalid');
          setTimeout(() => {
            router.replace('/');
          }, 1800);
        }
      }
    };

    void validateAndRedirect();
    return () => {
      cancelled = true;
    };
  }, [params?.code, router]);

  return (
    <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4">
      <div className="border-border bg-background max-w-md space-y-3 rounded-3xl border p-8 text-center shadow-lg">
        {status === 'validating' && (
          <>
            <p className="text-xs font-black tracking-[0.25em] uppercase opacity-50">
              Fashion Friday Invite
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              Verifying your invite...
            </h1>
          </>
        )}
        {status === 'valid' && (
          <>
            <p className="text-xs font-black tracking-[0.25em] text-emerald-500 uppercase">
              Invite Applied
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              Invited by {referrerName}
            </h1>
            <p className="text-xs opacity-60">Redirecting you to create your account...</p>
          </>
        )}
        {status === 'invalid' && (
          <>
            <p className="text-xs font-black tracking-[0.25em] text-orange-500 uppercase">
              Invalid Invite
            </p>
            <h1 className="text-xl font-black tracking-tight uppercase italic">
              Invite link not found
            </h1>
            <p className="text-xs opacity-60">Redirecting you to the store...</p>
          </>
        )}
      </div>
    </div>
  );
}
