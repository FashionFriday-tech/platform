'use client';

import React, { useEffect, useState } from 'react';

import { AnimatePresence, motion } from 'motion/react';

import { type PromoCodeItem, type PromoDiscountType } from '../types';

interface PromoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialData?: PromoCodeItem | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002';

export function PromoModal({ isOpen, onClose, onSaved, initialData }: PromoModalProps) {
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<PromoDiscountType>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [usageLimit, setUsageLimit] = useState('');
  const [allowMultiplePerUser, setAllowMultiplePerUser] = useState(false);
  const [maxPerUser, setMaxPerUser] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setError(null);
    if (initialData) {
      setCode(initialData.code);
      setDescription(initialData.description || '');
      setDiscountType(initialData.discountType);
      setDiscountValue(String(initialData.discountValue));
      setMinOrderAmount(String(initialData.minOrderAmount || 0));
      setMaxDiscount(initialData.maxDiscount ? String(initialData.maxDiscount) : '');
      setUsageLimit(initialData.usageLimit ? String(initialData.usageLimit) : '');
      setAllowMultiplePerUser(Boolean(initialData.allowMultiplePerUser));
      setMaxPerUser(initialData.maxPerUser ? String(initialData.maxPerUser) : '');
      setStartsAt(initialData.startsAt ? initialData.startsAt.slice(0, 16) : '');
      setExpiresAt(initialData.expiresAt ? initialData.expiresAt.slice(0, 16) : '');
      setIsActive(initialData.isActive);
    } else {
      setCode('');
      setDescription('');
      setDiscountType('PERCENTAGE');
      setDiscountValue('');
      setMinOrderAmount('0');
      setMaxDiscount('');
      setUsageLimit('');
      setAllowMultiplePerUser(false);
      setMaxPerUser('');
      setStartsAt('');
      setExpiresAt('');
      setIsActive(true);
    }
  }, [initialData, isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedValue = Number(discountValue);
    if (!initialData && code.trim().length < 3) {
      setError('Promo code must be at least 3 characters.');
      return;
    }
    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      setError('Enter a valid discount value greater than 0.');
      return;
    }
    if (discountType === 'PERCENTAGE' && parsedValue > 100) {
      setError('Percentage discount cannot exceed 100%.');
      return;
    }
    if (startsAt && expiresAt && new Date(expiresAt) <= new Date(startsAt)) {
      setError('End date must be after start date.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        ...(initialData ? {} : { code: code.trim().toUpperCase().replace(/\s+/g, '') }),
        description: description.trim() || null,
        discountType,
        discountValue: parsedValue,
        minOrderAmount: Number(minOrderAmount) || 0,
        maxDiscount:
          discountType === 'PERCENTAGE' && maxDiscount ? Number(maxDiscount) : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        allowMultiplePerUser,
        maxPerUser: allowMultiplePerUser && maxPerUser ? Number(maxPerUser) : null,
        startsAt: startsAt ? new Date(startsAt).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isActive,
      };

      const res = await fetch(
        initialData ? `${API_URL}/admin/promos/${initialData.id}` : `${API_URL}/admin/promos`,
        {
          method: initialData ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message || 'Failed to save promo code');
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save promo code');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/40 backdrop-blur-sm dark:bg-black/60"
        />
        <motion.form
          onSubmit={(e) => {
            void handleSubmit(e);
          }}
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-2xl sm:rounded-3xl dark:border-white/5 dark:bg-[#111]"
        >
          <div className="flex shrink-0 items-center justify-between border-b border-black/5 p-5 dark:border-white/5">
            <h2 className="text-lg font-bold text-black dark:text-white">
              {initialData ? `Edit Promo: ${initialData.code}` : 'Create Promo Code'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 text-black/40 hover:bg-black/5 hover:text-black dark:text-white/40 dark:hover:bg-white/5 dark:hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                Promo Code
              </label>
              <input
                type="text"
                value={code}
                disabled={Boolean(initialData)}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase().replace(/\s+/g, ''));
                }}
                placeholder="e.g. WELCOME10"
                className="w-full rounded-xl border border-black/10 bg-[#f8f9fa] px-3.5 py-2.5 font-mono text-sm font-bold tracking-wider text-black uppercase outline-none focus:border-black/30 disabled:opacity-60 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                Description (Optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                }}
                placeholder="e.g. 10% off on your first order"
                className="w-full rounded-xl border border-black/10 bg-[#f8f9fa] px-3.5 py-2.5 text-sm text-black outline-none focus:border-black/30 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white"
              />
            </div>

            {/* Discount Type Toggle */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                Discount Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['PERCENTAGE', 'FLAT'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setDiscountType(t);
                    }}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-bold uppercase transition-all ${
                      discountType === t
                        ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                        : 'border-black/10 bg-[#f8f9fa] text-black/70 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white/70'
                    }`}
                  >
                    {t === 'PERCENTAGE' ? 'Percentage (%)' : 'Flat Amount (₹)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                  {discountType === 'PERCENTAGE' ? 'Discount (%)' : 'Discount (₹)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max={discountType === 'PERCENTAGE' ? '100' : undefined}
                  step="any"
                  value={discountValue}
                  onChange={(e) => {
                    setDiscountValue(e.target.value);
                  }}
                  placeholder={discountType === 'PERCENTAGE' ? '10' : '500'}
                  className="w-full rounded-xl border border-black/10 bg-[#f8f9fa] px-3.5 py-2.5 text-sm text-black outline-none focus:border-black/30 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                  Min Order (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={minOrderAmount}
                  onChange={(e) => {
                    setMinOrderAmount(e.target.value);
                  }}
                  placeholder="0"
                  className="w-full rounded-xl border border-black/10 bg-[#f8f9fa] px-3.5 py-2.5 text-sm text-black outline-none focus:border-black/30 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {discountType === 'PERCENTAGE' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                    Max Discount Cap (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxDiscount}
                    onChange={(e) => {
                      setMaxDiscount(e.target.value);
                    }}
                    placeholder="No cap"
                    className="w-full rounded-xl border border-black/10 bg-[#f8f9fa] px-3.5 py-2.5 text-sm text-black outline-none focus:border-black/30 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-black/70 dark:text-white/70">
                  Global Usage Limit
                </label>
                <input
                  type="number"
                  min="1"
                  value={usageLimit}
                  onChange={(e) => {
                    setUsageLimit(e.target.value);
                  }}
                  placeholder="Unlimited"
                  className="w-full rounded-xl border border-black/10 bg-[#f8f9fa] px-3.5 py-2.5 text-sm text-black outline-none focus:border-black/30 dark:border-white/10 dark:bg-[#1a1a1a] dark:text-white"
                />
              </div>
            </div>

            {/* Per-user Redemption Mode */}
            <div className="space-y-3 rounded-2xl border border-black/5 bg-[#f8f9fa] p-3.5 dark:border-white/5 dark:bg-[#1a1a1a]">
              <p className="text-xs font-semibold text-black dark:text-white">
                User Redemption Limit
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAllowMultiplePerUser(false);
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    !allowMultiplePerUser
                      ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-black/10 bg-white text-black/70 dark:border-white/10 dark:bg-[#111] dark:text-white/70'
                  }`}
                >
                  One-time per user
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAllowMultiplePerUser(true);
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                    allowMultiplePerUser
                      ? 'border-black bg-black text-white dark:border-white dark:bg-white dark:text-black'
                      : 'border-black/10 bg-white text-black/70 dark:border-white/10 dark:bg-[#111] dark:text-white/70'
                  }`}
                >
                  Multiple times
                </button>
              </div>
              {allowMultiplePerUser && (
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-black/60 dark:text-white/60">
                    Max uses per user (leave empty for unlimited)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={maxPerUser}
                    onChange={(e) => {
                      setMaxPerUser(e.target.value);
                    }}
                    placeholder="Unlimited"
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-black outline-none dark:border-white/10 dark:bg-[#111] dark:text-white"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-black/5 bg-[#f8f9fa] p-3.5 dark:border-white/5 dark:bg-[#1a1a1a]">
              <p className="text-xs font-semibold text-black dark:text-white">
                Schedule &amp; End Condition
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-black/60 dark:text-white/60">
                    Start Date (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => {
                      setStartsAt(e.target.value);
                    }}
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-black outline-none dark:border-white/10 dark:bg-[#111] dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-black/60 dark:text-white/60">
                    End Date (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => {
                      setExpiresAt(e.target.value);
                    }}
                    className="w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-xs text-black outline-none dark:border-white/10 dark:bg-[#111] dark:text-white"
                  />
                </div>
              </div>
              <p className="text-[10px] text-black/45 dark:text-white/45">
                Leave dates empty for no expiry, or set a Global Usage Limit above to end automatically after that many uses.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-black/5 bg-[#f8f9fa] p-3.5 dark:border-white/5 dark:bg-[#1a1a1a]">
              <div>
                <p className="text-xs font-semibold text-black dark:text-white">Active Status</p>
                <p className="text-[11px] text-black/50 dark:text-white/50">
                  {isActive ? 'Customers can redeem this code' : 'Code is paused'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsActive(!isActive);
                }}
                className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                  isActive ? 'bg-emerald-500' : 'bg-zinc-600'
                }`}
              >
                <div
                  className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-black/5 bg-[#f8f9fa] p-4 dark:border-white/5 dark:bg-[#1a1a1a]">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-black hover:bg-black/5 dark:text-white dark:hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-black px-5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-black"
            >
              {isSaving ? 'Saving...' : initialData ? 'Save Changes' : 'Create Promo'}
            </button>
          </div>
        </motion.form>
      </div>
    </AnimatePresence>
  );
}
