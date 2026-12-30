'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

import {
  CheckCircleIcon,
  CheckIcon,
  CloseIcon,
  ClockIcon,
  CopyIcon,
  PlusIcon,
  SearchIcon,
  ShareIcon,
  UsersIcon,
  WalletIcon,
  WhatsAppIcon,
} from '@ff/ui';
import { motion } from 'motion/react';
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
import {
  buildAffiliateApprovedWhatsAppUrl,
  buildStoreNameChangeWhatsAppUrl,
} from '@/features/affiliates/utils/whatsapp';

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
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load affiliates.');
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
      const waUrl = buildAffiliateApprovedWhatsAppUrl(aff);
      toast.success(`${aff.displayName} approved!`, {
        description: 'Send the approval message on WhatsApp now.',
        action: {
          label: 'Send WhatsApp',
          onClick: () => {
            window.open(waUrl, '_blank', 'noopener,noreferrer');
          },
        },
      });
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve affiliate.');
    }
  };

  const handleRequestNameChange = (aff: AdminAffiliateRow) => {
    const reason = window.prompt(
      `Optional reason for asking "${aff.displayName}" to change their store name:`,
      '',
    );
    if (reason === null) {
      return;
    }
    window.open(buildStoreNameChangeWhatsAppUrl(aff, reason), '_blank', 'noopener,noreferrer');
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userIdentifier.trim() || !displayName.trim()) {
      toast.error('User ID/email/phone and display name are required.');
      return;
    }
    setCreating(true);
    try {
      const created = await affiliatesApi.create({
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
      const waUrl = buildAffiliateApprovedWhatsAppUrl(created);
      toast.success('Affiliate created & approved!', {
        action: {
          label: 'Send WhatsApp',
          onClick: () => {
            window.open(waUrl, '_blank', 'noopener,noreferrer');
          },
        },
      });
      setShowCreate(false);
      setUserIdentifier('');
      setDisplayName('');
      setSlug('');
      setLogoText('');
      setLogoImageUrl('');
      setUpiId('');
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to create affiliate.');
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
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to process payout.');
    }
  };

  const badgeClass = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'PAID':
      case 'RELEASED':
        return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25';
      case 'PENDING':
      case 'REQUESTED':
        return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25';
      default:
        return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25';
    }
  };

  const statCards = [
    {
      name: 'Total Partners',
      value: stats?.totalAffiliates ?? 0,
      icon: UsersIcon,
      subLabel: 'REGISTERED',
      dotColor: 'bg-indigo-400',
    },
    {
      name: 'Pending Applications',
      value: stats?.pendingApplications ?? 0,
      icon: ClockIcon,
      subLabel: 'AWAITING REVIEW',
      dotColor: 'bg-amber-400',
    },
    {
      name: 'Pending Payouts',
      value: stats?.pendingPayouts ?? 0,
      icon: WalletIcon,
      subLabel: 'TO PROCESS',
      dotColor: 'bg-rose-400',
    },
    {
      name: 'Total Paid Out',
      value: `₹${(stats?.totalPaidOut ?? 0).toLocaleString('en-IN')}`,
      icon: CheckCircleIcon,
      subLabel: 'DISBURSED',
      dotColor: 'bg-emerald-400',
    },
  ];

  const pendingPayoutCount = payouts.filter((p) => p.status === 'REQUESTED').length;

  return (
    <div className="scrollbar-hide flex min-h-0 flex-1 flex-col gap-6 overflow-hidden p-3 sm:p-4 md:p-6">
      {/* Top Metric Cards matching Admin SellerStats design */}
      <div className="scrollbar-hide flex w-full gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-4 md:overflow-visible md:pb-0">
        {statCards.map((card, i) => (
          <motion.div
            key={card.name}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
            className="group relative flex min-w-[200px] shrink-0 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-black via-[#0d0d10] to-[#1c1c24] px-4 py-3 text-white shadow-lg md:min-w-0 md:shrink dark:border-black/10 dark:bg-white dark:from-white dark:via-[#fafafa] dark:to-[#f0f0f0] dark:text-black dark:shadow-sm"
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <card.icon className="absolute -right-2 -bottom-2 h-16 w-16 text-white/[0.04] dark:text-black/[0.04]" />
              <div className="absolute -top-6 -right-6 h-20 w-20 rounded-full bg-white/[0.03] blur-xl dark:bg-black/[0.02]" />
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <dt className="text-[11px] font-bold tracking-wider text-white/70 uppercase dark:text-black/60">
                {card.name}
              </dt>
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur-md dark:bg-black/5 dark:text-black">
                <card.icon className="h-3 w-3" />
              </div>
            </div>

            <div className="relative z-10 mt-2 flex items-baseline justify-between gap-2">
              <dd className="text-2xl font-black tracking-tight text-white md:text-3xl dark:text-black">
                {card.value}
              </dd>
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${card.dotColor}`} />
                <span className="text-[9px] font-bold tracking-widest text-white/40 uppercase dark:text-black/40">
                  {card.subLabel}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Filter & Action Bar */}
      <div className="glass-panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/5">
            <button
              type="button"
              onClick={() => {
                setTab('affiliates');
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-wide uppercase transition-all ${
                tab === 'affiliates'
                  ? 'bg-black text-white shadow-sm dark:bg-white dark:text-black'
                  : 'text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white'
              }`}
            >
              Affiliates ({rows.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('payouts');
              }}
              className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold tracking-wide uppercase transition-all ${
                tab === 'payouts'
                  ? 'bg-black text-white shadow-sm dark:bg-white dark:text-black'
                  : 'text-black/60 hover:text-black dark:text-white/60 dark:hover:text-white'
              }`}
            >
              Payouts ({pendingPayoutCount} pending)
            </button>
          </div>

          {tab === 'affiliates' && (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-black/10 bg-white/60 px-3 py-1.5 dark:border-white/10 dark:bg-white/5">
                <SearchIcon size={14} className="text-black/40 dark:text-white/40" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                  }}
                  placeholder="Search name, slug, phone..."
                  className="w-44 bg-transparent text-xs text-black outline-none placeholder:text-black/40 sm:w-52 dark:text-white dark:placeholder:text-white/40"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as 'ALL' | AffiliateStatus);
                }}
                className="cursor-pointer rounded-xl border border-black/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-black outline-none dark:border-white/10 dark:bg-zinc-900 dark:text-white"
              >
                <option value="ALL">All Status</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreate(true);
          }}
          className="flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-black px-4 py-2 text-xs font-bold tracking-wider text-white uppercase shadow-sm transition-all hover:opacity-90 active:scale-95 dark:bg-white dark:text-black"
        >
          <PlusIcon size={15} /> Create Partner
        </button>
      </div>

      {/* Main Content Table */}
      <div className="scrollbar-hide min-h-0 flex-1 overflow-auto pb-6">
        {loading ? (
          <div className="glass-panel flex items-center justify-center p-16">
            <div className="h-7 w-7 animate-spin rounded-full border-3 border-black/20 border-t-black dark:border-white/20 dark:border-t-white" />
          </div>
        ) : tab === 'affiliates' ? (
          <div className="glass-panel overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 text-[10px] font-bold tracking-widest text-black/50 uppercase dark:border-white/10 dark:text-white/50">
                <tr>
                  <th className="px-4 py-3.5">Partner</th>
                  <th className="px-4 py-3.5">Owner</th>
                  <th className="px-4 py-3.5">Rate / Cap</th>
                  <th className="px-4 py-3.5">Orders</th>
                  <th className="px-4 py-3.5">Balances</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center text-xs text-black/50 dark:text-white/50"
                    >
                      No affiliates found.
                    </td>
                  </tr>
                ) : (
                  rows.map((aff) => (
                    <tr
                      key={aff.id}
                      className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-white dark:border-white/10 dark:bg-zinc-900">
                            {aff.logoType === 'IMAGE' && aff.logoImageUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={aff.logoImageUrl}
                                alt={aff.displayName}
                                className="h-full w-full object-contain p-1"
                              />
                            ) : (
                              <span className="text-[11px] font-black text-black uppercase dark:text-white">
                                {(aff.logoText || aff.displayName).slice(0, 2)}
                              </span>
                            )}
                          </div>
                          <div>
                            <Link
                              href={`/affiliates/${aff.id}`}
                              className="font-bold text-black hover:underline dark:text-white"
                            >
                              {aff.displayName}
                            </Link>
                            <div className="font-mono text-[11px] text-black/50 dark:text-white/50">
                              /a/{aff.slug}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-semibold text-black dark:text-white">
                          {aff.user.name}
                        </div>
                        <div className="text-black/50 dark:text-white/50">{aff.user.phone}</div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-bold text-black dark:text-white">
                        {aff.commissionRate}%{' '}
                        <span className="font-medium text-black/50 dark:text-white/50">
                          / ₹{aff.maxCommissionPerOrder}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-black text-black dark:text-white">
                        {aff.commissionsCount ?? aff.totalOrders}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">
                          ₹{aff.availableBalance.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-black/50 dark:text-white/50">
                          Pend: ₹{aff.pendingBalance.toLocaleString('en-IN')}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badgeClass(aff.status)}`}
                        >
                          {aff.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {aff.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => void handleQuickApprove(aff)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-[10px] font-bold text-white uppercase shadow-sm transition-all hover:bg-emerald-600 active:scale-95"
                            >
                              <CheckIcon size={12} /> Approve
                            </button>
                          )}
                          {aff.status === 'APPROVED' && (
                            <a
                              href={buildAffiliateApprovedWhatsAppUrl(aff)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Send Approved WhatsApp message"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#25D366]/30 bg-[#25D366]/10 px-2 py-1.5 text-[10px] font-bold text-[#128C7E] uppercase transition-colors hover:bg-[#25D366] hover:text-white dark:text-[#25D366]"
                            >
                              <WhatsAppIcon size={13} />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              handleRequestNameChange(aff);
                            }}
                            title="Ask partner on WhatsApp to change store name"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[10px] font-bold text-amber-700 uppercase transition-colors hover:bg-amber-500 hover:text-white dark:text-amber-400"
                          >
                            Name
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleCopyLink(aff.slug);
                            }}
                            title="Copy affiliate link"
                            className="cursor-pointer rounded-lg border border-black/10 p-1.5 text-black/70 transition-colors hover:bg-black/5 hover:text-black dark:border-white/10 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <CopyIcon size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShareLink(aff)}
                            title="Share affiliate link"
                            className="cursor-pointer rounded-lg border border-black/10 p-1.5 text-black/70 transition-colors hover:bg-black/5 hover:text-black dark:border-white/10 dark:text-white/70 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <ShareIcon size={13} />
                          </button>
                          <Link
                            href={`/affiliates/${aff.id}`}
                            className="rounded-lg border border-black/10 px-2.5 py-1.5 text-[10px] font-bold text-black uppercase transition-colors hover:bg-black hover:text-white dark:border-white/10 dark:text-white dark:hover:bg-white dark:hover:text-black"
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
          <div className="glass-panel overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-black/10 text-[10px] font-bold tracking-widest text-black/50 uppercase dark:border-white/10 dark:text-white/50">
                <tr>
                  <th className="px-4 py-3.5">Partner</th>
                  <th className="px-4 py-3.5">UPI ID</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Requested</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {payouts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-12 text-center text-xs text-black/50 dark:text-white/50"
                    >
                      No payout requests yet.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                    >
                      <td className="px-4 py-3.5">
                        <Link
                          href={`/affiliates/${p.affiliateId}`}
                          className="font-bold text-black hover:underline dark:text-white"
                        >
                          {p.affiliate?.displayName || p.affiliateId}
                        </Link>
                        <div className="text-[11px] text-black/50 dark:text-white/50">
                          {p.affiliate?.user.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-black dark:text-white">
                        {p.upiId}
                      </td>
                      <td className="px-4 py-3.5 font-black text-black dark:text-white">
                        ₹{p.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-black/60 dark:text-white/60">
                        {new Date(p.requestedAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badgeClass(p.status)}`}
                        >
                          {p.status}
                        </span>
                        {p.utrReference && (
                          <div className="mt-0.5 font-mono text-[10px] text-black/50 dark:text-white/50">
                            UTR: {p.utrReference}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {p.status === 'REQUESTED' ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => void handleProcessPayout(p, 'PAID')}
                              className="cursor-pointer rounded-lg bg-emerald-500 px-3 py-1.5 text-[10px] font-bold text-white uppercase transition-colors hover:bg-emerald-600"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleProcessPayout(p, 'REJECTED')}
                              className="cursor-pointer rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-1.5 text-[10px] font-bold text-rose-600 uppercase transition-colors hover:bg-rose-500 hover:text-white dark:text-rose-400"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-black/40 dark:text-white/40">
                            Processed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Affiliate Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg space-y-5 rounded-2xl border border-black/10 bg-white p-6 text-black shadow-2xl dark:border-white/10 dark:bg-zinc-950 dark:text-white">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black tracking-tight uppercase">Create New Partner</h2>
                <p className="text-xs text-black/50 dark:text-white/50">
                  Link an existing customer account as an approved FF Partner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                }}
                className="cursor-pointer rounded-lg p-1.5 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <form onSubmit={(e) => void handleCreate(e)} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                  User ID, Email, or Phone *
                </label>
                <input
                  type="text"
                  required
                  value={userIdentifier}
                  onChange={(e) => {
                    setUserIdentifier(e.target.value);
                  }}
                  placeholder="e.g. 9876543210 or user@email.com"
                  className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                    }}
                    placeholder="Partner Store"
                    className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    Slug (optional)
                  </label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                    }}
                    placeholder="partner-slug"
                    className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 font-mono text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    Logo Type
                  </label>
                  <select
                    value={logoType}
                    onChange={(e) => {
                      setLogoType(e.target.value as AffiliateLogoType);
                    }}
                    className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:bg-zinc-900 dark:focus:border-white"
                  >
                    <option value="TEXT">Text Logo</option>
                    <option value="IMAGE">Image URL Logo</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    {logoType === 'TEXT' ? 'Logo Text' : 'Logo Image URL'}
                  </label>
                  {logoType === 'TEXT' ? (
                    <input
                      type="text"
                      value={logoText}
                      onChange={(e) => {
                        setLogoText(e.target.value);
                      }}
                      placeholder="STORE"
                      className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                    />
                  ) : (
                    <input
                      type="url"
                      value={logoImageUrl}
                      onChange={(e) => {
                        setLogoImageUrl(e.target.value);
                      }}
                      placeholder="https://.../logo.png"
                      className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                    />
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    Rate %
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={commissionRate}
                    onChange={(e) => {
                      setCommissionRate(e.target.value);
                    }}
                    className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    Max ₹
                  </label>
                  <input
                    type="number"
                    value={maxCap}
                    onChange={(e) => {
                      setMaxCap(e.target.value);
                    }}
                    className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value);
                    }}
                    placeholder="name@upi"
                    className="w-full rounded-xl border border-black/10 bg-transparent px-3.5 py-2.5 text-sm outline-none focus:border-black dark:border-white/10 dark:focus:border-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={creating}
                className="h-11 w-full cursor-pointer rounded-xl bg-black text-xs font-black tracking-wider text-white uppercase transition-opacity hover:opacity-90 disabled:opacity-50 dark:bg-white dark:text-black"
              >
                {creating ? 'Creating...' : 'Create & Approve Partner'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
