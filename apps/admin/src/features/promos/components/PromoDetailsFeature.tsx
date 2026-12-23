'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { type PromoCodeDetail } from '../types';
import { PromoModal } from './PromoModal';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002';

export function PromoDetailsFeature({ promoId }: { promoId: string }) {
  const router = useRouter();
  const [promo, setPromo] = useState<PromoCodeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPromo = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/admin/promos/${promoId}`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error('Promo code not found');
      }
      const data = (await res.json()) as PromoCodeDetail;
      setPromo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load promo details');
    } finally {
      setIsLoading(false);
    }
  }, [promoId]);

  useEffect(() => {
    void loadPromo();
  }, [loadPromo]);

  const handleToggleActive = async () => {
    if (!promo) {
      return;
    }
    const res = await fetch(`${API_URL}/admin/promos/${promo.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !promo.isActive }),
    });
    if (res.ok) {
      void loadPromo();
    }
  };

  const handleDelete = async () => {
    if (!promo || !confirm(`Delete promo code ${promo.code}?`)) {
      return;
    }
    const res = await fetch(`${API_URL}/admin/promos/${promo.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/promos');
    } else {
      const body = await res.json().catch(() => ({}));
      alert(body?.message || 'Unable to delete promo code');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-6">
        <div className="h-28 animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" />
        <div className="h-64 animate-pulse rounded-2xl bg-black/5 dark:bg-white/5" />
      </div>
    );
  }

  if (error || !promo) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-black/10 p-10 text-center dark:border-white/10">
          <p className="text-sm font-semibold text-black/70 dark:text-white/70">
            {error || 'Promo code not found'}
          </p>
          <Link
            href="/promos"
            className="mt-4 inline-block rounded-xl bg-black px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-black"
          >
            Back to Promo Codes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/promos"
            className="rounded-xl border border-black/10 px-3 py-1.5 text-xs font-semibold text-black hover:bg-black/5 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
          >
            ← Back
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="font-mono text-2xl font-black tracking-wider text-black uppercase dark:text-white">
                {promo.code}
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  promo.isActive
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-zinc-500/15 text-zinc-500'
                }`}
              >
                {promo.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-xs text-black/55 dark:text-white/55">
              {promo.discountType === 'PERCENTAGE'
                ? `${promo.discountValue}% OFF`
                : `₹${promo.discountValue.toLocaleString('en-IN')} OFF`}
              {promo.maxDiscount ? ` (max ₹${promo.maxDiscount.toLocaleString('en-IN')})` : ''}
              {promo.minOrderAmount > 0
                ? ` · Min ₹${promo.minOrderAmount.toLocaleString('en-IN')}`
                : ''}
              {' · '}
              {promo.allowMultiplePerUser
                ? promo.maxPerUser
                  ? `Multi-use (max ${promo.maxPerUser}/user)`
                  : 'Multi-use per user'
                : 'One-time per user'}
              {promo.usageLimit ? ` · Ends at ${promo.usageLimit} uses` : ''}
              {promo.startsAt
                ? ` · Starts ${new Date(promo.startsAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                : ''}
              {promo.expiresAt
                ? ` · Ends ${new Date(promo.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void handleToggleActive();
            }}
            className="rounded-xl border border-black/10 px-4 py-2 text-xs font-bold text-black hover:bg-black/5 dark:border-white/10 dark:text-white dark:hover:bg-white/5"
          >
            {promo.isActive ? 'Deactivate' : 'Activate'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEditOpen(true);
            }}
            className="rounded-xl bg-black px-4 py-2 text-xs font-bold text-white dark:bg-white dark:text-black"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => {
              void handleDelete();
            }}
            className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-500/20 dark:text-red-400"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total Uses', value: promo.stats.totalUses },
          { label: 'Unique Users', value: promo.stats.uniqueUsers },
          {
            label: 'Total Discount Collected',
            value: `₹${promo.stats.totalDiscountGiven.toLocaleString('en-IN')}`,
          },
          {
            label: 'Orders Revenue',
            value: `₹${promo.stats.totalRevenue.toLocaleString('en-IN')}`,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/5 dark:bg-[#111]"
          >
            <p className="text-[11px] font-semibold tracking-wider text-black/45 uppercase dark:text-white/45">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-black text-black dark:text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Redemption History Table */}
      <div className="overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm dark:border-white/5 dark:bg-[#111]">
        <div className="border-b border-black/5 px-5 py-4 dark:border-white/5">
          <h2 className="text-sm font-bold text-black dark:text-white">
            Redemption History ({promo.redemptions.length})
          </h2>
        </div>

        {promo.redemptions.length === 0 ? (
          <div className="p-10 text-center text-xs font-semibold text-black/45 dark:text-white/45">
            No customers have redeemed this promo code yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-black/5 bg-black/[0.02] text-[10px] font-bold tracking-wider text-black/50 uppercase dark:border-white/5 dark:bg-white/[0.02] dark:text-white/50">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Discount Collected</th>
                  <th className="px-5 py-3">Order Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {promo.redemptions.map((r) => (
                  <tr key={r.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/customers/${r.userId}`}
                        className="font-bold text-black hover:underline dark:text-white"
                      >
                        {r.userName}
                      </Link>
                      <p className="text-[11px] text-black/50 dark:text-white/50">
                        {r.userPhone || r.userEmail}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/orders/${r.orderId}`}
                        className="font-mono font-bold text-black hover:underline dark:text-white"
                      >
                        #{r.orderNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{r.discountAmount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-black dark:text-white">
                      ₹{r.orderTotal.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-bold uppercase dark:bg-white/10">
                        {r.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-black/55 dark:text-white/55">
                      {new Date(r.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <PromoModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
        }}
        onSaved={() => {
          void loadPromo();
        }}
        initialData={promo}
      />
    </div>
  );
}
