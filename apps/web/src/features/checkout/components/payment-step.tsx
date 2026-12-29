'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';

import {
  AlertCircleIcon,
  ChevronUpIcon,
  CloseIcon,
  LockIcon,
  RefreshCcwIcon,
  ShieldCheckIcon,
  StarIcon,
  TruckIcon,
  VerifiedIcon,
  ZapIcon,
} from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import { getActiveAffiliateSlug } from '@/features/affiliates/utils/affiliate-storage';
import {
  cancelPendingOrderAction,
  createOrderAction,
  verifyPaymentAction,
} from '@/features/orders/services/orders.actions';
import { cartItemToGa4Item, savePendingPurchaseSnapshot } from '@/lib/analytics/ga4';
import { api } from '@/lib/api-client';
import { loadRazorpayScript } from '@/lib/load-razorpay';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';

import { useCheckoutPayment } from '../hooks/use-checkout-payment';
import { CheckoutProgress } from './checkout-progress';
import { CheckoutWhatsAppHelp } from './checkout-whatsapp-help';

const WhatsAppReviewsModal = dynamic(
  () => import('./whatsapp-reviews-modal').then((m) => m.WhatsAppReviewsModal),
  { ssr: false },
);

export function PaymentStep() {
  const {
    paymentMethod,
    setPaymentMethod,
    isExpanded,
    setIsExpanded,
    showInfo,
    setShowInfo,
    shippingAddress,
    baseTotal,
    rawTotal,
    promoCode,
    promoDiscount,
    payableAmount,
    balanceDue,
    totalAmount,
    isCodEligible,
    cartItems,
    isBuyNowMode,
    buyNowItem,
  } = useCheckoutPayment();
  const router = useRouter();
  const [isPlacing, setIsPlacing] = React.useState(false);
  const [paymentError, setPaymentError] = React.useState<string | null>(null);
  const [showReviewsModal, setShowReviewsModal] = React.useState(false);

  const clearCart = useCartStore((state) => state.clearCart);
  const removeItemByProduct = useCartStore((state) => state.removeItemByProduct);
  const setBuyNowItem = useCartStore((state) => state.setBuyNowItem);
  const user = useAuthStore((state) => state.user);

  const handlePlaceOrder = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    console.log('[PaymentStep] ---------------- ORDER PROCESS STARTED ----------------');
    console.log(
      '[PaymentStep] Step 1: User state:',
      user ? { id: user.id, phone: user.phone } : 'UNAUTHENTICATED',
    );
    console.log('[PaymentStep] Step 1: Cart Items:', cartItems);
    console.log('[PaymentStep] Step 1: Selected Payment Method:', paymentMethod);
    console.log(
      '[PaymentStep] Step 1: Base Total:',
      baseTotal,
      'Payable Now:',
      payableAmount,
      'Balance Due:',
      balanceDue,
      'Total Order:',
      totalAmount,
    );

    if (!user) {
      console.warn('[PaymentStep] Blocked: User not authenticated. Redirecting to login.');
      toast.error('Please sign in to complete your order.');
      router.push('/login?redirect=/checkout/payment');
      return;
    }

    if (!cartItems || cartItems.length === 0) {
      console.warn('[PaymentStep] Blocked: Cart is empty.');
      toast.error('Your cart is empty. Please add items before placing an order.');
      router.push('/checkout/cart');
      return;
    }

    if (!shippingAddress) {
      console.warn('[PaymentStep] Blocked: No delivery address found.');
      toast.error('Please add or confirm your delivery address before placing an order.');
      router.push('/checkout/review');
      return;
    }

    try {
      setPaymentError(null);
      setIsPlacing(true);

      const recipientName = (
        shippingAddress.recipientName ||
        (shippingAddress as any).fullName ||
        user.name ||
        'Valued Customer'
      ).trim();
      const rawPhone =
        shippingAddress.primaryPhone || (shippingAddress as any).phoneNumber || user.phone || '';
      const primaryPhone = rawPhone.replace(/\D/g, '').slice(-10);
      const rawAlt = shippingAddress.altPhone || (shippingAddress as any).altPhoneNumber || '';
      const altPhone = rawAlt ? String(rawAlt).replace(/\D/g, '').slice(-10) : null;
      const street = (
        shippingAddress.area ||
        (shippingAddress as any).street ||
        shippingAddress.building ||
        'Address'
      ).trim();
      const city = (shippingAddress.city || '').trim();
      const pincode = (shippingAddress.pincode || '').replace(/\D/g, '').slice(0, 6);

      const shippingPayload = {
        id: shippingAddress.id,
        fullName: recipientName,
        phoneNumber: primaryPhone,
        altPhoneNumber: altPhone,
        building: shippingAddress.building?.trim() || null,
        street,
        city,
        district: shippingAddress.district?.trim() || '',
        state: shippingAddress.state?.trim() || '',
        pincode,
        landmark: shippingAddress.landmark?.trim() || null,
      };

      // Initiate order on server (Both COD and PREPAY initiate via Razorpay)
      // COD collects ₹200 advance deposit online; Prepay collects 100% online
      console.log(
        `[PaymentStep] Step 2: Initiating ${paymentMethod.toUpperCase()} order on server...`,
      );
      const isCod = paymentMethod === 'cod';
      const localToken = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

      const activeAffiliateSlug = getActiveAffiliateSlug();
      const orderPayload = {
        paymentMethod: isCod ? ('COD' as const) : ('RAZORPAY' as const),
        addressId: shippingAddress.id,
        shippingAddress: shippingPayload,
        affiliateSlug: activeAffiliateSlug || undefined,
        promoCode: activeAffiliateSlug ? undefined : useCartStore.getState().promoCode || undefined,
        items:
          isBuyNowMode && buyNowItem
            ? [
                {
                  productId: buyNowItem.productId,
                  size: buyNowItem.size,
                  color: buyNowItem.color,
                  quantity: buyNowItem.quantity || 1,
                },
              ]
            : undefined,
      };

      let initRes: any;
      try {
        initRes = await createOrderAction({
          ...orderPayload,
          token: localToken || undefined,
        });
      } catch (actionErr: any) {
        console.warn(
          '[PaymentStep] Server action createOrderAction failed, attempting client fallback:',
          actionErr,
        );
      }

      // If Server Action was rejected or unauthorized, attempt resilient client-side api.post with auto-refresh
      if (!initRes?.success) {
        console.log('[PaymentStep] Attempting order creation via client api.post fallback...');
        try {
          const clientResult = await api.post<any>('/orders', orderPayload);
          initRes = {
            success: true,
            ...clientResult,
          };
        } catch (clientErr: any) {
          console.error('[PaymentStep] Both createOrderAction and api.post failed:', clientErr);
          const errorMsg =
            clientErr?.message || initRes?.error || 'Failed to initiate payment session';
          if (
            errorMsg.toLowerCase().includes('unauthorized') ||
            errorMsg.includes('401') ||
            errorMsg.toLowerCase().includes('authentication required')
          ) {
            toast.error('Your session has expired. Please sign in to complete your order.');
            router.push('/login?redirect=/checkout/payment');
            return;
          }
          throw new Error(errorMsg);
        }
      }

      console.log('[PaymentStep] Step 3: Server session created:', initRes);

      if (!initRes?.success || initRes.error) {
        throw new Error(initRes?.error || 'Failed to initiate payment session from server');
      }

      const rzpData = initRes?.razorpay;
      const order = initRes?.order;

      if (!rzpData || !order) {
        throw new Error('Failed to initiate payment session from server');
      }

      const advancePaid = initRes?.advanceAmount || (isCod ? 200 : order.finalAmount);
      const balanceDue =
        initRes?.balanceDue ?? Math.max(0, Number(order.finalAmount) - Number(advancePaid));

      const keyId = rzpData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;

      if (!keyId) {
        setIsPlacing(false);
        throw new Error('Online payment gateway configuration is missing. Please contact support.');
      }

      // Load official Razorpay Checkout SDK
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setIsPlacing(false);
        throw new Error(
          'Unable to load payment gateway SDK. Please check your internet connection.',
        );
      }

      const options = {
        key: keyId,
        amount: rzpData.amount,
        currency: rzpData.currency || 'INR',
        name: 'Fashion Friday',
        description: isCod
          ? `COD Advance Deposit (₹${advancePaid}) - Order #${order.orderNumber}`
          : `Order #${order.orderNumber}`,
        order_id: rzpData.orderId,
        prefill: {
          name: user.name || '',
          contact: user.phone || '',
        },
        theme: {
          color: '#000000',
        },
        modal: {
          ondismiss: async () => {
            setIsPlacing(false);
            setPaymentError(
              'Payment window was closed before completion. Your items are still saved—you can retry or chat with us on WhatsApp.',
            );
            toast.info(
              'Payment was cancelled. Your order has not been placed and your items remain in your cart.',
            );
            try {
              const activeToken =
                typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
              await cancelPendingOrderAction(order.id, activeToken || undefined);
            } catch (dismissErr) {
              console.warn('[PaymentStep] Cancel pending order notice:', dismissErr);
            }
          },
        },
        handler: async (response: any) => {
          console.log('[PaymentStep] Step 4: Razorpay payment response received:', response);
          try {
            setIsPlacing(true);
            const activeToken =
              typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

            const verifyPayload = {
              orderId: order.id,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            };

            let verifyRes: any;
            try {
              verifyRes = await verifyPaymentAction({
                ...verifyPayload,
                token: activeToken || undefined,
              });
            } catch (vErr) {
              console.warn(
                '[PaymentStep] Server verifyPaymentAction failed, trying api.post fallback:',
                vErr,
              );
            }

            if (!verifyRes?.success) {
              const clientVerify = await api.post<any>('/orders/verify-payment', verifyPayload);
              verifyRes = { success: true, ...clientVerify };
            }

            if (!verifyRes?.success || verifyRes.error) {
              throw new Error(verifyRes?.error || 'Payment verification failed');
            }
            console.log('[PaymentStep] Step 5: Verified! Clearing cart and redirecting...');
            if (isBuyNowMode && buyNowItem) {
              await removeItemByProduct(buyNowItem.productId, buyNowItem.size, true);
              setBuyNowItem(null);
              if (typeof window !== 'undefined') {
                sessionStorage.removeItem('ff_buy_now_item');
              }
            } else {
              await clearCart(true);
            }
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem('checkout_shipping_address');
            }
            if (isCod) {
              toast.success(
                `₹${advancePaid} Advance Paid! COD Order placed successfully. Balance of ₹${balanceDue} payable on delivery.`,
              );
            } else {
              toast.success('Payment verified! Your order has been placed.');
            }
            const transactionId = String(order.orderNumber || order.id || '');
            const finalTotal = Number(order.finalAmount ?? totalAmount ?? 0);
            savePendingPurchaseSnapshot(
              transactionId,
              cartItems.map(cartItemToGa4Item),
              finalTotal,
            );
            const successParams = new URLSearchParams({
              orderId: String(order.id || ''),
              orderNumber: String(order.orderNumber || ''),
              method: isCod ? 'cod' : 'prepay',
              paid: String(advancePaid ?? 0),
              balance: String(balanceDue ?? 0),
              total: String(order.finalAmount ?? totalAmount ?? 0),
            });
            router.replace(`/checkout/success?${successParams.toString()}`);
          } catch (verifyErr: any) {
            console.error('[PaymentStep] Payment verification error:', verifyErr);
            const msg = verifyErr.message || 'Payment verification failed. Please contact support.';
            setPaymentError(msg);
            toast.error(msg);
          } finally {
            setIsPlacing(false);
          }
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', async (resp: any) => {
        console.error('[PaymentStep] Payment failed:', resp.error);
        const errMsg = resp.error?.description || 'Payment was unsuccessful. Please try again.';
        setPaymentError(errMsg);
        toast.error(errMsg);
        setIsPlacing(false);
        try {
          const activeToken =
            typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
          await cancelPendingOrderAction(order.id, activeToken || undefined);
        } catch (failErr) {
          console.warn('[PaymentStep] Cancel pending order notice:', failErr);
        }
      });

      rzp.open();
    } catch (err: any) {
      console.error('[PaymentStep] ERROR: Order placement failed:', err);
      const errMsg = err.message || 'Failed to place order. Please try again.';
      setPaymentError(errMsg);
      toast.error(errMsg);
      setIsPlacing(false);
    } finally {
      console.log('[PaymentStep] ---------------- ORDER PROCESS FINISHED ----------------');
    }
  };

  return (
    <div className="bg-background text-foreground px-4 pt-[68px] pb-32 transition-colors duration-300 md:px-6 lg:pt-[124px] lg:pb-28">
      <CheckoutProgress currentStage={3} />

      <main className="mx-auto max-w-3xl pt-1 sm:pt-2">
        <div className="space-y-5">
          {/* Header Section */}
          <div className="flex items-end justify-between gap-3">
            <div>
              <h1 className="text-foreground text-lg font-black tracking-tight uppercase italic sm:text-xl">
                Choose Payment Method
              </h1>
              <p className="text-foreground-muted mt-0.5 text-xs">
                Encrypted checkout powered by Razorpay
              </p>
            </div>
            <span className="border-border/80 bg-background-muted/40 text-foreground-muted inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase">
              <LockIcon size={12} className="text-emerald-600 dark:text-emerald-400" />
              SSL Secure
            </span>
          </div>

          {/* Payment Error / Dismiss Recovery Banner */}
          {paymentError && (
            <div className="space-y-3 border border-red-500/30 bg-red-500/5 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <AlertCircleIcon size={18} className="mt-0.5 shrink-0 text-red-500" />
                  <div>
                    <p className="text-xs font-bold text-red-600 dark:text-red-400">
                      Payment could not be completed
                    </p>
                    <p className="text-foreground-muted mt-0.5 text-xs leading-relaxed">
                      {paymentError}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPlacing}
                  onClick={handlePlaceOrder}
                  className="bg-foreground text-background shrink-0 -skew-x-[12deg] cursor-pointer rounded-sm px-4 py-1.5 text-[11px] font-bold uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <span className="block skew-x-[12deg]">Retry</span>
                </button>
              </div>
              <CheckoutWhatsAppHelp
                step="payment"
                items={cartItems}
                totalAmount={payableAmount}
                paymentMethod={paymentMethod}
                errorMessage={paymentError}
                variant="error"
              />
            </div>
          )}

          {/* Clean Radio-Style Payment Options */}
          <div className="space-y-3">
            {/* PRE-PAY CARD (Recommended) */}
            <button
              type="button"
              onClick={() => {
                setPaymentMethod('prepay');
              }}
              className={`group rounded-border relative flex w-full cursor-pointer items-center justify-between gap-4 border p-4 text-left transition-all sm:p-5 ${
                paymentMethod === 'prepay'
                  ? 'border-foreground bg-foreground text-background shadow-lg'
                  : 'border-border bg-background hover:border-foreground/40'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3.5">
                {/* Radio indicator */}
                <span
                  className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    paymentMethod === 'prepay'
                      ? 'border-background bg-background'
                      : 'border-foreground/40'
                  }`}
                >
                  {paymentMethod === 'prepay' && (
                    <span className="bg-foreground h-2 w-2 rounded-full" />
                  )}
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black tracking-tight uppercase">
                      UPI / Online Payment
                    </h3>
                    <span
                      className={`rounded-sm px-2 py-0.5 text-[9px] font-black tracking-wider uppercase ${
                        paymentMethod === 'prepay'
                          ? 'bg-emerald-400 text-black'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      Save ₹200 · Free Shipping
                    </span>
                  </div>
                  <p
                    className={`mt-1 text-[11px] font-medium ${
                      paymentMethod === 'prepay' ? 'opacity-80' : 'text-foreground-muted'
                    }`}
                  >
                    GPay · PhonePe · Paytm · UPI QR · Cards · Netbanking
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-base font-black tracking-tight sm:text-lg">
                  ₹{baseTotal.toLocaleString('en-IN')}
                </p>
                <p
                  className={`text-[10px] font-bold uppercase ${
                    paymentMethod === 'prepay'
                      ? 'text-emerald-300'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  Priority Ship
                </p>
              </div>
            </button>

            {/* COD CARD */}
            <button
              type="button"
              disabled={!isCodEligible}
              onClick={() => {
                if (!isCodEligible) {
                  toast.info('Cash on Delivery unavailable', {
                    description:
                      'One or more items in your cart require online payment (Prepaid Only).',
                  });
                  return;
                }
                setPaymentMethod('cod');
              }}
              className={`group rounded-border relative flex w-full items-center justify-between gap-4 border p-4 text-left transition-all sm:p-5 ${
                !isCodEligible
                  ? 'border-border/60 bg-background-muted/40 cursor-not-allowed border-dashed opacity-55'
                  : paymentMethod === 'cod'
                    ? 'border-foreground bg-foreground text-background cursor-pointer shadow-lg'
                    : 'border-border bg-background hover:border-foreground/40 cursor-pointer'
              }`}
            >
              <div className="flex min-w-0 items-start gap-3.5">
                {/* Radio indicator */}
                <span
                  className={`mt-1 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    paymentMethod === 'cod' && isCodEligible
                      ? 'border-background bg-background'
                      : 'border-foreground/40'
                  }`}
                >
                  {paymentMethod === 'cod' && isCodEligible && (
                    <span className="bg-foreground h-2 w-2 rounded-full" />
                  )}
                </span>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-black tracking-tight uppercase">
                      Cash on Delivery
                    </h3>
                    {!isCodEligible && (
                      <span className="rounded-sm bg-amber-500/15 px-2 py-0.5 text-[9px] font-black text-amber-700 uppercase dark:text-amber-400">
                        Prepaid Only
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-[11px] font-medium ${
                      paymentMethod === 'cod' && isCodEligible
                        ? 'opacity-80'
                        : 'text-foreground-muted'
                    }`}
                  >
                    {!isCodEligible
                      ? 'Not eligible for prepaid-only items in your bag'
                      : `Pay ₹200 COD handling fee now · ₹${baseTotal.toLocaleString('en-IN')} on delivery`}
                  </p>
                </div>
              </div>

              {isCodEligible && (
                <div className="shrink-0 text-right">
                  <p className="text-base font-black tracking-tight sm:text-lg">₹200</p>
                  <p className="text-[10px] font-semibold uppercase opacity-65">Due now</p>
                </div>
              )}
            </button>
          </div>

          {/* Concise Contextual Summary Note */}
          <AnimatePresence mode="wait">
            {paymentMethod === 'cod' ? (
              <motion.div
                key="cod-note"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-border flex items-start gap-3 border border-amber-500/30 bg-amber-500/5 px-4 py-3"
              >
                <TruckIcon size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <p className="text-foreground-muted text-xs leading-relaxed">
                  The <strong className="text-foreground">₹200</strong> fee covers COD courier
                  handling (not deducted from product price). Pay{' '}
                  <strong className="text-foreground">₹{balanceDue.toLocaleString('en-IN')}</strong>{' '}
                  at delivery.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('prepay');
                    }}
                    className="cursor-pointer font-bold text-emerald-600 underline underline-offset-2 dark:text-emerald-400"
                  >
                    Switch to UPI &amp; save ₹200
                  </button>
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="prepay-note"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="rounded-border flex items-center gap-3 border border-emerald-500/25 bg-emerald-500/5 px-4 py-3"
              >
                <ZapIcon
                  size={16}
                  className="shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <p className="text-foreground-muted text-xs">
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    Free Express Shipping
                  </strong>{' '}
                  &amp; priority dispatch unlocked. Auto-refund if a payment ever fails.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Compact Trust & Security Section */}
          <div className="border-border bg-background-muted/20 rounded-border border p-4 sm:p-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheckIcon
                  size={17}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <div>
                  <p className="text-foreground text-xs font-bold">Money Protected</p>
                  <p className="text-foreground-muted text-[11px] leading-snug">
                    100% auto-refund if payment fails.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <VerifiedIcon
                  size={17}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <div>
                  <p className="text-foreground text-xs font-bold">Quality Checked</p>
                  <p className="text-foreground-muted text-[11px] leading-snug">
                    Inspected before every dispatch.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <RefreshCcwIcon
                  size={16}
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <div>
                  <p className="text-foreground text-xs font-bold">Easy Issue Resolution</p>
                  <p className="text-foreground-muted text-[11px] leading-snug">
                    Damaged or wrong items covered.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-border/60 mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-sm bg-amber-500/15 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-400">
                  4.9 <StarIcon size={10} className="fill-amber-500 text-amber-500" />
                </span>
                <span className="text-foreground text-xs font-bold">
                  1,000+ Verified Orders
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowReviewsModal(true);
                }}
                className="cursor-pointer text-xs font-bold text-emerald-600 underline underline-offset-4 transition-colors hover:text-emerald-500 dark:text-emerald-400"
              >
                View Delivery Proofs →
              </button>
            </div>
          </div>

          {/* WhatsApp Assistance (Inline, non-blocking) */}
          {!paymentError && (
            <CheckoutWhatsAppHelp
              step="payment"
              items={cartItems}
              totalAmount={payableAmount}
              paymentMethod={paymentMethod}
            />
          )}
        </div>
      </main>

      {/* STICKY FOOTER */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex flex-col items-center">
        <div className="border-border/40 bg-background/95 w-full overflow-hidden border-t pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_20px_rgba(0,0,0,0.2)] backdrop-blur-2xl">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="text-foreground-subtle space-y-2.5 px-1 py-3 text-[11px] font-bold tracking-wider uppercase"
                >
                  <div className="flex justify-between">
                    <span>Order Subtotal</span>
                    <span className="text-foreground font-black">
                      ₹{rawTotal.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {promoCode && promoDiscount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Promo ({promoCode})</span>
                      <span>-₹{promoDiscount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {paymentMethod === 'cod' ? (
                    <>
                      <div className="flex justify-between text-amber-600 dark:text-amber-400">
                        <span>COD Handling Fee (Due Now)</span>
                        <span>₹{payableAmount.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between opacity-75">
                        <span>Payable on Delivery</span>
                        <span>₹{balanceDue.toLocaleString('en-IN')}</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Shipping</span>
                      <span>FREE</span>
                    </div>
                  )}
                  <div className="bg-border h-px w-full" />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex w-full items-center justify-between gap-3 pt-1.5">
              <button
                type="button"
                className="flex cursor-pointer flex-col px-1 text-left"
                onClick={() => {
                  setIsExpanded(!isExpanded);
                }}
              >
                <p className="text-foreground-muted mb-0.5 flex items-center gap-1.5 text-[9px] font-black tracking-widest text-nowrap uppercase">
                  {paymentMethod === 'cod' ? 'COD Fee (Now)' : 'Payable Now'}
                  <span
                    className={`inline-block transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                  >
                    <ChevronUpIcon size={10} />
                  </span>
                </p>
                <p className="text-foreground text-2xl leading-tight font-black italic">
                  ₹{payableAmount.toLocaleString('en-IN')}
                </p>
              </button>

              <div className="group relative max-w-xs flex-1">
                <span
                  aria-hidden="true"
                  className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                />
                <button
                  type="button"
                  disabled={isPlacing}
                  onClick={handlePlaceOrder}
                  className="rounded-border relative z-10 flex h-12 w-full -skew-x-[12deg] cursor-pointer items-center justify-center gap-2 overflow-hidden border border-zinc-800 bg-black px-5 text-white shadow-lg transition-transform outline-none active:scale-95 disabled:opacity-50 dark:border-zinc-300 dark:bg-white dark:text-black"
                >
                  <span className="flex skew-x-[12deg] items-center gap-2 text-xs font-black tracking-[0.16em] whitespace-nowrap uppercase">
                    {!isPlacing && <LockIcon size={13} />}
                    {isPlacing
                      ? 'Opening...'
                      : paymentMethod === 'cod'
                        ? 'Place COD Order'
                        : `Pay ₹${payableAmount.toLocaleString('en-IN')}`}
                  </span>
                </button>
              </div>
            </div>
            <p className="text-foreground-muted mt-1.5 text-center text-[10px]">
              100% secure payment via Razorpay · Instant order confirmation
            </p>
          </div>
        </div>
      </div>

      {/* Policy Modal Overlay */}
      <AnimatePresence>
        {showInfo && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowInfo(false);
              }}
              className="bg-background/30 fixed inset-0 z-[60] backdrop-blur-md"
            />
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="bg-background border-border rounded-border fixed top-1/2 left-1/2 z-[70] w-full max-w-sm -translate-x-1/2 -translate-y-1/2 border p-8 shadow-2xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-xl font-black tracking-tighter uppercase italic">
                  Payments Info
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowInfo(false);
                  }}
                  className="bg-background-muted border-border rounded-border flex h-8 w-8 -skew-x-[12deg] cursor-pointer items-center justify-center border p-2 transition-colors hover:opacity-80"
                  aria-label="Close payment info"
                >
                  <span className="skew-x-[12deg]">
                    <CloseIcon size={16} />
                  </span>
                </button>
              </div>
              <div className="text-foreground-muted space-y-6 text-[9px] leading-loose font-bold tracking-widest uppercase">
                <p>
                  <span className="font-black text-emerald-500">UPI / Online:</span> Enjoy 100% Free
                  Shipping and priority processing. Pay securely via Google Pay, PhonePe, Paytm, or
                  UPI QR.
                </p>
                <p>
                  <span className="font-black text-orange-500">COD (Cash on Delivery):</span>{' '}
                  Requires an extra ₹200 non-refundable COD shipping charge online now (not included
                  in product price). The full product amount is payable on doorstep delivery.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      {/* Verified WhatsApp Customer Reviews Popup */}
      <WhatsAppReviewsModal
        isOpen={showReviewsModal}
        onClose={() => {
          setShowReviewsModal(false);
        }}
      />
    </div>
  );
}
