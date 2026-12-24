'use client';

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

import { fetchUserAddressesAction } from '@/features/addresses/services/addresses.actions';
import { type CartItem, useCart } from '@/features/cart';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';

import { type AddressDetails } from '../types';

export function useCheckoutPayment() {
  const [paymentMethod, setPaymentMethod] = useState<'prepay' | 'cod'>('prepay');
  const [isExpanded, setIsExpanded] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [shippingAddress, setShippingAddress] = useState<AddressDetails | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('checkout_shipping_address');
        if (stored) {
          return JSON.parse(stored) as AddressDetails;
        }
      } catch {
        // ignore
      }
    }
    return null;
  });
  const [isLoadingAddress, setIsLoadingAddress] = useState(false);

  const { totals: cartTotals, cartItems: regularCartItems } = useCart();
  const searchParams = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const isBuyNowMode = searchParams?.get('mode') === 'buy_now';
  const storeBuyNowItem = useCartStore((state) => state.buyNowItem);
  const promoCode = useCartStore((state) => state.promoCode);
  const promoDiscount = useCartStore((state) => state.promoDiscount);

  const buyNowItem = useMemo<CartItem | null>(() => {
    if (!isBuyNowMode) {
      return null;
    }
    if (storeBuyNowItem) {
      return storeBuyNowItem;
    }
    if (typeof window !== 'undefined') {
      try {
        const stored = sessionStorage.getItem('ff_buy_now_item');
        if (stored) {
          return JSON.parse(stored) as CartItem;
        }
      } catch {
        // ignore
      }
    }
    return null;
  }, [isBuyNowMode, storeBuyNowItem]);

  const cartItems = useMemo(() => {
    if (isBuyNowMode && buyNowItem) {
      return [buyNowItem];
    }
    return regularCartItems;
  }, [isBuyNowMode, buyNowItem, regularCartItems]);

  const totals = useMemo(() => {
    if (isBuyNowMode && buyNowItem) {
      const price = buyNowItem.product?.sellingPrice ?? 0;
      const qty = buyNowItem.quantity || 1;
      const subtotal = price * qty;
      return {
        subtotal,
        total: subtotal,
        itemCount: 1,
      };
    }
    return cartTotals;
  }, [isBuyNowMode, buyNowItem, cartTotals]);

  useEffect(() => {
    async function resolveAddress() {
      if (shippingAddress?.id || shippingAddress?.pincode) {
        return;
      }
      if (!user) {
        return;
      }

      setIsLoadingAddress(true);
      try {
        const targetId = searchParams?.get('addressId');
        const addresses = await fetchUserAddressesAction();
        if (addresses.length > 0) {
          const matched = targetId
            ? addresses.find((a) => a.id === targetId) ||
              addresses.find((a) => a.isDefault) ||
              addresses[0]
            : addresses.find((a) => a.isDefault) || addresses[0];

          if (matched) {
            const resolved: AddressDetails = {
              id: matched.id,
              pincode: matched.pincode,
              city: matched.city,
              area: matched.addressLine2,
              district: matched.district || '',
              state: matched.state || '',
              landmark: matched.landmark || '',
              building: matched.addressLine1 || '',
              recipientName: matched.name,
              primaryPhone: matched.phone,
              altPhone: matched.altPhone || '',
            };
            setShippingAddress(resolved);
            if (typeof window !== 'undefined') {
              sessionStorage.setItem('checkout_shipping_address', JSON.stringify(resolved));
            }
          }
        }
      } catch (err) {
        console.error('Failed to resolve checkout address on payment step:', err);
      } finally {
        setIsLoadingAddress(false);
      }
    }

    void resolveAddress();
  }, [user, searchParams, shippingAddress]);

  // Dynamic pricing based on active cart (including any applied promo code)
  const rawTotal = totals.total > 0 ? totals.total : totals.subtotal;
  const appliedPromoDiscount = promoCode
    ? Math.min(promoDiscount, Math.max(0, rawTotal - 1))
    : 0;
  const baseTotal = Math.max(1, rawTotal - appliedPromoDiscount);
  const codAdvanceAmount = 200;

  // COD is only eligible if EVERY product in the cart has isCodAvailable === true
  const isCodEligible = useMemo(() => {
    if (cartItems.length === 0) {
      return false;
    }
    return cartItems.every((item) => Boolean(item.product?.isCodAvailable));
  }, [cartItems]);

  useEffect(() => {
    if (!isCodEligible && paymentMethod === 'cod') {
      setPaymentMethod('prepay');
    }
  }, [isCodEligible, paymentMethod]);

  // For COD, ₹200 is an extra non-refundable COD shipping/handling fee paid online now;
  // the full product amount (baseTotal) is payable upon delivery.
  const codServiceFee = paymentMethod === 'cod' ? codAdvanceAmount : 0;
  const codPayableNow = codAdvanceAmount;
  const payableAmount = paymentMethod === 'cod' ? codPayableNow : baseTotal;
  const balanceDue = paymentMethod === 'cod' ? baseTotal : 0;
  const totalAmount = baseTotal + codServiceFee;

  useEffect(() => {
    console.log('[useCheckoutPayment] Calculated pricing:', {
      itemCount: cartItems.length,
      baseTotal,
      paymentMethod,
      payableAmount,
      balanceDue,
      totalAmount,
    });
  }, [cartItems.length, baseTotal, paymentMethod, payableAmount, balanceDue, totalAmount]);

  return {
    paymentMethod,
    setPaymentMethod,
    isExpanded,
    setIsExpanded,
    showInfo,
    setShowInfo,
    shippingAddress,
    setShippingAddress,
    isLoadingAddress,
    baseTotal,
    rawTotal,
    promoCode,
    promoDiscount: appliedPromoDiscount,
    codServiceFee,
    codAdvanceAmount,
    codPayableNow,
    payableAmount,
    balanceDue,
    totalAmount,
    isCodEligible,
    cartItems,
    isBuyNowMode,
    buyNowItem,
  };
}
