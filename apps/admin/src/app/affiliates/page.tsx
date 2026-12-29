'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  PlusIcon,
  SearchIcon,
  ShareIcon,
} from '@ff/ui';
import { toast } from 'sonner';

import {
  affiliatesApi,
  getStorefrontAffiliateUrl,
} from '@/features/affiliates/services/affiliates-api';
import {
  type AdminAffiliatePayout,
  type AdminAffiliateRow,
  type AdminAffiliateStats,
  type AffiliateLogoType,
  type AffiliateStatus,
} from '@/features/affiliates/types';

export default function AdminAffiliatesPage() {
  const [tab, setTab] = useState<'affiliates' | 'payouts'>('affiliates');
  const [stats, setStats] = useState<AdminAffiliateStats | null>(null);
  const [rows, setRows] = useState<AdminAffiliateRow[]>([]);
  const [payouts, setPayouts] = useState<AdminAffiliatePayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AffiliateStatus>('ALL');
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [userIdentifier, setUserIdentifier] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [logoType, setLogoType] = useState<AffiliateLogoType>('TEXT');
  const [logoText, setLogoText] = useState('');
  const [logoImageUrl, setLogoImageUrl] = useState('');
  const [commissionRate, setCommissionRate] = useState('5');
  const [maxCap, setMaxCap] = useState('100');
  const [upiId, setUpiId] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, list, payoutList] = await Promise.all([
        affiliatesApi.getStats(),
        affiliatesApi.list({
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          search: search.trim() || undefined,
        }),
        affiliatesApi.listPayouts(),
      ]);
      setStats(s);
      setRows(list);
      setPayouts(payoutList);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load affiliates.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCopyLink = (affiliateSlug: string) => {
    const url = getStorefrontAffiliateUrl(affiliateSlug);
    void navigator.clipboard.writeText(url);
    toast.success('Affiliate link copied!');
  };

  const handleShareLink = async (aff: AdminAffiliateRow) => {
    const url = getStorefrontAffiliateUrl(aff.slug);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${aff.displayName} × Fashion Friday`,
          text: `Your partner store link: ${url}`,
          url,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopyLink(aff.slug);
  };

  const handleQuickApprove = async (aff: AdminAffiliateRow) => {
    try {
      await affiliatesApi.update(aff.id, { status: 'APPROVED' });
      toast.success(`${aff.displayName} approved!`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve affiliate.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userIdentifier.trim() || !displayName.trim()) {
      toast.error('User ID/email/phone and display name are required.');
      return;
    }
    setCreating(true);
    try {
      await affiliatesApi.create({
        userIdentifier: userIdentifier.trim(),
        displayName: displayName.trim(),
        slug: slug.trim() || undefined,
        logoType,
        logoText: logoType === 'TEXT' ? (logoText || displayName).trim() : undefined,
        logoImageUrl: logoType === 'IMAGE' ? logoImageUrl.trim() || undefined : undefined,
        status: 'APPROVED',
        commissionRate: Number(commissionRate) || 5,
        maxCommissionPerOrder: Number(maxCap) || 100,
        upiId: upiId.trim() || undefined,
      });
      toast.success('Affiliate created & approved!');
      setShowCreate(false);
      setUserIdentifier('');
      setDisplayName('');
      setSlug('');
      setLogoText('');
      setLogoImageUrl('');
      setUpiId('');
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create affiliate.');
    } finally {
      setCreating(false);
    }
  };

  const handleProcessPayout = async (
    payout: AdminAffiliatePayout,
    status: 'PAID' | 'REJECTED',
  ) => {
    let utrReference: string | undefined;
    let adminNote: string | undefined;
    if (status === 'PAID') {
      utrReference = window.prompt('Enter UPI UTR / Reference ID (optional):') ?? undefined;
    } else {
      adminNote = window.prompt('Enter rejection reason (optional):') ?? undefined;
    }
    try {
      await affiliatesApi.processPayout(payout.id, { status, utrReference, adminNote });
      toast.success(`Payout marked as ${status}.`);
      await loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to process payout.');
    }
  };

  const badgeClass = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'PAID':
      case 'RELEASED':
        return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30';
      case 'PENDING':
      case 'REQUESTED':
        return 'bg-orange-500/10 text-orange-500 border-orange-500/30';
      default:
        return 'bg-red-500/10 text-red-500 border-red-500/30';
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Affiliates (FF Partners)</h1>
          <p className="text-sm opacity-60">
            Approve partners, customize logos & rates, share links, and process UPI payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowCreate(true);
          }}
          className="bg-foreground text-background flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase"
        >
          <PlusIcon size={16} /> Create Affiliate
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">
            Total Partners
          </p>
          <p className="mt-1 text-2xl font-black">{stats?.totalAffiliates ?? 0}</p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">
            Pending Applications
          </p>
          <p className="mt-1 text-2xl font-black text-orange-500">
            {stats?.pendingApplications ?? 0}
          </p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">
            Pending Payouts
          </p>
          <p className="mt-1 text-2xl font-black text-orange-500">{stats?.pendingPayouts ?? 0}</p>
        </div>
        <div className="border-border bg-background rounded-2xl border p-4">
          <p className="text-[10px] font-bold tracking-widest uppercase opacity-50">
            Total Paid Out
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-500">
            ₹{(stats?.totalPaidOut ?? 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-foreground/5 flex items-center gap-1 rounded-xl p-1">
          <button
            type="button"
            onClick={() => {
              setTab('affiliates');
            }}
            className={`rounded-lg px-4 py-2 text-xs font-bold uppercase ${
              tab === 'affiliates' ? 'bg-background shadow-sm' : 'opacity-50'
            }`}
          >
            Affiliates ({rows.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('payouts');
            }}
            className={`rounded-lg px-4 py-2 text-xs font-bold uppercase ${
              tab === 'payouts' ? 'bg-background shadow-sm' : 'opacity-50'
            }`}
          >
            Payout Requests ({payouts.filter((p) => p.status === 'REQUESTED').length} pending)
          </button>
        </div>

        {tab === 'affiliates' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="border-border flex items-center gap-2 rounded-xl border px-3 py-2">
              <SearchIcon size={14} className="opacity-40" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                }}
                placeholder="Search name, slug, phone..."
                className="bg-transparent text-xs outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | AffiliateStatus);
              }}
              className="border-border bg-background rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="SUSPENDED">Suspended</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <div className="border-border rounded-2xl border p-10 text-center text-sm opacity-50">
          Loading...
        </div>
      ) : tab === 'affiliates' ? (
        <div className="border-border bg-background overflow-x-auto rounded-2xl border">
          <table className="w-full text-left text-sm">
            <thead className="border-border border-b text-[10px] font-bold tracking-widest uppercase opacity-50">
              <tr>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Rate / Cap</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Balances</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-border/50 divide-y">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-xs opacity-50">
                    No affiliates found.
                  </td>
                </tr>
              ) : (
                rows.map((aff) => (
                  <tr key={aff.id} className="hover:bg-foreground/[0.02]">
                    <td className="px-4 py-3">
                      <Link
                        href={`/affiliates/${aff.id}`}
                        className="font-bold hover:underline"
                      >
                        {aff.displayName}
                      </Link>
                      <div className="font-mono text-[11px] opacity-50">/a/{aff.slug}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{aff.user.name}</div>
                      <div className="opacity-50">{aff.user.phone}</div>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {aff.commissionRate}% / ₹{aff.maxCommissionPerOrder}
                    </td>
                    <td className="px-4 py-3 text-xs font-bold">
                      {aff.commissionsCount ?? aff.totalOrders}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-bold text-emerald-500">
                        Avail: ₹{aff.availableBalance.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] opacity-50">
                        Pend: ₹{aff.pendingBalance.toLocaleString('en-IN')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badgeClass(aff.status)}`}
                      >
                        {aff.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {aff.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => void handleQuickApprove(aff)}
                            className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-500 uppercase"
                          >
                            <CheckIcon size={12} className="mr-1 inline" /> Approve
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            handleCopyLink(aff.slug);
                          }}
                          title="Copy affiliate link"
                          className="border-border hover:bg-foreground/5 rounded-lg border p-1.5"
                        >
                          <CopyIcon size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShareLink(aff)}
                          title="Share affiliate link"
                          className="border-border hover:bg-foreground/5 rounded-lg border p-1.5"
                        >
                          <ShareIcon size={13} />
                        </button>
                        <Link
                          href={`/affiliates/${aff.id}`}
                          className="border-border hover:bg-foreground/5 rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase"
                        >
                          Details
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border-border bg-background overflow-x-auto rounded-2xl border">
          <table className="w-full text-left text-sm">
            <thead className="border-border border-b text-[10px] font-bold tracking-widest uppercase opacity-50">
              <tr>
                <th className="px-4 py-3">Partner</th>
                <th className="px-4 py-3">UPI ID</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-border/50 divide-y">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs opacity-50">
                    No payout requests yet.
                  </td>
                </tr>
              ) : (
                payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/affiliates/${p.affiliateId}`}
                        className="font-bold hover:underline"
                      >
                        {p.affiliate?.displayName || p.affiliateId}
                      </Link>
                      <div className="text-[11px] opacity-50">{p.affiliate?.user.phone}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{p.upiId}</td>
                    <td className="px-4 py-3 font-black">
                      ₹{p.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-xs opacity-60">
                      {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badgeClass(p.status)}`}
                      >
                        {p.status}
                      </span>
                      {p.utrReference && (
                        <div className="mt-0.5 font-mono text-[10px] opacity-50">
                          UTR: {p.utrReference}
                        </div>
                      )}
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
      )}

      {/* Create Affiliate Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="bg-background border-border w-full max-w-lg space-y-4 rounded-2xl border p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Create New Affiliate</h2>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                }}
                className="rounded-lg p-1.5 hover:bg-foreground/10"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="space-y-3">
              <input
                type="text"
                required
                value={userIdentifier}
                onChange={(e) => {
                  setUserIdentifier(e.target.value);
                }}
                placeholder="Existing user ID, email, or phone *"
                className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => {
                    setDisplayName(e.target.value);
                  }}
                  placeholder="Affiliate Name *"
                  className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                />
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  }}
                  placeholder="slug (optional)"
                  className="border-border w-full rounded-xl border bg-transparent px-3 py-2 font-mono text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={logoType}
                  onChange={(e) => {
                    setLogoType(e.target.value as AffiliateLogoType);
                  }}
                  className="border-border bg-background w-full rounded-xl border px-3 py-2 text-sm outline-none"
                >
                  <option value="TEXT">Text Logo</option>
                  <option value="IMAGE">Image URL Logo</option>
                </select>
                {logoType === 'TEXT' ? (
                  <input
                    type="text"
                    value={logoText}
                    onChange={(e) => {
                      setLogoText(e.target.value);
                    }}
                    placeholder="Logo Text"
                    className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                  />
                ) : (
                  <input
                    type="url"
                    value={logoImageUrl}
                    onChange={(e) => {
                      setLogoImageUrl(e.target.value);
                    }}
                    placeholder="https://.../logo.png"
                    className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                  />
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="number"
                  step="0.1"
                  value={commissionRate}
                  onChange={(e) => {
                    setCommissionRate(e.target.value);
                  }}
                  placeholder="Rate %"
                  className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                />
                <input
                  type="number"
                  value={maxCap}
                  onChange={(e) => {
                    setMaxCap(e.target.value);
                  }}
                  placeholder="Max ₹"
                  className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                />
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => {
                    setUpiId(e.target.value);
                  }}
                  placeholder="UPI ID"
                  className="border-border w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={creating}
                className="bg-foreground text-background h-11 w-full rounded-xl text-xs font-bold uppercase disabled:opacity-50"
              >
                {creating ? 'Creating...' : 'Create & Approve Affiliate'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
