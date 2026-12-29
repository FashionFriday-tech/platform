'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { ArrowRightIcon, ChevronUpIcon, CloseIcon, ShieldCheckIcon, TagIcon } from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import {
  getActiveAffiliate,
  subscribeActiveAffiliate,
} from '@/features/affiliates/utils/affiliate-storage';
import { fetcher } from '@/lib/api-client';
import { useCartStore } from '@/store/cart-store';

import { useCart } from '../hooks/use-cart';

export function OrderSummary() {
  const { totals, itemCount, hasItems, isMounted } = useCart();
  const appliedPromo = useCartStore((state) => state.promoCode);
  const promoDiscount = useCartStore((state) => state.promoDiscount);
  const setPromo = useCartStore((state) => state.setPromo);
  const clearPromo = useCartStore((state) => state.clearPromo);
  const [promoCode, setPromoCode] = useState(appliedPromo || '');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasActiveAffiliate, setHasActiveAffiliate] = useState(false);

  useEffect(() => {
    const sync = (partner: ReturnType<typeof getActiveAffiliate>) => {
      const active = Boolean(partner);
      setHasActiveAffiliate(active);
      if (active) {
        clearPromo();
        setPromoCode('');
      }
    };
    sync(getActiveAffiliate());
    return subscribeActiveAffiliate(sync);
  }, [clearPromo]);

  const subtotal = totals.subtotal;
  const standardDiscount = totals.discount;
  const shipping = totals.shipping;

  const effectivePromoDiscount = appliedPromo
    ? Math.min(promoDiscount, Math.max(0, subtotal - 1))
    : 0;
  const total = Math.max(0, subtotal - effectivePromoDiscount + shipping);

  const handleApplyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      return;
    }

    setIsApplyingPromo(true);
    try {
      const res = await fetcher<{
        valid: boolean;
        code: string;
        discountAmount: number;
      }>('/promos/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      });

      if (res?.valid) {
        setPromo(res.code, res.discountAmount);
        setPromoCode(res.code);
        toast.success(
          `Promo code ${res.code} applied (₹${res.discountAmount.toLocaleString('en-IN')} OFF)!`,
        );
      }
    } catch (err) {
      clearPromo();
      toast.error(err instanceof Error ? err.message : 'Invalid or expired promo code');
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const handleRemovePromo = () => {
    clearPromo();
    setPromoCode('');
    toast.info('Promo code removed');
  };

  if (!isMounted) {
    return <div className="bg-foreground/5 h-96 animate-pulse" />;
  }

  const renderSummaryCard = (isModal = false) => (
    <div
      className={`bg-background text-foreground border-border rounded-border border p-6 shadow-xl md:p-8 lg:p-8`}
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-foreground text-2xl font-medium tracking-tight">Summary</h2>
        <div className="flex items-center gap-3">
          <span className="border-border text-foreground rounded-sm -skew-x-[12deg] border px-3 py-1 text-[10px] font-black tracking-widest uppercase">
            <span className="block skew-x-[12deg]">
              {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
            </span>
          </span>
          {isModal && (
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
              }}
              className="text-foreground-muted hover:text-foreground border-border rounded-border flex h-8 w-8 -skew-x-[8deg] cursor-pointer items-center justify-center border transition-colors"
              aria-label="Close summary"
            >
              <span className="skew-x-[8deg]">
                <CloseIcon size={16} />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Breakdown */}
      <div className="space-y-5 text-[15px]">
        <div className="text-foreground-muted flex justify-between">
          <span className="font-medium">Subtotal</span>
          <span className="text-foreground font-semibold">₹{subtotal.toLocaleString()}</span>
        </div>

        {standardDiscount > 0 && (
          <div className="text-foreground flex items-center justify-between font-medium">
            <div className="flex flex-col">
              <span>Catalogue Savings</span>
              <span className="text-foreground-muted text-[10px] tracking-tighter uppercase">
                Instant Discount
              </span>
            </div>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              - ₹{standardDiscount.toLocaleString()}
            </span>
          </div>
        )}

        {appliedPromo && promoDiscount > 0 && (
          <div className="text-foreground flex items-center justify-between font-medium">
            <div className="flex flex-col">
              <span className="flex items-center gap-2">Promo Discount</span>
              <span className="text-foreground-muted text-[10px] tracking-tighter uppercase">
                Code: {appliedPromo}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                - ₹{promoDiscount.toLocaleString()}
              </span>
              <button
                type="button"
                onClick={handleRemovePromo}
                className="text-foreground-muted hover:text-foreground cursor-pointer text-xs underline"
              >
                Remove
              </button>
            </div>
          </div>
        )}

        <div className="text-foreground-muted flex justify-between">
          <span>Shipping</span>
          <span className="text-[11px] font-semibold tracking-widest text-emerald-600 uppercase dark:text-emerald-400">
            Free Delivery
          </span>
        </div>

        <div className="border-border mt-2 border-t pt-5">
          <div className="flex items-end justify-between">
            <div className="flex flex-col">
              <span className="text-foreground-muted text-[10px] font-bold tracking-[0.2em] uppercase">
                Total
              </span>
              <p className="text-foreground-subtle text-[10px] tracking-wide">
                Inclusive of all taxes
              </p>
            </div>
            <span className="text-foreground text-3xl font-bold tracking-tighter">
              ₹{total.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Promo Code Input - Disabled in Affiliate/Partner mode */}
      {hasActiveAffiliate ? (
        <div className="border-emerald-500/30 bg-emerald-500/10 mt-8 mb-8 rounded-2xl border px-4 py-3 text-center text-[11px] font-bold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
          Partner store active — promo codes are disabled
        </div>
      ) : (
        <div className="border-border rounded-border relative mt-8 mb-8 -skew-x-[12deg] overflow-hidden border bg-transparent shadow-xs">
          <div className="text-foreground-subtle pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 skew-x-[12deg]">
            <TagIcon size={16} />
          </div>
          <input
            type="text"
            value={promoCode}
            onChange={(e) => {
              setPromoCode(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                void handleApplyPromo();
              }
            }}
            placeholder="ENTER PROMO CODE"
            disabled={isApplyingPromo}
            className="text-foreground placeholder:text-foreground-subtle/50 w-full skew-x-[12deg] bg-transparent py-3.5 pr-24 pl-12 text-xs font-black tracking-widest uppercase focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => {
              void handleApplyPromo();
            }}
            disabled={!promoCode.trim() || isApplyingPromo}
            className="bg-foreground text-background rounded-sm absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer px-4 py-2 text-[10px] font-black tracking-widest uppercase transition-opacity hover:opacity-90 active:scale-95 disabled:opacity-50"
          >
            <span className="block skew-x-[12deg]">{isApplyingPromo ? '...' : 'Apply'}</span>
          </button>
        </div>
      )}

      {!isModal && (
        <>
          {/* Desktop Checkout Button */}
          {hasItems ? (
            <Link
              href="/checkout/review"
              className="bg-foreground text-background shadow-brand/10 group border-foreground rounded-border hidden w-full -skew-x-[12deg] cursor-pointer items-center justify-center gap-2.5 border py-4 font-black tracking-widest uppercase shadow-xl transition-all hover:opacity-95 active:scale-[0.98] lg:flex"
            >
              <span className="flex skew-x-[12deg] items-center gap-2 text-xs font-black tracking-widest uppercase">
                <ShieldCheckIcon size={16} className="text-emerald-400" />
                Checkout Now
                <ArrowRightIcon
                  size={16}
                  className="transition-transform group-hover:translate-x-1"
                />
              </span>
            </Link>
          ) : (
            <button
              disabled
              className="bg-foreground/20 text-foreground/40 hidden w-full -skew-x-[12deg] cursor-not-allowed items-center justify-center gap-2.5 py-4 font-black tracking-widest uppercase lg:flex"
            >
              <span className="skew-x-[12deg]">Your Bag is Empty</span>
            </button>
          )}
        </>
      )}

      {/* Trust Badge */}
      <div className="border-border text-foreground-muted mt-8 flex items-center justify-center gap-3 border-t pt-6 text-[10px] font-bold tracking-[0.2em] uppercase">
        <ShieldCheckIcon size={16} className="text-emerald-600 dark:text-emerald-400" />
        <span>Secure Checkout</span>
      </div>
    </div>
  );

  return (
    <section id="summary" className="w-full transition-colors">
      {/* Desktop Main Summary Card Only */}
      <div className="hidden lg:block">{renderSummaryCard(false)}</div>

      {/* Mobile Sticky Quick-Action Bar & Attached Summary Card Drawer */}
      {hasItems && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex w-full flex-col items-center lg:hidden">
          {/* Top Summary Button Tab - Fixed on Top, Smooth Curved Design for Soft Edge */}
          <div className="pointer-events-auto z-20 flex w-full justify-center">
            <button
              type="button"
              onClick={() => {
                setIsExpanded((prev) => !prev);
              }}
              className="relative -mb-px flex h-[34px] w-64 cursor-pointer items-center justify-center transition-all active:scale-98 sm:w-72"
              aria-label="Toggle Summary"
            >
              {/* Background SVG Tab: Smooth curved edges with compact height */}
              <svg
                viewBox="0 0 320 34"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {/* Theme-dependent Solid Fill */}
                <path
                  d="M 0 34 C 18 34 28 0 46 0 L 274 0 C 292 0 302 34 320 34 Z"
                  className="fill-background"
                />
                {/* Smooth Border Stroke (Top and curved sides) */}
                <path
                  d="M 0 34 C 18 34 28 0 46 0 L 274 0 C 292 0 302 34 320 34"
                  fill="none"
                  className="stroke-border"
                  strokeWidth="1.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>

              {/* Text & Icon Content */}
              <span className="text-foreground relative z-10 flex items-center justify-center gap-2">
                <span className="text-[10px] font-black tracking-[0.25em] uppercase">Summary</span>
                <motion.span
                  animate={{ rotate: isExpanded ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronUpIcon size={12} />
                </motion.span>
              </span>
            </button>
          </div>

          {/* Attached Summary Drawer - Same width (w-full), Flat Bottom, Separated with border */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: 'spring', damping: 26, stiffness: 280 }}
                className="pointer-events-auto w-full overflow-hidden"
              >
                <div className="w-full">
                  <div className="bg-background text-foreground border-border max-h-[70vh] w-full overflow-y-auto border-t border-b p-6 shadow-xl">
                    <div className="mx-auto max-w-lg space-y-5">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <h2 className="text-foreground text-2xl font-medium tracking-tight">
                          Summary
                        </h2>
                        <div className="flex items-center gap-3">
                          <span className="border-border text-foreground rounded-sm -skew-x-[12deg] border px-3 py-1 text-[10px] font-black tracking-widest uppercase">
                            <span className="block skew-x-[12deg]">
                              {itemCount} {itemCount === 1 ? 'Item' : 'Items'}
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setIsExpanded(false);
                            }}
                            className="text-foreground-muted hover:text-foreground border-border rounded-border flex h-8 w-8 -skew-x-[8deg] cursor-pointer items-center justify-center border transition-colors"
                            aria-label="Close summary"
                          >
                            <span className="skew-x-[8deg]">
                              <CloseIcon size={16} />
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Breakdown */}
                      <div className="space-y-4 text-[14px]">
                        <div className="text-foreground-muted flex justify-between">
                          <span className="font-medium">Subtotal</span>
                          <span className="text-foreground font-semibold">
                            ₹{subtotal.toLocaleString()}
                          </span>
                        </div>

                        {standardDiscount > 0 && (
                          <div className="text-foreground flex items-center justify-between font-medium">
                            <div className="flex flex-col">
                              <span>Catalogue Savings</span>
                              <span className="text-foreground-muted text-[10px] tracking-tighter uppercase">
                                Instant Discount
                              </span>
                            </div>
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              - ₹{standardDiscount.toLocaleString()}
                            </span>
                          </div>
                        )}

                        {appliedPromo && promoDiscount > 0 && (
                          <div className="text-foreground flex items-center justify-between font-medium">
                            <div className="flex flex-col">
                              <span className="flex items-center gap-2">Promo Discount</span>
                              <span className="text-foreground-muted text-[10px] tracking-tighter uppercase">
                                Code: {appliedPromo}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                - ₹{promoDiscount.toLocaleString()}
                              </span>
                              <button
                                type="button"
                                onClick={handleRemovePromo}
                                className="text-foreground-muted hover:text-foreground cursor-pointer text-xs underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="text-foreground-muted flex justify-between">
                          <span>Shipping</span>
                          <span className="text-[11px] font-semibold tracking-widest text-emerald-600 uppercase dark:text-emerald-400">
                            Free Delivery
                          </span>
                        </div>

                        <div className="border-border mt-2 border-t pt-4">
                          <div className="flex items-end justify-between">
                            <div className="flex flex-col">
                              <span className="text-foreground-muted text-[10px] font-bold tracking-[0.2em] uppercase">
                                Total
                              </span>
                              <p className="text-foreground-subtle text-[10px] tracking-wide">
                                Inclusive of all taxes
                              </p>
                            </div>
                            <span className="text-foreground text-3xl font-bold tracking-tighter">
                              ₹{total.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Promo Code Input - Sharp Crossed Style */}
                      <div className="border-border rounded-border relative mt-6 mb-6 -skew-x-[12deg] overflow-hidden border bg-transparent shadow-xs">
                        <div className="text-foreground-subtle pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 skew-x-[12deg]">
                          <TagIcon size={16} />
                        </div>
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => {
                            setPromoCode(e.target.value);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleApplyPromo();
                            }
                          }}
                          placeholder="ENTER PROMO CODE"
                          className="text-foreground placeholder:text-foreground-subtle/50 w-full skew-x-[12deg] bg-transparent py-3.5 pr-24 pl-12 text-xs font-black tracking-widest uppercase focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            handleApplyPromo();
                          }}
                          className="bg-foreground text-background absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-sm px-4 py-2 text-[10px] font-black tracking-widest uppercase transition-opacity hover:opacity-90 active:scale-95"
                        >
                          <span className="block skew-x-[12deg]">Apply</span>
                        </button>
                      </div>

                      {/* Trust Badge */}
                      <div className="border-border text-foreground-muted mt-6 flex items-center justify-center gap-3 border-t pt-4 text-[10px] font-bold tracking-[0.2em] uppercase">
                        <ShieldCheckIcon
                          size={16}
                          className="text-emerald-600 dark:text-emerald-400"
                        />
                        <span>Secure Checkout</span>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Bar Sitting Flush with Flat Bottom of Summary Drawer: Same width w-full, no shadow, theme-dependent */}
          <div className="border-border bg-background pointer-events-auto w-full border-t px-6 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
            <div className="mx-auto flex w-full max-w-lg items-center justify-between gap-4">
              <div className="flex shrink-0 flex-col pl-1">
                <span className="text-foreground-muted text-[10px] font-black tracking-widest uppercase">
                  Total
                </span>
                <span className="text-foreground text-2xl leading-none font-black">
                  ₹{total.toLocaleString()}
                </span>
              </div>

              {/* Checkout Button: Reduced height (h-[46px]), fixed matching width (w-[200px] sm:w-[220px]), theme-dependent colors, no shadow */}
              <Link
                href="/checkout/review"
                className="border-foreground bg-foreground text-background rounded-border flex h-[46px] w-[200px] -skew-x-[12deg] cursor-pointer items-center justify-center gap-2 overflow-hidden border transition-transform outline-none active:scale-95 sm:w-[220px]"
              >
                <span className="flex skew-x-[12deg] items-center gap-2 text-xs font-black tracking-widest whitespace-nowrap uppercase">
                  <ShieldCheckIcon size={15} className="text-emerald-500 dark:text-emerald-400" />
                  Checkout Now
                  <ArrowRightIcon size={15} />
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
