'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  ChevronRightIcon,
  CloseIcon,
  GiftIcon,
  LoaderIcon,
  MapPinIcon,
  SaveIcon,
  ShieldCheckIcon,
  SparklesIcon,
  UserIcon,
} from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import { Skeleton } from '@/components/ui/skeleton';
import {
  sendEmailOtpAction,
  sendPhoneOtpAction,
  verifyEmailOtpAction,
  verifyPhoneOtpAction,
} from '@/features/auth/services/auth.actions';
import { useAuthStore } from '@/store/auth-store';

import { ModernInput } from './modern-input';
import { ProfileSection } from './profile-section';

export function ProfilePage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [isSaving, setIsSaving] = useState(false);

  const [verifyingField, setVerifyingField] = useState<string | null>(null);
  const [verifiedStatus, setVerifiedStatus] = useState({
    phone: false,
    email: false,
  });

  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpType, setOtpType] = useState<'phone' | 'email' | null>(null);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otpError, setOtpError] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    dob: '',
    anniversary: '',
    gender: 'Male',
    stylePreference: ['Streetwear'],
    loyaltyPoints: 0,
  });

  // Initials generator for profile logo
  const getInitials = (nameString: string) => {
    const parts = nameString.trim().split(/\s+/);
    if (parts.length === 0 || !parts[0]) {
      return '?';
    }
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  // Calculate completion percentage
  const calculateCompletion = () => {
    const fields = [formData.name, formData.phone, formData.email, formData.dob];
    const filled = fields.filter((f) => !!f).length;
    return Math.round((filled / fields.length) * 100);
  };

  const completionPercent = calculateCompletion();

  const initialData = useMemo(() => {
    if (!user) {
      return null;
    }
    return {
      name: user.name || '',
      phone: user.phone || '',
      email: user.email || '',
      dob: '',
      anniversary: '',
      gender: 'Male',
      stylePreference: ['Streetwear'],
      loyaltyPoints: user.loyaltyPoints || 0,
    };
  }, [user]);

  const hasChanges = useMemo(() => {
    if (!initialData) {
      return false;
    }
    return JSON.stringify(formData) !== JSON.stringify(initialData);
  }, [formData, initialData]);

  const handleDiscard = () => {
    if (initialData) {
      setFormData(initialData);
      toast.info('Changes discarded');
    }
  };

  // Effect to sync user data into form
  useEffect(() => {
    if (user) {
      queueMicrotask(() => {
        setFormData({
          name: user.name || '',
          phone: user.phone || '',
          email: user.email || '',
          dob: '',
          anniversary: '',
          gender: 'Male',
          stylePreference: ['Streetwear'],
          loyaltyPoints: user.loyaltyPoints || 0,
        });
        setVerifiedStatus({
          phone: user.isPhoneVerified ?? !!user.phone,
          email: user.isEmailVerified ?? false,
        });
      });
    }
  }, [user]);

  // Alert user before unload if has changes
  useEffect(() => {
    if (!hasChanges) {
      return;
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      return (e.returnValue = 'You have unsaved changes. Are you sure you want to leave?');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasChanges]);

  if (loading && !user) {
    return (
      <div className="bg-background text-foreground min-h-screen pb-10 transition-colors lg:pt-20">
        <main className="mx-auto max-w-6xl px-4 py-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
            {/* LEFT SIDEBAR SKELETON */}
            <aside className="space-y-6 md:col-span-4">
              <div className="border-border/40 bg-background-elevated/40 rounded-border border p-6 text-center shadow-xs">
                <Skeleton className="mx-auto h-24 w-24 rounded-border" />
                <Skeleton className="mx-auto mt-4 h-6 w-32 rounded-border" />
                <Skeleton className="mx-auto mt-2 h-4 w-24 rounded-border" />
                <Skeleton className="mt-6 h-14 w-full rounded-border" />
              </div>
            </aside>
            {/* MAIN FORM SKELETON */}
            <div className="space-y-6 md:col-span-8">
              <div className="border-border/40 bg-background-elevated/40 rounded-border border p-6 shadow-xs">
                <Skeleton className="mb-6 h-6 w-48 rounded-border" />
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full rounded-border" />
                  <Skeleton className="h-12 w-full rounded-border" />
                  <Skeleton className="h-12 w-full rounded-border" />
                  <Skeleton className="h-12 w-full rounded-border" />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    router.push('/login');
    return null;
  }

  const handleVerifyField = async (field: 'phone' | 'email') => {
    setVerifyingField(field);
    try {
      if (field === 'phone') {
        await sendPhoneOtpAction();
        toast.info('OTP securely sent to your WhatsApp number!');
        setOtpType('phone');
        setShowOtpModal(true);
      } else {
        await sendEmailOtpAction();
        toast.info('OTP securely sent to your email address!');
        setOtpType('email');
        setShowOtpModal(true);
      }
    } catch (error: any) {
      console.error(`${field} verification error:`, error);
      toast.error(error.message || `Failed to send ${field} OTP`);
    } finally {
      setVerifyingField(null);
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const pasteData = e.clipboardData.getData('text').trim();
    if (!/^\d+$/.test(pasteData)) {
      return;
    }

    const digits = pasteData.slice(0, 6).split('');
    const newOtp = [...otp];

    for (const [index, char] of digits.entries()) {
      if (index < 6) {
        newOtp[index] = char;
      }
    }

    setOtp(newOtp);
    setOtpError('');

    const nextIndex = digits.length >= 6 ? 5 : digits.length;
    otpInputRefs.current[nextIndex]?.focus();
  };

  const handleOtpChange = (index: number, value: string) => {
    if (isNaN(Number(value))) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
    setOtpError('');
  };

  const submitOtpVerify = async () => {
    const otpString = otp.join('');
    if (otpString.length < 6) {
      setOtpError('Please enter the 6-digit OTP');
      return;
    }

    try {
      setIsVerifyingOtp(true);
      if (otpType === 'phone') {
        await verifyPhoneOtpAction(otpString);
        toast.success('WhatsApp number verified successfully!');
        setVerifiedStatus((p) => ({ ...p, phone: true }));
      } else {
        await verifyEmailOtpAction(otpString);
        toast.success('Email verified successfully!');
        setVerifiedStatus((p) => ({ ...p, email: true }));
      }
      await refreshUser();
      setShowOtpModal(false);
      setOtp(['', '', '', '', '', '']);
      setOtpType(null);
    } catch (error: any) {
      setOtpError(error.message || 'Invalid OTP');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  return (
    <div className="bg-background text-foreground min-h-screen pb-10 transition-colors lg:pt-20">
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* LEFT SIDEBAR */}
          <aside className="space-y-6 md:col-span-4">
            <div className="bg-background-elevated border-border relative overflow-hidden rounded-border border p-6 text-center shadow-sm">
              <div className="from-background-muted absolute top-0 left-0 z-0 h-24 w-full bg-linear-to-b to-transparent" />

              <div className="relative z-10">
                <div className="bg-foreground text-background relative mx-auto flex h-24 w-24 items-center justify-center rounded-border text-3xl font-black uppercase shadow-sm">
                  {getInitials(formData.name)}
                </div>

                <h2 className="mt-4 text-lg font-black tracking-tight uppercase">
                  {formData.name || 'Member'}
                </h2>
                <p className="text-foreground-muted mb-4 font-mono text-xs">
                  {formData.phone || formData.email}
                </p>

                <div className="bg-background-muted border-border rounded-border border p-4 text-left">
                  <div className="mb-2 flex items-end justify-between">
                    <span className="text-[10px] font-black tracking-widest uppercase">
                      Profile Strength
                    </span>
                    <span className="font-mono text-xs font-black">{completionPercent}%</span>
                  </div>
                  <div className="bg-border h-1.5 w-full overflow-hidden rounded-border">
                    <div
                      className="bg-foreground h-1.5 rounded-border transition-all duration-500"
                      style={{ width: `${completionPercent}%` }}
                    />
                  </div>
                </div>

                <Link href="/account/addresses" className="group mt-4 block px-1">
                  <div className="border-border bg-background hover:border-foreground flex -skew-x-[12deg] items-center justify-between rounded-border border p-3 px-4 transition-all">
                    <div className="flex skew-x-[12deg] items-center gap-3">
                      <div className="bg-background-muted group-hover:bg-foreground group-hover:text-background rounded-border border border-transparent p-2.5 transition-colors">
                        <MapPinIcon size={18} />
                      </div>
                      <div className="text-left">
                        <h4 className="text-xs font-black tracking-wider uppercase">
                          My Addresses
                        </h4>
                        <p className="text-foreground-subtle text-[10px]">
                          Manage delivery locations
                        </p>
                      </div>
                    </div>
                    <ChevronRightIcon
                      size={16}
                      className="text-foreground-subtle group-hover:text-foreground skew-x-[12deg]"
                    />
                  </div>
                </Link>
              </div>
            </div>
          </aside>

          {/* RIGHT COLUMN: MAIN FORM & RECENT ACTIVITY */}
          <div className="space-y-6 md:col-span-8">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setIsSaving(true);
                try {
                  await updateProfile(formData);
                  toast.success('Profile updated successfully');
                } catch (error) {
                  console.error('Update error:', error);
                  toast.error('Failed to update profile');
                } finally {
                  setIsSaving(false);
                }
              }}
              className="space-y-6"
            >
              <ProfileSection
                title="Identity Details"
                icon={UserIcon}
                badge={
                  <>
                    <ShieldCheckIcon size={14} /> Secure
                  </>
                }
              >
                <div className="grid grid-cols-1 gap-6">
                  <ModernInput
                    label="Full Name"
                    value={formData.name}
                    onChange={(v) => {
                      setFormData({ ...formData, name: v });
                    }}
                  />
                  <ModernInput
                    label="Phone Number"
                    value={formData.phone}
                    onChange={(v) => {
                      setFormData({ ...formData, phone: v });
                    }}
                    actionLabel="Verify"
                    onAction={async () => {
                      await handleVerifyField('phone');
                    }}
                    isLoading={verifyingField === 'phone'}
                    isVerified={verifiedStatus.phone}
                  />
                  <ModernInput
                    label="Email Address"
                    value={formData.email}
                    onChange={(v) => {
                      setFormData({ ...formData, email: v });
                    }}
                    actionLabel="Verify"
                    onAction={async () => {
                      await handleVerifyField('email');
                    }}
                    isLoading={verifyingField === 'email'}
                    isVerified={verifiedStatus.email}
                  />
                </div>
              </ProfileSection>

              <ProfileSection
                title="Personalize Your Feed"
                icon={SparklesIcon}
                badge="Recommendations"
              >
                <div className="space-y-6">
                  <div>
                    <label className="text-foreground-subtle mb-3 block px-1 text-[10px] font-black tracking-widest uppercase">
                      I shop for
                    </label>
                    <div className="grid grid-cols-3 gap-3 px-1.5">
                      {['Male', 'Female', 'Other'].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => {
                            setFormData({ ...formData, gender: g });
                          }}
                          className={`-skew-x-[12deg] rounded-border border py-3 text-xs font-black tracking-widest uppercase transition-all ${
                            formData.gender === g
                              ? 'bg-foreground text-background border-foreground'
                              : 'bg-background border-border text-foreground-muted hover:border-foreground'
                          }`}
                        >
                          <span className="inline-block skew-x-[12deg]">{g}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-foreground-subtle mb-3 block px-1 text-[10px] font-black tracking-widest uppercase">
                      My Style Vibe
                    </label>
                    <div className="flex flex-wrap gap-2.5 px-1.5">
                      {['Casual', 'Formal', 'Streetwear', 'Minimalist', 'Vintage'].map((style) => {
                        const isSelected = formData.stylePreference.includes(style);
                        return (
                          <button
                            key={style}
                            type="button"
                            onClick={() => {
                              const newStyles = isSelected
                                ? formData.stylePreference.filter((s) => s !== style)
                                : [...formData.stylePreference, style];
                              setFormData({ ...formData, stylePreference: newStyles });
                            }}
                            className={`-skew-x-[12deg] rounded-border border px-5 py-2 text-[11px] font-black tracking-wider uppercase transition-all ${
                              isSelected
                                ? 'bg-foreground text-background border-foreground'
                                : 'text-foreground-muted border-border hover:border-foreground'
                            }`}
                          >
                            <span className="inline-block skew-x-[12deg]">{style}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <ModernInput
                      label="Date of Birth"
                      type="date"
                      value={formData.dob}
                      onChange={(v) => {
                        setFormData({ ...formData, dob: v });
                      }}
                      icon={<GiftIcon size={16} />}
                    />
                    <ModernInput
                      label="Anniversary"
                      type="date"
                      value={formData.anniversary}
                      onChange={(v) => {
                        setFormData({ ...formData, anniversary: v });
                      }}
                    />
                  </div>
                </div>
              </ProfileSection>

              <AnimatePresence>
                {hasChanges && (
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 20, opacity: 0 }}
                    className="sticky bottom-16 z-20 flex w-full items-center justify-center pt-4 md:bottom-4"
                  >
                    <div className="bg-background border-border flex gap-3 rounded-border border p-2 shadow-xl backdrop-blur-xl">
                      <button
                        type="button"
                        onClick={handleDiscard}
                        className="text-foreground border-border hover:border-foreground -skew-x-[12deg] rounded-border border px-6 py-3 text-xs font-black tracking-widest uppercase transition-colors"
                      >
                        <span className="inline-block skew-x-[12deg]">Discard</span>
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="bg-foreground text-background flex -skew-x-[12deg] items-center rounded-border px-8 py-3 text-xs font-black tracking-widest uppercase transition-all hover:opacity-90"
                      >
                        <span className="flex skew-x-[12deg] items-center gap-2">
                          {isSaving ? (
                            <LoaderIcon className="animate-spin" size={16} />
                          ) : (
                            <>
                              <SaveIcon size={16} /> Save All
                            </>
                          )}
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>
        </div>
      </main>

      <AnimatePresence>
        {showOtpModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowOtpModal(false);
              }}
              className="bg-background/80 fixed inset-0 z-[100] backdrop-blur-xl"
            />
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-background border-border fixed bottom-0 left-0 z-[110] w-full max-w-xl rounded-border border-t p-8 shadow-2xl lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:border lg:p-10"
            >
              <div className="mb-8 flex items-start justify-between">
                <div className="bg-foreground/10 text-foreground rounded-border border border-current/20 p-4">
                  <ShieldCheckIcon size={32} />
                </div>
                <button
                  onClick={() => {
                    setShowOtpModal(false);
                  }}
                  className="hover:bg-background-muted border-border rounded-border border p-2 transition-colors"
                >
                  <CloseIcon size={24} />
                </button>
              </div>

              <div className="space-y-6">
                <h3 className="text-3xl font-black tracking-tighter uppercase italic">
                  Verify {otpType === 'phone' ? 'WhatsApp Phone' : 'Email'}
                </h3>
                <p className="text-foreground-subtle text-[10px] leading-loose font-bold tracking-widest uppercase">
                  Please enter the 6-digit verification code sent to your{' '}
                  {otpType === 'phone' ? 'WhatsApp number' : 'email'}.
                </p>

                <div className="flex justify-center gap-2 py-4 sm:gap-3">
                  {otp.map((digit, index) => (
                    <div
                      key={index}
                      className={`-skew-x-[12deg] rounded-border border-2 bg-transparent transition-all ${
                        otpError
                          ? 'border-red-500'
                          : 'border-border focus-within:border-foreground'
                      }`}
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        ref={(el) => {
                          otpInputRefs.current[index] = el;
                        }}
                        onPaste={index === 0 ? handleOtpPaste : undefined}
                        onChange={(e) => {
                          handleOtpChange(index, e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !otp[index] && index > 0) {
                            otpInputRefs.current[index - 1]?.focus();
                          }
                        }}
                        className="text-foreground h-11 w-10 skew-x-[12deg] bg-transparent text-center font-mono text-xl font-black outline-none sm:h-14 sm:w-12 sm:text-2xl"
                      />
                    </div>
                  ))}
                </div>

                <div className="h-4 text-center">
                  {otpError && (
                    <p className="animate-in fade-in text-[10px] font-bold tracking-widest text-red-500 uppercase">
                      {otpError}
                    </p>
                  )}
                </div>

                <div className="space-y-3 px-1.5 pt-4">
                  <button
                    onClick={submitOtpVerify}
                    disabled={isVerifyingOtp}
                    className="bg-foreground text-background w-full -skew-x-[12deg] rounded-border py-4 text-xs font-black tracking-[0.2em] uppercase shadow-xl transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-50"
                  >
                    <span className="inline-block skew-x-[12deg]">
                      {isVerifyingOtp ? 'Verifying...' : 'Confirm OTP'}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
