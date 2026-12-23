'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import { type PromoCodeItem } from '../types';
import { PromoModal } from './PromoModal';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002';

export function PromosFeature() {
  const [promos, setPromos] = useState<PromoCodeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadPromos = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/admin/promos`, { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as PromoCodeItem[];
        setPromos(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load promos:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPromos();
  }, [loadPromos]);

  const toggleActive = async (e: React.MouseEvent, promo: PromoCodeItem) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(`${API_URL}/admin/promos/${promo.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !promo.isActive }),
      });
      if (res.ok) {
        setPromos((prev) =>
          prev.map((p) => (p.id === promo.id ? { ...p, isActive: !promo.isActive } : p)),
        );
      }
    } catch (err) {
      console.error('Failed to toggle promo status:', err);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return promos;
    }
    return promos.filter(
      (p) =>
        p.code.toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q),
    );
  }, [promos, search]);

  const totals = useMemo(() => {
    return {
      totalCodes: promos.length,
      activeCodes: promos.filter((p) => p.isActive).length,
      totalRedemptions: promos.reduce((sum, p) => sum + p.stats.totalUses, 0),
      totalDiscount: promos.reduce((sum, p) => sum + p.stats.totalDiscountGiven, 0),
    };
  }, [promos]);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-black dark:text-white">
            Promo Codes
          </h1>
          <p className="text-xs text-black/50 sm:text-sm dark:text-white/50">
            Create percentage or flat discount codes and track redemptions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsModalOpen(true);
          }}
          className="rounded-xl bg-black px-5 py-2.5 text-xs font-bold text-white transition-transform hover:scale-105 active:scale-95 dark:bg-white dark:text-black"
        >
          + Create Promo Code
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total Codes', value: totals.totalCodes },
          { label: 'Active Codes', value: totals.activeCodes },
          { label: 'Total Redemptions', value: totals.totalRedemptions },
          { label: 'Discount Given', value: `₹${totals.totalDiscount.toLocaleString('en-IN')}` },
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

      {/* Search */}
      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
        }}
        placeholder="Search promo code..."
        className="w-full max-w-sm rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-black outline-none focus:border-black/25 dark:border-white/10 dark:bg-[#111] dark:text-white"
      />

      {/* Promo Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl bg-black/5 dark:bg-white/5"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/15 p-12 text-center dark:border-white/15">
          <p className="text-sm font-semibold text-black/60 dark:text-white/60">
            No promo codes found.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((promo) => (
            <Link
              key={promo.id}
              href={`/promos/${promo.id}`}
              className="group flex flex-col justify-between gap-4 rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition-all hover:border-black/20 hover:shadow-md dark:border-white/5 dark:bg-[#111] dark:hover:border-white/20"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-lg font-black tracking-wider text-black uppercase dark:text-white">
                      {promo.code}
                    </p>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {promo.discountType === 'PERCENTAGE'
                        ? `${promo.discountValue}% OFF`
                        : `₹${promo.discountValue.toLocaleString('en-IN')} OFF`}
                      {promo.minOrderAmount > 0
                        ? ` · Min ₹${promo.minOrderAmount.toLocaleString('en-IN')}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      void toggleActive(e, promo);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase ${
                      promo.isActive
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-zinc-500/15 text-zinc-500 dark:text-zinc-400'
                    }`}
                  >
                    {promo.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>
                {promo.description && (
                  <p className="line-clamp-2 text-xs text-black/55 dark:text-white/55">
                    {promo.description}
                  </p>
                )}
                <p className="text-[11px] font-medium text-black/45 dark:text-white/45">
                  {promo.allowMultiplePerUser
                    ? promo.maxPerUser
                      ? `Multi-use (max ${promo.maxPerUser}/user)`
                      : 'Multi-use per user'
                    : 'One-time per user'}
                  {promo.usageLimit ? ` · Ends at ${promo.usageLimit} uses` : ''}
                </p>
                {(promo.startsAt || promo.expiresAt) && (
                  <p className="text-[10px] text-black/40 dark:text-white/40">
                    {promo.startsAt
                      ? `Starts ${new Date(promo.startsAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                      : 'Active now'}
                    {' → '}
                    {promo.expiresAt
                      ? `Ends ${new Date(promo.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}`
                      : 'No end date'}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-black/5 pt-3 text-center dark:border-white/5">
                <div>
                  <p className="text-sm font-black text-black dark:text-white">
                    {promo.stats.totalUses}
                  </p>
                  <p className="text-[10px] text-black/45 dark:text-white/45">Uses</p>
                </div>
                <div>
                  <p className="text-sm font-black text-black dark:text-white">
                    {promo.stats.uniqueUsers}
                  </p>
                  <p className="text-[10px] text-black/45 dark:text-white/45">Users</p>
                </div>
                <div>
                  <p className="text-sm font-black text-black dark:text-white">
                    ₹{promo.stats.totalDiscountGiven.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[10px] text-black/45 dark:text-white/45">Given</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      <PromoModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
        }}
        onSaved={() => {
          void loadPromos();
        }}
      />
    </div>
  );
}
