'use client';

import React, { useEffect, useRef, useState } from 'react';

import { ArrowLeftIcon, CheckIcon, CloseIcon } from '@ff/ui';
import { toast } from 'sonner';

import {
  sendOtpAction,
  signupAction,
  verifyOtpAction,
} from '@/features/auth/services/auth.actions';
import {
  clearPendingReferralCode,
  getPendingReferralCode,
} from '@/features/referrals/utils/referral-storage';
import { fetcher } from '@/lib/api-client';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';
import { useWishlistStore } from '@/store/wishlist-store';

import { type AffiliateLogoType, type AffiliateProfileData } from '../types';
import { AffiliateLogoEditor } from './affiliate-logo-editor';
import { PartnerStoreSetupAnimation } from './partner-store-setup-animation';

interface PartnerApplyModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (profile: AffiliateProfileData) => void;
}

type ModalStep = 'FORM' | 'OTP';

export function PartnerApplyModal({ open, onClose, onSuccess }: PartnerApplyModalProps) {
  const user = useAuthStore((state) => state.user);
  const authLogin = useAuthStore((state) => state.login);

  const [step, setStep] = useState<ModalStep>('FORM');
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoType, setLogoType] = useState<AffiliateLogoType>('TEXT');
  const [logoText, setLogoText] = useState('');
  const [logoImageUrl, setLogoImageUrl] = useState('');
  const [pendingLogoBlob, setPendingLogoBlob] = useState<Blob | null>(null);
  const [upiId, setUpiId] = useState('');

  // Guest WhatsApp OTP state
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);
  const [resendCount, setResendCount] = useState(1);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [createdProfile, setCreatedProfile] = useState<AffiliateProfileData | null>(null);
  const [hasPendingLogo, setHasPendingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [slugCheck, setSlugCheck] = useState<{
    available: boolean;
    slug: string;
    reason: string | null;
    suggestions: string[];
  } | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);

  // OTP countdown timer
  useEffect(() => {
    if (timer <= 0) {
      return;
    }
    const interval = window.setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [timer]);

  // Focus first OTP box when transitioning to OTP step
  useEffect(() => {
    if (step === 'OTP') {
      const t = window.setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
      return () => {
        window.clearTimeout(t);
      };
    }
  }, [step]);

  // Debounced live slug availability check
  useEffect(() => {
    if (!open) {
      return;
    }
    const clean = slug.trim().toLowerCase();
    if (!clean) {
      setSlugCheck(null);
      setCheckingSlug(false);
      return;
    }
    const timerId = window.setTimeout(async () => {
      setCheckingSlug(true);
      try {
        const res = await fetcher<{
          available: boolean;
          slug: string;
          reason: string | null;
          suggestions: string[];
        }>(`/affiliates/check-slug/${encodeURIComponent(clean)}`);
        setSlugCheck(res);
      } catch {
        setSlugCheck(null);
      } finally {
        setCheckingSlug(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timerId);
    };
  }, [open, slug]);

  if (!open) {
    return null;
  }

  const isGuest = !user;

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins < 10 ? `0${mins}` : mins} : ${secs < 10 ? `0${secs}` : secs}`;
  };

  const resetModalState = () => {
    setStep('FORM');
    setOtp(['', '', '', '', '', '']);
    setOtpError(null);
    setStatusMessage(null);
    setLogoError(null);
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const uploadLogoBlob = async (blob: Blob): Promise<string> => {
    const formData = new FormData();
    formData.append('file', blob, `${slug || 'partner'}-logo.png`);
    if (slug) {
      formData.append('slug', slug);
    }
    const data = await fetcher<{ url: string }>('/affiliates/upload-logo', {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(30000),
    });
    return data.url;
  };

  const createPartnerStore = async (resolvedLogoUrl?: string) => {
    setStatusMessage('Creating Partner Store...');
    const profile = await fetcher<AffiliateProfileData>('/affiliates/apply', {
      method: 'POST',
      body: JSON.stringify({
        displayName: displayName.trim(),
        slug: slug.trim() || undefined,
        logoType,
        logoText: logoType === 'TEXT' ? (logoText || displayName).trim() : undefined,
        logoImageUrl: logoType === 'IMAGE' ? resolvedLogoUrl?.trim() : undefined,
        upiId: upiId.trim(),
      }),
    });
    setCreatedProfile(profile);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !upiId.trim()) {
      toast.error('Please enter your partner name and UPI ID.');
      return;
    }
    if (isGuest && !/^[6-9]\d{9}$/.test(phoneNumber)) {
      toast.error('Please enter a valid 10-digit WhatsApp number.');
      return;
    }
    if (slugCheck && !slugCheck.available) {
      toast.error(slugCheck.reason || 'Please pick an available store link.');
      return;
    }
    if (logoType === 'IMAGE') {
      const hasUploaded = Boolean(logoImageUrl.trim());
      const hasDeferred = isGuest && Boolean(pendingLogoBlob);
      if (!hasUploaded && !hasDeferred) {
        const msg = hasPendingLogo
          ? isGuest
            ? 'Click the green "Use This Logo" button above to save your edited logo first.'
            : 'Click the green "Optimize & Use This Logo" button above to save your edited logo first.'
          : 'Please upload a logo image first, or switch to "Text Logo".';
        setLogoError(msg);
        toast.error(msg);
        return;
      }
    }
    setLogoError(null);

    setSubmitting(true);
    try {
      if (isGuest) {
        setStatusMessage('Sending WhatsApp OTP...');
        const result = await sendOtpAction(phoneNumber);
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        setOtp(['', '', '', '', '', '']);
        setOtpError(null);
        setResendCount(1);
        setTimer(result.data.cooldownSeconds || 60);
        setStep('OTP');
        toast.success('Verification code sent to your WhatsApp!');
      } else {
        await createPartnerStore(logoImageUrl);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
      setStatusMessage(null);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleanValue = value.replace(/\D/g, '');
    if (!cleanValue) {
      setOtp((prev) => {
        const nextOtp = [...prev];
        nextOtp[index] = '';
        return nextOtp;
      });
      return;
    }

    if (cleanValue.length > 1) {
      const digits = cleanValue.slice(0, 6).split('');
      setOtp((prev) => {
        const nextOtp = [...prev];
        for (let i = 0; i < 6; i++) {
          nextOtp[i] = i < digits.length ? digits[i] : '';
        }
        return nextOtp;
      });
      setOtpError(null);
      inputRefs.current[Math.min(digits.length, 5)]?.focus();
      return;
    }

    setOtp((prev) => {
      const nextOtp = [...prev];
      nextOtp[index] = cleanValue;
      return nextOtp;
    });
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    setOtpError(null);
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasteData) {
      return;
    }
    const digits = pasteData.split('');
    setOtp((prev) => {
      const nextOtp = [...prev];
      for (let i = 0; i < 6; i++) {
        nextOtp[i] = i < digits.length ? digits[i] : '';
      }
      return nextOtp;
    });
    setOtpError(null);
    inputRefs.current[Math.min(digits.length, 5)]?.focus();
  };

  const handleResendOtp = async () => {
    if (timer > 0 || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      const result = await sendOtpAction(phoneNumber);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setOtp(['', '', '', '', '', '']);
      setOtpError(null);
      const nextCount = resendCount + 1;
      setResendCount(nextCount);
      const cooldown =
        result.data.cooldownSeconds ||
        (nextCount === 1 ? 60 : nextCount === 2 ? 300 : nextCount === 3 ? 600 : 3600);
      setTimer(cooldown);
      toast.success('Verification code resent to your WhatsApp!');
      inputRefs.current[0]?.focus();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to resend OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyAndCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) {
      setOtpError('Please enter the 6-digit code');
      return;
    }

    setOtpError(null);
    setSubmitting(true);
    try {
      setStatusMessage('Verifying OTP...');
      const verifyResult = await verifyOtpAction(phoneNumber, code);
      if (!verifyResult.success) {
        setOtpError(verifyResult.error);
        toast.error(verifyResult.error);
        return;
      }

      const verifyData = verifyResult.data;
      let accessToken = verifyData.accessToken;
      let refreshToken = verifyData.refreshToken;
      let authUser = verifyData.user;

      if (verifyData.isNewUser) {
        setStatusMessage('Setting up your account...');
        const resolvedRefCode = getPendingReferralCode() || undefined;
        const fallbackName = displayName.trim().slice(0, 25);
        const signupResult = await signupAction(
          phoneNumber,
          fallbackName.length >= 2 ? fallbackName : 'FF Partner',
          undefined,
          verifyData.otpToken,
          resolvedRefCode,
        );
        if (!signupResult.success) {
          toast.error(signupResult.error);
          return;
        }
        clearPendingReferralCode();
        accessToken = signupResult.data.accessToken;
        refreshToken = signupResult.data.refreshToken;
        authUser = signupResult.data.user;
      }

      if (!accessToken || !refreshToken || !authUser) {
        toast.error('Could not complete authentication. Please try again.');
        return;
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
      }
      authLogin(authUser);
      void useCartStore.getState().syncWithServer(true);
      void useWishlistStore.getState().syncWithServer(true);

      let finalLogoUrl = logoImageUrl;
      if (logoType === 'IMAGE' && !finalLogoUrl && pendingLogoBlob) {
        setStatusMessage('Uploading your logo...');
        finalLogoUrl = await uploadLogoBlob(pendingLogoBlob);
        setLogoImageUrl(finalLogoUrl);
        setPendingLogoBlob(null);
      }

      await createPartnerStore(finalLogoUrl);
    } catch (err: any) {
      toast.error(err?.message || 'Could not verify code or create store.');
    } finally {
      setSubmitting(false);
      setStatusMessage(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="bg-background border-border rounded-border flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden border shadow-2xl">
        <div className="border-border flex shrink-0 items-center justify-between border-b px-6 py-4">
          <div className="flex items-center gap-2.5">
            {!createdProfile && step === 'OTP' && (
              <button
                type="button"
                onClick={() => {
                  setStep('FORM');
                  setOtpError(null);
                }}
                className="hover:bg-foreground/10 rounded-border p-1.5 transition-colors"
                aria-label="Back to details"
              >
                <ArrowLeftIcon size={16} />
              </button>
            )}
            <div>
              <p className="text-[9px] font-black tracking-[0.25em] uppercase opacity-50">
                FF Partners
              </p>
              <h2 className="text-lg font-black tracking-tight uppercase italic">
                {createdProfile
                  ? 'Store Setup'
                  : step === 'OTP'
                    ? 'Verify WhatsApp'
                    : 'Apply to Join'}
              </h2>
            </div>
          </div>
          {!createdProfile && (
            <button
              type="button"
              onClick={handleClose}
              className="hover:bg-foreground/10 rounded-border p-2 transition-colors"
              aria-label="Close"
            >
              <CloseIcon size={18} />
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {createdProfile ? (
            <PartnerStoreSetupAnimation
              profile={createdProfile}
              onComplete={() => {
                onSuccess(createdProfile);
                setCreatedProfile(null);
                resetModalState();
                onClose();
              }}
            />
          ) : step === 'OTP' ? (
            <form
              id="ff-partner-otp-form"
              onSubmit={(e) => void handleVerifyAndCreate(e)}
              className="space-y-5 py-2"
            >
              <div className="space-y-1 text-center">
                <p className="text-xs opacity-70">
                  Enter the 6-digit code sent to your WhatsApp
                </p>
                <p className="font-mono text-sm font-black tracking-wider">
                  +91 {phoneNumber}
                </p>
              </div>

              <div className="flex items-center justify-center gap-2">
                {otp.map((digit, index) => {
                  const isFilled = Boolean(digit);
                  return (
                    <div
                      key={index}
                      className={`rounded-border relative -skew-x-[10deg] border transition-all duration-200 ${
                        otpError
                          ? 'border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.2)]'
                          : isFilled
                            ? 'border-emerald-500/70 bg-emerald-500/5'
                            : 'border-border bg-foreground/[0.03] focus-within:border-emerald-500'
                      }`}
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete={index === 0 ? 'one-time-code' : 'off'}
                        value={digit}
                        ref={(el) => {
                          inputRefs.current[index] = el;
                        }}
                        onPaste={handleOtpPaste}
                        onChange={(e) => {
                          handleOtpChange(index, e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !otp[index] && index > 0) {
                            inputRefs.current[index - 1]?.focus();
                          }
                        }}
                        className="h-14 w-11 skew-x-[10deg] bg-transparent text-center font-mono text-xl font-black outline-none sm:h-16 sm:w-12 sm:text-2xl"
                      />
                    </div>
                  );
                })}
              </div>

              {otpError && (
                <p className="text-center text-[11px] font-bold text-red-500">{otpError}</p>
              )}

              <div className="flex flex-col items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void handleResendOtp()}
                  disabled={timer > 0 || submitting}
                  className={`font-bold tracking-[0.18em] uppercase transition-all ${
                    timer > 0
                      ? 'cursor-not-allowed font-mono text-xs opacity-50'
                      : 'text-[10px] underline underline-offset-4 opacity-80 hover:opacity-100'
                  }`}
                >
                  {timer > 0 ? `Resend in ${formatTimer(timer)}` : 'Resend Code via WhatsApp'}
                </button>
                <p className="text-center text-[10px] opacity-50">
                  Once verified, your account & partner store{' '}
                  <span className="font-bold">{displayName}</span> will be created instantly.
                </p>
              </div>
            </form>
          ) : (
            <form
              id="ff-partner-apply-form"
              onSubmit={(e) => void handleFormSubmit(e)}
              className="space-y-4"
            >
              {isGuest && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
                    WhatsApp Number *
                  </label>
                  <div className="border-border bg-foreground/[0.03] rounded-border flex items-center border px-4 py-3 focus-within:border-emerald-500">
                    <span className="border-border mr-2.5 border-r pr-2.5 font-mono text-sm font-bold opacity-60">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={phoneNumber}
                      onChange={(e) => {
                        setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10));
                      }}
                      placeholder="10-digit WhatsApp number"
                      className="w-full bg-transparent font-mono text-sm font-bold tracking-wider outline-none"
                    />
                  </div>
                  <p className="px-1 text-[10px] opacity-45">
                    We&apos;ll send a quick OTP to verify and create your store.
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
                  Partner / Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                  }}
                  placeholder="Your Brand Name"
                  className="border-border bg-foreground/[0.03] rounded-border w-full border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
                  Custom Link Slug (optional)
                </label>
                {(() => {
                  const autoSlug = displayName
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/^-+|-+$/g, '')
                    .slice(0, 36);
                  const previewSlug = slug.trim() || autoSlug || 'your-brand';
                  return (
                    <>
                      <div className="border-border bg-foreground/[0.03] rounded-border flex items-center border px-4 py-3">
                        <span className="font-mono text-xs opacity-40">/a/</span>
                        <input
                          type="text"
                          value={slug}
                          onChange={(e) => {
                            setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                          }}
                          placeholder={autoSlug || 'your-brand'}
                          className="w-full bg-transparent pl-1 font-mono text-sm font-bold outline-none"
                        />
                      </div>
                      {checkingSlug ? (
                        <p className="px-1 text-[10px] opacity-50">Checking availability...</p>
                      ) : slugCheck ? (
                        <div className="space-y-1.5 px-1">
                          {slugCheck.available ? (
                            <p className="flex items-center gap-1 text-[10px] font-bold text-emerald-500">
                              <CheckIcon size={12} /> /a/{slugCheck.slug} is available
                            </p>
                          ) : (
                            <>
                              <p className="text-[10px] font-bold text-red-500">
                                {slugCheck.reason}
                              </p>
                              {slugCheck.suggestions.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[9px] uppercase opacity-50">Try:</span>
                                  {slugCheck.suggestions.map((s) => (
                                    <button
                                      key={s}
                                      type="button"
                                      onClick={() => {
                                        setSlug(s);
                                      }}
                                      className="border-border bg-foreground/5 rounded-border border px-2 py-0.5 font-mono text-[10px] font-bold hover:border-emerald-500"
                                    >
                                      /a/{s}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      ) : (
                        <p className="px-1 font-mono text-[10px] opacity-45">
                          Link preview: /a/{previewSlug}
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
                  Header Logo Style
                </label>
                <div className="bg-foreground/5 grid grid-cols-2 gap-1 rounded-2xl p-1">
                  {(['TEXT', 'IMAGE'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setLogoType(type);
                      }}
                      className={`rounded-xl py-2 text-[10px] font-black tracking-widest uppercase transition-all ${
                        logoType === type
                          ? 'bg-background text-foreground shadow-sm'
                          : 'opacity-40 hover:opacity-80'
                      }`}
                    >
                      {type === 'TEXT' ? 'Text Logo' : 'Upload Image'}
                    </button>
                  ))}
                </div>

                {logoType === 'TEXT' ? (
                  <input
                    type="text"
                    value={logoText}
                    onChange={(e) => {
                      setLogoText(e.target.value);
                    }}
                    placeholder={displayName || 'Text shown in header'}
                    className="border-border bg-foreground/[0.03] rounded-border w-full border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
                  />
                ) : (
                  <AffiliateLogoEditor
                    displayName={displayName}
                    slug={slug}
                    uploadedUrl={logoImageUrl}
                    deferUpload={isGuest}
                    hasDeferredBlob={Boolean(pendingLogoBlob)}
                    onPendingBlobChange={(blob) => {
                      setPendingLogoBlob(blob);
                      if (blob) {
                        setLogoError(null);
                      }
                    }}
                    onUploaded={(url) => {
                      setLogoImageUrl(url);
                      setLogoError(null);
                    }}
                    onPendingImageChange={(pending) => {
                      setHasPendingLogo(pending);
                      if (pending) {
                        setLogoError(null);
                      }
                    }}
                  />
                )}
                {logoType === 'IMAGE' && logoError && (
                  <div className="rounded-border border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] font-semibold text-red-500">
                    {logoError}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
                  UPI ID for Payouts *
                </label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                  }}
                  placeholder="name@upi"
                  className="border-border bg-foreground/[0.03] rounded-border w-full border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
                />
              </div>
            </form>
          )}
        </div>

        {!createdProfile && (
          <div className="border-border bg-background shrink-0 border-t px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button
              type="submit"
              form={step === 'OTP' ? 'ff-partner-otp-form' : 'ff-partner-apply-form'}
              disabled={
                submitting ||
                (step === 'FORM' && Boolean(slugCheck && !slugCheck.available)) ||
                (step === 'OTP' && otp.join('').length < 6)
              }
              className="bg-foreground text-background rounded-border h-12 w-full -skew-x-[12deg] text-[11px] font-black tracking-[0.2em] uppercase transition-opacity disabled:opacity-50"
            >
              <span className="inline-block skew-x-[12deg]">
                {submitting
                  ? statusMessage || 'Please wait...'
                  : step === 'OTP'
                    ? 'Verify & Create Partner Store'
                    : isGuest
                      ? 'Send WhatsApp OTP & Create'
                      : 'Create My Partner Store'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
