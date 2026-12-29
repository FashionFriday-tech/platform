'use client';

import React, { useState } from 'react';

import { CloseIcon } from '@ff/ui';
import { toast } from 'sonner';

import { fetcher } from '@/lib/api-client';

import { type AffiliateLogoType, type AffiliateProfileData } from '../types';

interface PartnerApplyModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (profile: AffiliateProfileData) => void;
}

export function PartnerApplyModal({ open, onClose, onSuccess }: PartnerApplyModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoType, setLogoType] = useState<AffiliateLogoType>('TEXT');
  const [logoText, setLogoText] = useState('');
  const [logoImageUrl, setLogoImageUrl] = useState('');
  const [upiId, setUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !upiId.trim()) {
      toast.error('Please enter your partner name and UPI ID.');
      return;
    }
    if (logoType === 'IMAGE' && !logoImageUrl.trim()) {
      toast.error('Please provide a logo image URL or switch to Text logo.');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await fetcher<AffiliateProfileData>('/affiliates/apply', {
        method: 'POST',
        body: JSON.stringify({
          displayName: displayName.trim(),
          slug: slug.trim() || undefined,
          logoType,
          logoText: logoType === 'TEXT' ? (logoText || displayName).trim() : undefined,
          logoImageUrl: logoType === 'IMAGE' ? logoImageUrl.trim() : undefined,
          upiId: upiId.trim(),
        }),
      });
      toast.success('Application submitted! Waiting for admin approval.');
      onSuccess(profile);
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Could not submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="bg-background border-border w-full max-w-md space-y-5 rounded-t-3xl border p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[9px] font-black tracking-[0.25em] uppercase opacity-50">
              FF Partners
            </p>
            <h2 className="text-lg font-black tracking-tight uppercase italic">
              Apply to Join
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hover:bg-foreground/10 rounded-xl p-2 transition-colors"
            aria-label="Close"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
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
              placeholder="e.g. Drip House"
              className="border-border bg-foreground/[0.03] w-full rounded-2xl border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-black tracking-widest uppercase opacity-60">
              Custom Link Slug (optional)
            </label>
            <div className="border-border bg-foreground/[0.03] flex items-center rounded-2xl border px-4 py-3">
              <span className="text-xs font-mono opacity-40">/a/</span>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                }}
                placeholder="drip-house"
                className="w-full bg-transparent pl-1 text-sm font-mono font-bold outline-none"
              />
            </div>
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
                  {type === 'TEXT' ? 'Text Logo' : 'Image URL'}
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
                className="border-border bg-foreground/[0.03] w-full rounded-2xl border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
              />
            ) : (
              <input
                type="url"
                value={logoImageUrl}
                onChange={(e) => {
                  setLogoImageUrl(e.target.value);
                }}
                placeholder="https://.../your-logo.png"
                className="border-border bg-foreground/[0.03] w-full rounded-2xl border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
              />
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
              className="border-border bg-foreground/[0.03] w-full rounded-2xl border px-4 py-3 text-sm font-medium outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="bg-foreground text-background h-12 w-full rounded-2xl text-[11px] font-black tracking-[0.2em] uppercase transition-opacity disabled:opacity-50"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      </div>
    </div>
  );
}
