'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import {
  CheckCircleIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  PackageIcon,
  ShieldCheckIcon,
  TruckIcon,
  VerifiedIcon,
} from '@ff/ui';
import { motion } from 'motion/react';
import { toast } from 'sonner';

import { consumePendingPurchaseSnapshot, trackPurchase } from '@/lib/analytics/ga4';

const WhatsAppReviewsModal = dynamic(
  () => import('./whatsapp-reviews-modal').then((m) => m.WhatsAppReviewsModal),
  { ssr: false },
);

const SAFE_ID_REGEX = /^[A-Za-z0-9-_]{1,64}$/;

function parseSafeAmount(raw: string | null): number {
  if (!raw) {
    return 0;
  }
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function SuccessStep() {
  const searchParams = useSearchParams();
  const rawOrderNumber = searchParams.get('orderNumber')?.trim() || '';
  const rawOrderId = searchParams.get('orderId')?.trim() || '';
  const orderNumber = SAFE_ID_REGEX.test(rawOrderNumber) ? rawOrderNumber : '';
  const orderId = SAFE_ID_REGEX.test(rawOrderId) ? rawOrderId : '';
  const method = searchParams.get('method') === 'cod' ? 'cod' : 'prepay';
  const paid = parseSafeAmount(searchParams.get('paid'));
  const balance = parseSafeAmount(searchParams.get('balance'));
  const rawTotal = parseSafeAmount(searchParams.get('total'));
  const total = rawTotal > 0 ? rawTotal : paid + balance;

  const [copied, setCopied] = useState(false);
  const [showReviewsModal, setShowReviewsModal] = useState(false);

  const transactionId = orderNumber || orderId;
  useEffect(() => {
    if (!transactionId) {
      return;
    }
    const items = consumePendingPurchaseSnapshot(transactionId);
    trackPurchase({
      transactionId,
      value: total,
      items,
    });
  }, [transactionId, total]);

  const displayOrderRef = orderNumber ? `#${orderNumber}` : orderId ? `#${orderId}` : null;

  if (!displayOrderRef) {
    return (
      <div className="bg-background text-foreground flex min-h-screen items-center justify-center px-4 pt-20 pb-20">
        <div className="border-border bg-background-muted/20 rounded-border w-full max-w-md border p-8 text-center shadow-xl">
          <h1 className="text-foreground text-xl font-black tracking-tight uppercase">
            Order Details Not Found
          </h1>
          <p className="text-foreground-muted mt-2 text-xs leading-relaxed">
            If you recently placed an order, you can view its live status and tracking details in
            your Orders page.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/account/orders"
              className="bg-foreground text-background rounded-border flex h-11 -skew-x-[12deg] items-center justify-center text-xs font-black tracking-widest uppercase transition-opacity hover:opacity-90"
            >
              <span className="skew-x-[12deg]">View My Orders</span>
            </Link>
            <Link
              href="/products"
              className="border-border text-foreground hover:bg-foreground/5 rounded-border flex h-11 -skew-x-[12deg] items-center justify-center border text-xs font-black tracking-widest uppercase transition-colors"
            >
              <span className="skew-x-[12deg]">Continue Shopping</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleCopyOrderNumber = () => {
    if (!displayOrderRef) {
      return;
    }
    void navigator.clipboard.writeText(displayOrderRef.replace(/^#/, ''));
    setCopied(true);
    toast.success('Order ID copied!');
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <div className="bg-background text-foreground min-h-screen px-4 pt-20 pb-20 sm:px-6 lg:pt-24">
      <main className="mx-auto max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="border-border bg-background-muted/20 rounded-border overflow-hidden border p-6 shadow-xl sm:p-10"
        >
          {/* Success Header */}
          <div className="flex flex-col items-center text-center">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.1 }}
              className="rounded-border mb-5 flex h-16 w-16 items-center justify-center bg-emerald-500 text-white shadow-lg shadow-emerald-500/25"
            >
              <CheckCircleIcon size={34} />
            </motion.div>

            <span className="mb-2 inline-flex items-center gap-1.5 bg-emerald-500/10 px-3 py-1 text-[10px] font-black tracking-[0.2em] text-emerald-600 uppercase dark:text-emerald-400">
              <VerifiedIcon size={13} />
              Payment Verified
            </span>

            <h1 className="text-foreground mt-1 text-2xl font-black tracking-tight uppercase sm:text-4xl">
              Order Confirmed!
            </h1>

            <p className="text-foreground-muted mt-2 max-w-md text-xs leading-relaxed sm:text-sm">
              Thank you for shopping with Fashion Friday. Your order has been received and is now
              being processed.
            </p>

            {displayOrderRef && (
              <div className="border-border bg-background rounded-border mt-5 inline-flex items-center gap-2.5 border px-4 py-2">
                <span className="text-foreground-muted text-[10px] font-bold tracking-widest uppercase">
                  Order ID
                </span>
                <span className="text-foreground font-mono text-sm font-black">
                  {displayOrderRef}
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderNumber}
                  aria-label="Copy Order ID"
                  className="text-foreground-muted hover:text-foreground cursor-pointer p-1 transition-colors"
                >
                  {copied ? (
                    <CheckIcon size={14} className="text-emerald-500" />
                  ) : (
                    <CopyIcon size={14} />
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Payment Summary */}
          {(paid > 0 || total > 0) && (
            <div className="border-border bg-background rounded-border mt-7 border p-5">
              <p className="text-foreground-muted mb-3 text-[10px] font-black tracking-[0.2em] uppercase">
                Payment Summary
              </p>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-foreground-muted font-medium">Payment Method</span>
                  <span className="text-foreground font-bold">
                    {method === 'cod'
                      ? 'Cash on Delivery (Advance Paid)'
                      : 'Online / UPI (Paid in Full)'}
                  </span>
                </div>

                {paid > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted font-medium">Amount Paid Now</span>
                    <span className="font-black text-emerald-600 dark:text-emerald-400">
                      ₹{paid.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {method === 'cod' && balance > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-foreground-muted font-medium">
                      Balance Due on Delivery
                    </span>
                    <span className="font-bold text-orange-600 dark:text-orange-400">
                      ₹{balance.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {total > 0 && (
                  <div className="border-border flex items-center justify-between border-t pt-2.5">
                    <span className="text-foreground font-bold">Order Total</span>
                    <span className="text-foreground text-sm font-black">
                      ₹{total.toLocaleString('en-IN')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* What Happens Next */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="border-border bg-background border p-4">
              <ShieldCheckIcon size={18} className="mb-2 text-emerald-500" />
              <p className="text-foreground text-xs font-bold">1. Quality Check</p>
              <p className="text-foreground-muted mt-1 text-[11px] leading-snug">
                Stock and quality are verified before packing.
              </p>
            </div>
            <div className="border-border bg-background border p-4">
              <PackageIcon size={18} className="mb-2 text-emerald-500" />
              <p className="text-foreground text-xs font-bold">2. WhatsApp Updates</p>
              <p className="text-foreground-muted mt-1 text-[11px] leading-snug">
                You&apos;ll get dispatch and tracking updates on WhatsApp.
              </p>
            </div>
            <div className="border-border bg-background border p-4">
              <TruckIcon size={18} className="mb-2 text-emerald-500" />
              <p className="text-foreground text-xs font-bold">3. Tracked Delivery</p>
              <p className="text-foreground-muted mt-1 text-[11px] leading-snug">
                Fast pan-India courier delivery to your doorstep.
              </p>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <div className="group relative flex-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
              />
              <Link
                href="/account/orders"
                className="relative z-10 flex h-12 w-full -skew-x-[12deg] items-center justify-center gap-2 border border-zinc-800 bg-black px-6 text-xs font-black tracking-[0.18em] text-white uppercase transition-all hover:border-zinc-600 active:scale-95 dark:border-zinc-300 dark:bg-white dark:text-black"
              >
                <span className="flex skew-x-[12deg] items-center gap-2">
                  View My Orders
                  <ChevronRightIcon size={15} />
                </span>
              </Link>
            </div>

            <div className="group relative flex-1">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
              />
              <Link
                href="/products"
                className="relative z-10 flex h-12 w-full -skew-x-[12deg] items-center justify-center border border-zinc-800 bg-white px-6 text-xs font-black tracking-[0.18em] text-black uppercase transition-all hover:bg-zinc-100 active:scale-95 dark:border-zinc-300 dark:bg-black dark:text-white dark:hover:bg-zinc-900"
              >
                <span className="skew-x-[12deg]">Continue Shopping</span>
              </Link>
            </div>
          </div>

          {/* Optional Reviews Link */}
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => {
                setShowReviewsModal(true);
              }}
              className="cursor-pointer text-xs font-bold text-emerald-600 underline underline-offset-4 transition-opacity hover:opacity-80 dark:text-emerald-400"
            >
              See Verified Customer Delivery Proofs →
            </button>
          </div>
        </motion.div>
      </main>

      <WhatsAppReviewsModal
        isOpen={showReviewsModal}
        onClose={() => {
          setShowReviewsModal(false);
        }}
      />
    </div>
  );
}
