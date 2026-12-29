'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { ArrowLeftIcon, CopyIcon, ShareIcon } from '@ff/ui';
import { toast } from 'sonner';

import {
  affiliatesApi,
  getStorefrontAffiliateUrl,
} from '@/features/affiliates/services/affiliates-api';
import {
  type AdminAffiliateDetail,
  type AdminAffiliatePayout,
  type AffiliateLogoType,
  type AffiliateStatus,
} from '@/features/affiliates/types';

export default function AdminAffiliateDetailPage() {
  const params = useParams<{ id: string }>();
  const id = typeof params?.id === 'string' ? params.id : '';

  const [detail, setDetail] = useState<AdminAffiliateDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editable fields
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoType, setLogoType] = useState<AffiliateLogoType>('TEXT');
  const [logoText, setLogoText] = useState('');
  const [logoImageUrl, setLogoImageUrl] = useState('');
  const [status, setStatus] = useState<AffiliateStatus>('PENDING');
  const [commissionRate, setCommissionRate] = useState('5');
  const [maxCap, setMaxCap] = useState('100');
  const [upiId, setUpiId] = useState('');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    if (!id) {
      return;
    }
    setLoading(true);
    try {
      const res = await affiliatesApi.getDetail(id);
      setDetail(res);
      setDisplayName(res.displayName);
      setSlug(res.slug);
      setLogoType(res.logoType);
      setLogoText(res.logoText || '');
      setLogoImageUrl(res.logoImageUrl || '');
      setStatus(res.status);
      setCommissionRate(String(res.commissionRate));
      setMaxCap(String(res.maxCommissionPerOrder));
      setUpiId(res.upiId || '');
      setNote(res.note || '');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load affiliate detail.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) {
      return;
    }
    setSaving(true);
    try {
      await affiliatesApi.update(detail.id, {
        displayName: displayName.trim(),
        slug: slug.trim(),
        logoType,
        logoText: logoType === 'TEXT' ? logoText.trim() || displayName.trim() : undefined,
        logoImageUrl: logoType === 'IMAGE' ? logoImageUrl.trim() : undefined,
        status,
        commissionRate: Number(commissionRate),
        maxCommissionPerOrder: Number(maxCap),
        upiId: upiId.trim(),
        note: note.trim(),
      });
      toast.success('Affiliate updated!');
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleProcessPayout = async (p: AdminAffiliatePayout, nextStatus: 'PAID' | 'REJECTED') => {
    const utrReference =
      nextStatus === 'PAID'
        ? (window.prompt('Enter UPI UTR / Reference ID (optional):') ?? undefined)
        : undefined;
    const adminNote =
      nextStatus === 'REJECTED'
        ? (window.prompt('Enter rejection reason (optional):') ?? undefined)
        : undefined;
    try {
      await affiliatesApi.processPayout(p.id, { status: nextStatus, utrReference, adminNote });
      toast.success(`Payout marked as ${nextStatus}.`);
      await load();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update payout.');
    }
  };

  if (loading) {
    return <div className="p-6 text-sm opacity-50">Loading affiliate details...</div>;
  }

  if (!detail) {
    return <div className="p-6 text-sm opacity-50">Affiliate not found.</div>;
  }

  const shareUrl = getStorefrontAffiliateUrl(detail.slug);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href="/affiliates"
            className="border-border hover:bg-foreground/5 rounded-xl border p-2"
          >
            <ArrowLeftIcon size={16} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{detail.displayName}</h1>
            <p className="text-xs opacity-60">
              {detail.user.name} • {detail.user.phone} • {detail.user.email}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <code className="border-border bg-foreground/5 rounded-xl border px-3 py-2 text-xs">
            {shareUrl}
          </code>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(shareUrl);
              toast.success('Link copied!');
            }}
            className="border-border hover:bg-foreground/5 flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold"
          >
            <CopyIcon size={14} /> Copy
          </button>
          <button
            type="button"
            onClick={async () => {
              if (navigator.share) {
                try {
                  await navigator.share({ title: detail.displayName, url: shareUrl });
                  return;
                } catch {
                  // fallback
                }
              }
              void navigator.clipboard.writeText(shareUrl);
              toast.success('Link copied!');
            }}
            className="bg-foreground text-background flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
          >
            <ShareIcon size={14} /> Share
          </button>
        </div>
      </div>

      {/* Balance Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">Available</p>
          <p className="mt-1 text-xl font-black text-emerald-500">
            ₹{detail.availableBalance.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">Pending (7d)</p>
          <p className="mt-1 text-xl font-black text-orange-500">
            ₹{detail.pendingBalance.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">Total Earned</p>
          <p className="mt-1 text-xl font-black">₹{detail.totalEarned.toLocaleString('en-IN')}</p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">Total Paid Out</p>
          <p className="mt-1 text-xl font-black">₹{detail.totalPaidOut.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Edit Partner Settings */}
      <form
        onSubmit={(e) => void handleSave(e)}
        className="border-border bg-background space-y-4 rounded-2xl border p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-wider uppercase opacity-70">
            Partner Settings & Branding
          </h2>
          <button
            type="submit"
            disabled={saving}
            className="bg-foreground text-background rounded-xl px-5 py-2 text-xs font-bold uppercase disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
              Partner Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
              }}
              className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
              Link Slug (/a/slug)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
              }}
              className="border-border w-full rounded-xl border bg-transparent px-3 py-2 font-mono text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">Status</label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as AffiliateStatus);
              }}
              className="border-border bg-background w-full rounded-xl border px-3 py-2 text-sm outline-none"
            >
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
              Logo Type
            </label>
            <select
              value={logoType}
              onChange={(e) => {
                setLogoType(e.target.value as AffiliateLogoType);
              }}
              className="border-border bg-background w-full rounded-xl border px-3 py-2 text-sm outline-none"
            >
              <option value="TEXT">TEXT</option>
              <option value="IMAGE">IMAGE</option>
            </select>
          </div>
          {logoType === 'TEXT' ? (
            <div className="md:col-span-2">
              <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
                Header Logo Text
              </label>
              <input
                type="text"
                value={logoText}
                onChange={(e) => {
                  setLogoText(e.target.value);
                }}
                className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
              />
            </div>
          ) : (
            <div className="md:col-span-2">
              <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
                Header Logo Image URL
              </label>
              <input
                type="url"
                value={logoImageUrl}
                onChange={(e) => {
                  setLogoImageUrl(e.target.value);
                }}
                className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
              Commission Rate (%)
            </label>
            <input
              type="number"
              step="0.1"
              value={commissionRate}
              onChange={(e) => {
                setCommissionRate(e.target.value);
              }}
              className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
              Max Commission / Order (₹)
            </label>
            <input
              type="number"
              value={maxCap}
              onChange={(e) => {
                setMaxCap(e.target.value);
              }}
              className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => {
                setUpiId(e.target.value);
              }}
              className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[10px] font-bold uppercase opacity-50">
            Admin Note (internal)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            placeholder="Special partner terms, contact info, etc."
            className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
          />
        </div>
      </form>

      {/* Orders under this affiliate */}
      <div className="border-border bg-background overflow-x-auto rounded-2xl border">
        <div className="border-border border-b px-5 py-3">
          <h2 className="text-sm font-bold tracking-wider uppercase opacity-70">
            Orders Under This Partner ({detail.commissions.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-border border-b text-[10px] font-bold tracking-widest uppercase opacity-50">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Buyer</th>
              <th className="px-4 py-3">Order Amount</th>
              <th className="px-4 py-3">Commission</th>
              <th className="px-4 py-3">Order Status</th>
              <th className="px-4 py-3">Commission Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-border/50 divide-y">
            {detail.commissions.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs opacity-50">
                  No orders attributed to this partner yet.
                </td>
              </tr>
            ) : (
              detail.commissions.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono text-xs font-bold">
                    {c.order.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-xs">{c.buyerNameSnapshot}</td>
                  <td className="px-4 py-3 text-xs">
                    ₹{c.orderAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-emerald-500">
                    ₹{c.commissionAmount.toLocaleString('en-IN')} ({c.commissionRate}%)
                  </td>
                  <td className="px-4 py-3 text-[11px] font-semibold">{c.order.status}</td>
                  <td className="px-4 py-3 text-[11px] font-bold uppercase">{c.status}</td>
                  <td className="px-4 py-3 text-xs opacity-60">
                    {new Date(c.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Payout Requests under this affiliate */}
      <div className="border-border bg-background overflow-x-auto rounded-2xl border">
        <div className="border-border border-b px-5 py-3">
          <h2 className="text-sm font-bold tracking-wider uppercase opacity-70">
            Payout History ({detail.payoutRequests.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-border border-b text-[10px] font-bold tracking-widest uppercase opacity-50">
            <tr>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">UPI ID</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">UTR / Note</th>
              <th className="px-4 py-3">Requested</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-border/50 divide-y">
            {detail.payoutRequests.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs opacity-50">
                  No payout requests yet.
                </td>
              </tr>
            ) : (
              detail.payoutRequests.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-bold">₹{p.amount.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.upiId}</td>
                  <td className="px-4 py-3 text-xs font-bold uppercase">{p.status}</td>
                  <td className="px-4 py-3 text-xs opacity-60">
                    {p.utrReference || p.adminNote || '—'}
                  </td>
                  <td className="px-4 py-3 text-xs opacity-60">
                    {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'REQUESTED' ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void handleProcessPayout(p, 'PAID')}
                          className="rounded-lg bg-emerald-500 px-3 py-1 text-[10px] font-bold text-white uppercase"
                        >
                          Mark Paid
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleProcessPayout(p, 'REJECTED')}
                          className="rounded-lg bg-red-500/10 px-3 py-1 text-[10px] font-bold text-red-500 uppercase"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] opacity-40">Processed</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
