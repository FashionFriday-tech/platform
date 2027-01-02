'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import {
  ArrowLeftIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  ShareIcon,
  WalletIcon,
  WhatsAppIcon,
} from '@ff/ui';
import { motion } from 'motion/react';
import { toast } from 'sonner';

import { AdminLogoEditor } from '@/features/affiliates/components/admin-logo-editor';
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
import {
  buildAffiliateApprovedWhatsAppUrl,
  buildStoreNameChangeWhatsAppUrl,
} from '@/features/affiliates/utils/whatsapp';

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
  const [tier, setTier] = useState<string>('');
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
      setTier(res.tier || '');
      setCommissionRate(String(res.commissionRate));
      setMaxCap(String(res.maxCommissionPerOrder));
      setUpiId(res.upiId || '');
      setNote(res.note || '');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to load affiliate detail.');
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
    const wasApproved = detail.status === 'APPROVED';
    try {
      await affiliatesApi.update(detail.id, {
        displayName: displayName.trim(),
        slug: slug.trim(),
        logoType,
        logoText: logoType === 'TEXT' ? logoText.trim() || displayName.trim() : undefined,
        logoImageUrl: logoType === 'IMAGE' ? logoImageUrl.trim() : undefined,
        status,
        tier: tier ? (tier as 'SILVER' | 'GOLD' | 'PLATINUM' | 'ELITE') : null,
        commissionRate: Number(commissionRate),
        maxCommissionPerOrder: Number(maxCap),
        upiId: upiId.trim(),
        note: note.trim(),
      });

      const updatedTarget = {
        displayName: displayName.trim(),
        slug: slug.trim(),
        commissionRate: Number(commissionRate),
        maxCommissionPerOrder: Number(maxCap),
        user: detail.user,
      };

      if (!wasApproved && status === 'APPROVED') {
        const waUrl = buildAffiliateApprovedWhatsAppUrl(updatedTarget);
        toast.success('Partner approved & saved!', {
          description: 'Send the approval message on WhatsApp now.',
          action: {
            label: 'Send WhatsApp',
            onClick: () => {
              window.open(waUrl, '_blank', 'noopener,noreferrer');
            },
          },
        });
      } else {
        toast.success('Partner updated!');
      }
      await load();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickApprove = async () => {
    if (!detail) {
      return;
    }
    setSaving(true);
    try {
      await affiliatesApi.update(detail.id, { status: 'APPROVED' });
      const waUrl = buildAffiliateApprovedWhatsAppUrl(detail);
      toast.success(`${detail.displayName} approved!`, {
        action: {
          label: 'Send WhatsApp',
          onClick: () => {
            window.open(waUrl, '_blank', 'noopener,noreferrer');
          },
        },
      });
      await load();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to approve partner.');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestNameChange = () => {
    if (!detail) {
      return;
    }
    const reason = window.prompt(
      `Optional reason for asking "${detail.displayName}" to change their store name:`,
      '',
    );
    if (reason === null) {
      return;
    }
    window.open(
      buildStoreNameChangeWhatsAppUrl(
        {
          ...detail,
          displayName: displayName.trim() || detail.displayName,
          slug: slug.trim() || detail.slug,
        },
        reason,
      ),
      '_blank',
      'noopener,noreferrer',
    );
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
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update payout.');
    }
  };

  const badgeClass = (st: string) => {
    switch (st) {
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

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-black/20 border-t-black dark:border-white/20 dark:border-t-white" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="p-6">
        <div className="glass-panel p-12 text-center text-sm text-black/50 dark:text-white/50">
          Affiliate not found.
        </div>
      </div>
    );
  }

  const shareUrl = getStorefrontAffiliateUrl(detail.slug);
  const currentTarget = {
    displayName: displayName.trim() || detail.displayName,
    slug: slug.trim() || detail.slug,
    commissionRate: Number(commissionRate) || detail.commissionRate,
    maxCommissionPerOrder: Number(maxCap) || detail.maxCommissionPerOrder,
    user: detail.user,
  };

  const statCards = [
    {
      name: 'Available Balance',
      value: `₹${detail.availableBalance.toLocaleString('en-IN')}`,
      icon: WalletIcon,
      subLabel: 'WITHDRAWABLE',
      dotColor: 'bg-emerald-400',
    },
    {
      name: 'Pending (7d)',
      value: `₹${detail.pendingBalance.toLocaleString('en-IN')}`,
      icon: ClockIcon,
      subLabel: 'HOLD PERIOD',
      dotColor: 'bg-amber-400',
    },
    {
      name: 'Total Earned',
      value: `₹${detail.totalEarned.toLocaleString('en-IN')}`,
      icon: CheckCircleIcon,
      subLabel: 'LIFETIME',
      dotColor: 'bg-indigo-400',
    },
    {
      name: 'Total Paid Out',
      value: `₹${detail.totalPaidOut.toLocaleString('en-IN')}`,
      icon: CheckIcon,
      subLabel: 'DISBURSED',
      dotColor: 'bg-sky-400',
    },
    {
      name: 'Visitors',
      value: (detail.analytics?.totalVisitors ?? 0).toLocaleString('en-IN'),
      icon: CheckCircleIcon,
      subLabel: 'UNIQUE',
      dotColor: 'bg-emerald-400',
    },
  ];

  return (
    <div className="scrollbar-hide flex min-h-0 flex-1 flex-col gap-6 overflow-auto p-3 pb-10 sm:p-4 md:p-6">
      {/* Header Panel */}
      <div className="glass-panel flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <Link
            href="/affiliates"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-black/10 text-black transition-colors hover:bg-black/5 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
          >
            <ArrowLeftIcon size={16} />
          </Link>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-white dark:border-white/10 dark:bg-zinc-900">
            {logoType === 'IMAGE' && logoImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoImageUrl}
                alt={displayName}
                className="h-full w-full object-contain p-1.5"
              />
            ) : (
              <span className="text-xs font-black text-black uppercase dark:text-white">
                {(logoText || displayName).slice(0, 2)}
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-xl font-black tracking-tight text-black uppercase sm:text-2xl dark:text-white">
                {detail.displayName}
              </h1>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badgeClass(detail.status)}`}
              >
                {detail.status}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-black/60 dark:text-white/60">
              {detail.user.name} • {detail.user.phone} • {detail.user.email}
            </p>
          </div>
        </div>

        {/* Actions: Approve, WhatsApp Approved, Request Name Change, Copy & Share */}
        <div className="flex flex-wrap items-center gap-2">
          {detail.status === 'PENDING' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleQuickApprove()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white uppercase shadow-sm transition-colors hover:bg-emerald-600 disabled:opacity-50"
            >
              <CheckIcon size={14} /> Approve
            </button>
          )}
          <a
            href={buildAffiliateApprovedWhatsAppUrl(currentTarget)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 px-3.5 py-2 text-xs font-bold text-[#128C7E] uppercase transition-colors hover:bg-[#25D366] hover:text-white dark:text-[#25D366]"
          >
            <WhatsAppIcon size={15} /> Send Approved
          </a>
          <button
            type="button"
            onClick={handleRequestNameChange}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-700 uppercase transition-colors hover:bg-amber-500 hover:text-white dark:text-amber-400"
          >
            <WhatsAppIcon size={15} /> Request Name Change
          </button>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(shareUrl);
              toast.success('Link copied!');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/10 px-3 py-2 text-xs font-bold text-black transition-colors hover:bg-black/5 dark:border-white/10 dark:text-white dark:hover:bg-white/10"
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
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-black px-3 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
          >
            <ShareIcon size={14} /> Share
          </button>
        </div>
      </div>

      {/* Balance Stat Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.name}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: i * 0.04 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-black via-[#0d0d10] to-[#1c1c24] px-4 py-3 text-white shadow-lg dark:border-black/10 dark:bg-white dark:from-white dark:via-[#fafafa] dark:to-[#f0f0f0] dark:text-black dark:shadow-sm"
          >
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              <card.icon className="absolute -right-2 -bottom-2 h-16 w-16 text-white/[0.04] dark:text-black/[0.04]" />
            </div>
            <div className="relative z-10 flex items-center justify-between">
              <dt className="text-[11px] font-bold tracking-wider text-white/70 uppercase dark:text-black/60">
                {card.name}
              </dt>
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/10 text-white dark:bg-black/5 dark:text-black">
                <card.icon className="h-3 w-3" />
              </div>
            </div>
            <div className="relative z-10 mt-2 flex items-baseline justify-between gap-2">
              <dd className="text-xl font-black tracking-tight text-white md:text-2xl dark:text-black">
                {card.value}
              </dd>
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${card.dotColor}`} />
                <span className="hidden text-[9px] font-bold tracking-widest text-white/40 uppercase sm:inline dark:text-black/40">
                  {card.subLabel}
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Edit Partner Settings */}
      <form onSubmit={(e) => void handleSave(e)} className="glass-panel space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4 dark:border-white/10">
          <div>
            <h2 className="text-sm font-black tracking-wider text-black uppercase dark:text-white">
              Partner Settings &amp; Branding
            </h2>
            <p className="mt-0.5 text-xs text-black/50 dark:text-white/50">
              Store URL: <span className="font-mono">{shareUrl}</span>
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="cursor-pointer rounded-xl bg-black px-5 py-2.5 text-xs font-black tracking-wider text-white uppercase shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Partner Store Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
              }}
              className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Link Slug (/a/slug)
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
              }}
              className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 font-mono text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as AffiliateStatus);
              }}
              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-black outline-none focus:border-black dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
            >
              <option value="PENDING">PENDING</option>
              <option value="APPROVED">APPROVED</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="REJECTED">REJECTED</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Partner Tier / Position
            </label>
            <select
              value={tier}
              onChange={(e) => {
                setTier(e.target.value);
              }}
              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-black outline-none focus:border-black dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
            >
              <option value="">AUTO (By Orders)</option>
              <option value="SILVER">SILVER</option>
              <option value="GOLD">GOLD</option>
              <option value="PLATINUM">PLATINUM</option>
              <option value="ELITE">ELITE</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Logo Type
            </label>
            <select
              value={logoType}
              onChange={(e) => {
                setLogoType(e.target.value as AffiliateLogoType);
              }}
              className="w-full rounded-xl border border-black/10 bg-white px-3.5 py-2.5 text-sm font-semibold text-black outline-none focus:border-black dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:focus:border-white"
            >
              <option value="TEXT">TEXT</option>
              <option value="IMAGE">IMAGE</option>
            </select>
          </div>
          {logoType === 'TEXT' ? (
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                Header Logo Text
              </label>
              <input
                type="text"
                value={logoText}
                onChange={(e) => {
                  setLogoText(e.target.value);
                }}
                className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
              />
            </div>
          ) : (
            <div className="space-y-3 md:col-span-2">
              <AdminLogoEditor
                displayName={displayName}
                slug={slug}
                uploadedUrl={logoImageUrl}
                onUploaded={(url) => {
                  setLogoImageUrl(url);
                  setLogoType('IMAGE');
                }}
              />
              <div>
                <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                  Header Logo Image URL (Manual Override)
                </label>
                <input
                  type="url"
                  value={logoImageUrl}
                  onChange={(e) => {
                    setLogoImageUrl(e.target.value);
                  }}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Commission Rate (%)
            </label>
            <input
              type="number"
              step="0.1"
              value={commissionRate}
              onChange={(e) => {
                setCommissionRate(e.target.value);
              }}
              className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              Max Commission / Order (₹)
            </label>
            <input
              type="number"
              value={maxCap}
              onChange={(e) => {
                setMaxCap(e.target.value);
              }}
              className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
              UPI ID
            </label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => {
                setUpiId(e.target.value);
              }}
              className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
            Admin Note (internal)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
            }}
            placeholder="Special partner terms, store name change notes, etc."
            className="w-full rounded-xl border border-black/10 bg-white/60 px-3.5 py-2.5 text-sm text-black outline-none focus:border-black dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:border-white"
          />
        </div>
      </form>

      {/* Orders under this affiliate */}
      <div className="glass-panel overflow-x-auto">
        <div className="border-b border-black/10 px-5 py-3.5 dark:border-white/10">
          <h2 className="text-sm font-black tracking-wider text-black uppercase dark:text-white">
            Orders Under This Partner ({detail.commissions.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 text-[10px] font-bold tracking-widest text-black/50 uppercase dark:border-white/10 dark:text-white/50">
            <tr>
              <th className="px-4 py-3.5">Order #</th>
              <th className="px-4 py-3.5">Buyer</th>
              <th className="px-4 py-3.5">Products</th>
              <th className="px-4 py-3.5">Order Amount</th>
              <th className="px-4 py-3.5">Commission</th>
              <th className="px-4 py-3.5">Order Status</th>
              <th className="px-4 py-3.5">Commission Status</th>
              <th className="px-4 py-3.5">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/5">
            {detail.commissions.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-xs text-black/50 dark:text-white/50"
                >
                  No orders attributed to this partner yet.
                </td>
              </tr>
            ) : (
              detail.commissions.map((c) => (
                <tr
                  key={c.id}
                  className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5 font-mono text-xs font-bold text-black dark:text-white">
                    {c.order.orderNumber}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-black dark:text-white">
                    {c.buyerNameSnapshot}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="space-y-1">
                      {c.order.items?.slice(0, 2).map((prod) => (
                        <div key={prod.id} className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="h-7 w-7 shrink-0 rounded object-cover"
                          />
                          <span className="line-clamp-1 max-w-[160px] text-[11px] text-black/80 dark:text-white/80">
                            {prod.name}
                          </span>
                        </div>
                      ))}
                      {c.order.items && c.order.items.length > 2 && (
                        <span className="text-[10px] text-black/45 dark:text-white/45">
                          +{c.order.items.length - 2} more
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs font-semibold text-black dark:text-white">
                    ₹{c.orderAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    ₹{c.commissionAmount.toLocaleString('en-IN')} ({c.commissionRate}%)
                  </td>
                  <td className="px-4 py-3.5 text-[11px] font-semibold text-black/70 dark:text-white/70">
                    {c.order.status}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badgeClass(c.status)}`}
                    >
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-black/60 dark:text-white/60">
                    {new Date(c.createdAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Payout Requests under this affiliate */}
      <div className="glass-panel overflow-x-auto">
        <div className="border-b border-black/10 px-5 py-3.5 dark:border-white/10">
          <h2 className="text-sm font-black tracking-wider text-black uppercase dark:text-white">
            Payout History ({detail.payoutRequests.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 text-[10px] font-bold tracking-widest text-black/50 uppercase dark:border-white/10 dark:text-white/50">
            <tr>
              <th className="px-4 py-3.5">Amount</th>
              <th className="px-4 py-3.5">UPI ID</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-4 py-3.5">UTR / Note</th>
              <th className="px-4 py-3.5">Requested</th>
              <th className="px-4 py-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/5 dark:divide-white/5">
            {detail.payoutRequests.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-xs text-black/50 dark:text-white/50"
                >
                  No payout requests yet.
                </td>
              </tr>
            ) : (
              detail.payoutRequests.map((p) => (
                <tr
                  key={p.id}
                  className="transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <td className="px-4 py-3.5 font-black text-black dark:text-white">
                    ₹{p.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-black dark:text-white">
                    {p.upiId}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${badgeClass(p.status)}`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-black/60 dark:text-white/60">
                    {p.utrReference || p.adminNote || '—'}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-black/60 dark:text-white/60">
                    {new Date(p.requestedAt).toLocaleDateString('en-IN')}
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
    </div>
  );
}
