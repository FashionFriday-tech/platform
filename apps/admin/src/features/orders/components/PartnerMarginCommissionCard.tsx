'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

import { toast } from 'sonner';

import { affiliatesApi } from '@/features/affiliates/services/affiliates-api';

import { type Order } from '../types';

interface PartnerMarginCommissionCardProps {
  order: Order;
  totalProfit: number;
  hasAnyGettingPrice: boolean;
  onUpdated: (nextAmount: number, nextRate: number) => void;
}

export function PartnerMarginCommissionCard({
  order,
  totalProfit,
  hasAnyGettingPrice,
  onUpdated,
}: PartnerMarginCommissionCardProps) {
  const affiliate = order.affiliate;
  const commission = order.affiliateCommission;

  const currentCommission = commission ? Number(commission.commissionAmount) : 0;
  const suggested20 = hasAnyGettingPrice && totalProfit > 0 ? Math.round(totalProfit * 0.2 * 100) / 100 : 0;

  const [inputAmount, setInputAmount] = useState(
    commission ? String(currentCommission) : String(suggested20),
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (commission) {
      setInputAmount(String(Number(commission.commissionAmount)));
    }
  }, [commission]);

  if (!affiliate) {
    return null;
  }

  const previewCommission = Number.isFinite(Number(inputAmount)) ? Number(inputAmount) : currentCommission;
  const netMarginAfterCommission = totalProfit - previewCommission;

  const handleSave = async () => {
    if (!commission) {
      toast.error('Commission record is not created yet for this order.');
      return;
    }
    const amt = Number(inputAmount);
    if (!Number.isFinite(amt) || amt < 0) {
      toast.error('Enter a valid non-negative commission amount.');
      return;
    }

    setSaving(true);
    try {
      const updated = await affiliatesApi.updateCommission(commission.id, amt);
      onUpdated(updated.commissionAmount, updated.commissionRate);
      toast.success(`Partner commission updated to ₹${updated.commissionAmount.toLocaleString('en-IN')}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update commission.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 space-y-3 rounded-2xl border border-amber-400/35 bg-amber-500/[0.06] p-4 dark:border-amber-400/25 dark:bg-amber-500/[0.08]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <p className="text-xs font-black tracking-wider text-amber-800 uppercase dark:text-amber-300">
            Partner Order: {affiliate.displayName}
          </p>
        </div>
        <Link
          href={`/affiliates/${affiliate.id}`}
          className="text-[11px] font-bold text-amber-700 underline underline-offset-2 dark:text-amber-300"
        >
          View Partner (/a/{affiliate.slug})
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-xl border border-black/5 bg-white/80 p-3 dark:border-white/10 dark:bg-black/30">
          <p className="text-[10px] font-bold tracking-wider text-black/45 uppercase dark:text-white/45">
            Default 20% of Margin
          </p>
          <p className="mt-0.5 text-sm font-black text-black dark:text-white">
            {hasAnyGettingPrice ? `₹${suggested20.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : 'Set getting price'}
          </p>
        </div>

        <div className="rounded-xl border border-black/5 bg-white/80 p-3 dark:border-white/10 dark:bg-black/30">
          <p className="text-[10px] font-bold tracking-wider text-black/45 uppercase dark:text-white/45">
            Saved Commission
          </p>
          <p className="mt-0.5 text-sm font-black text-amber-600 dark:text-amber-400">
            {commission
              ? `₹${currentCommission.toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${commission.status})`
              : 'Pending payment'}
          </p>
        </div>

        <div className="rounded-xl border border-black/5 bg-white/80 p-3 dark:border-white/10 dark:bg-black/30">
          <p className="text-[10px] font-bold tracking-wider text-black/45 uppercase dark:text-white/45">
            Final Net Margin
          </p>
          <p
            className={`mt-0.5 text-sm font-black ${
              !hasAnyGettingPrice
                ? 'text-black/40 dark:text-white/40'
                : netMarginAfterCommission >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-500'
            }`}
          >
            {hasAnyGettingPrice
              ? `${netMarginAfterCommission >= 0 ? '+' : '-'}₹${Math.abs(netMarginAfterCommission).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
              : 'Set getting price'}
          </p>
        </div>
      </div>

      {commission && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <div className="flex items-center rounded-xl border border-black/10 bg-white px-3 py-1.5 dark:border-white/10 dark:bg-zinc-900">
            <span className="mr-1 text-xs font-bold opacity-50">₹</span>
            <input
              type="number"
              min="0"
              step="1"
              value={inputAmount}
              onChange={(e) => {
                setInputAmount(e.target.value);
              }}
              className="w-24 bg-transparent text-xs font-bold outline-none"
              aria-label="Partner commission amount"
            />
          </div>

          {hasAnyGettingPrice && totalProfit > 0 && (
            <button
              type="button"
              onClick={() => {
                setInputAmount(String(suggested20));
              }}
              className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-1.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-500/20 dark:text-amber-300"
            >
              Use 20% (₹{suggested20})
            </button>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="rounded-xl bg-black px-4 py-1.5 text-[11px] font-bold text-white transition hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {saving ? 'Saving...' : 'Update Commission'}
          </button>
        </div>
      )}
    </div>
  );
}
