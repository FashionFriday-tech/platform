'use client';

import React, { useEffect, useState } from 'react';

import { CheckIcon, CloseIcon } from '@ff/ui';
import { toast } from 'sonner';

import { fetcher } from '@/lib/api-client';

import { type AffiliateLogoType, type AffiliateProfileData } from '../types';
import { getActiveAffiliate, saveActiveAffiliate } from '../utils/affiliate-storage';
import { AffiliateLogoEditor } from './affiliate-logo-editor';

interface SlugCheckResult {
  available: boolean;
  slug: string;
  reason: string | null;
  suggestions: string[];
}

interface PartnerEditProfileModalProps {
  open: boolean;
  profile: AffiliateProfileData;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function PartnerEditProfileModal({
  open,
  profile,
  onClose,
  onSaved,
}: PartnerEditProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [slug, setSlug] = useState(profile.slug);
  const [logoType, setLogoType] = useState<AffiliateLogoType>(profile.logoType);
  const [logoText, setLogoText] = useState(profile.logoText || profile.displayName);
  const [logoImageUrl, setLogoImageUrl] = useState(profile.logoImageUrl || '');
  const [upiId, setUpiId] = useState(profile.upiId || '');
  const [saving, setSaving] = useState(false);
  const [hasPendingLogo, setHasPendingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [slugCheck, setSlugCheck] = useState<SlugCheckResult | null>(null);
  const [checkingSlug, setCheckingSlug] = useState(false);

  useEffect(() => {
    if (open) {
      setDisplayName(profile.displayName);
      setSlug(profile.slug);
      setLogoType(profile.logoType);
      setLogoText(profile.logoText || profile.displayName);
      setLogoImageUrl(profile.logoImageUrl || '');
      setUpiId(profile.upiId || '');
      setHasPendingLogo(false);
      setLogoError(null);
      setSlugCheck(null);
    }
  }, [open, profile]);

  // Debounced live slug availability check (excludes current user's own slug)
  useEffect(() => {
    if (!open) {
      return;
    }
    const clean = slug.trim().toLowerCase();
    if (!clean || clean === profile.slug) {
      setSlugCheck(null);
      setCheckingSlug(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      setCheckingSlug(true);
      try {
        const res = await fetcher<SlugCheckResult>(
          `/affiliates/check-my-slug/${encodeURIComponent(clean)}`,
        );
        setSlugCheck(res);
      } catch {
        setSlugCheck(null);
      } finally {
        setCheckingSlug(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open, profile.slug, slug]);

  if (!open) {
    return null;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !upiId.trim()) {
      toast.error('Partner name and UPI ID are required.');
      return;
    }
    if (slugCheck && !slugCheck.available) {
      toast.error(slugCheck.reason || 'Please pick an available store link.');
      return;
    }
    if (logoType === 'IMAGE' && !logoImageUrl.trim()) {
      const msg = hasPendingLogo
        ? 'Click the green "Optimize & Use This Logo" button above to save your edited logo first.'
        : 'Please upload a logo image first, or switch to "Text Logo".';
      setLogoError(msg);
      toast.error(msg);
      return;
    }
    setLogoError(null);

    setSaving(true);
    try {
      const updated = await fetcher<AffiliateProfileData>('/affiliates/me', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName: displayName.trim(),
          slug: slug.trim() || profile.slug,
          logoType,
          logoText: logoType === 'TEXT' ? (logoText || displayName).trim() : undefined,
          logoImageUrl: logoType === 'IMAGE' ? logoImageUrl.trim() : undefined,
          upiId: upiId.trim(),
        }),
      });

      // Refresh local header flip cache if the user is currently previewing their own store
      const active = getActiveAffiliate();
      if (active && active.id === updated.id) {
        saveActiveAffiliate({
          id: updated.id,
          slug: updated.slug,
          displayName: updated.displayName,
          logoType: updated.logoType,
          logoText: updated.logoText,
          logoImageUrl: updated.logoImageUrl,
        });
      }

      toast.success('Partner profile updated!');
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="bg-background border-border rounded-border flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden border shadow-2xl">
        <div className="border-border flex shrink-0 items-center justify-between border-b px-6 py-4">
          <div>
            <p className="text-[9px] font-black tracking-[0.25em] uppercase opacity-50">
              FF Partners
            </p>
            <h2 className="text-lg font-black tracking-tight uppercase italic">
              Edit Partner Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hover:bg-foreground/10 rounded-border p-2 transition-colors"
            aria-label="Close"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <form id="ff-partner-edit-form" onSubmit={(e) => void handleSave(e)} className="space-y-4">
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
                Store Link Slug
              </label>
              <div className="border-border bg-foreground/[0.03] rounded-border flex items-center border px-4 py-3">
                <span className="font-mono text-xs opacity-40">/a/</span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  }}
                  placeholder={profile.slug}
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
                      <p className="text-[10px] font-bold text-red-500">{slugCheck.reason}</p>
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
                              className="border-border bg-foreground/5 hover:border-emerald-500 rounded-border border px-2 py-0.5 font-mono text-[10px] font-bold"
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
                  Current link: /a/{slug || profile.slug}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
                Header Logo Style
              </label>
              <div className="bg-foreground/5 rounded-border grid grid-cols-2 gap-1 p-1">
                {(['TEXT', 'IMAGE'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setLogoType(type);
                      setLogoError(null);
                    }}
                    className={`rounded-border py-2 text-[10px] font-black tracking-widest uppercase transition-all ${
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
        </div>

        <div className="border-border bg-background shrink-0 border-t px-6 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="submit"
            form="ff-partner-edit-form"
            disabled={saving || Boolean(slugCheck && !slugCheck.available)}
            className="bg-foreground text-background rounded-border h-12 w-full -skew-x-[12deg] text-[11px] font-black tracking-[0.2em] uppercase transition-opacity disabled:opacity-50"
          >
            <span className="inline-block skew-x-[12deg]">
              {saving ? 'Saving Changes...' : 'Save Changes'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
