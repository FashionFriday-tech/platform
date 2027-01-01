'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ShoppingBagIcon } from '@ff/ui';
import { PhoneIcon, WhatsAppIcon } from '@ff/ui/icons';
import { motion } from 'motion/react';

import { canManageOrders, useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api-client';
import { resolveItemColorAndQuality } from '@/lib/format-color';
import { sanitizeHref } from '@/lib/security/url';

import { CustomSelect, type SelectOption } from '../../../components/ui/CustomSelect';
import { type Order } from '../types';
import { COURIER_SERVICES, getTrackingUrl } from '../utils/courier';
import { EditOrderModal, type EditOrderTab } from './EditOrderModal';
import { OrderStatusBadge } from './OrderStatusBadge';
import { PartnerMarginCommissionCard } from './PartnerMarginCommissionCard';
import { RefundTimelineModal } from './RefundTimelineModal';

interface StepConfig {
  key: string;
  label: string;
}

const REAL_STEPS: StepConfig[] = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'stock_check', label: 'Stock Check' },
  { key: 'stock_confirmed', label: 'Stock Confirmed' },
  { key: 'processing', label: 'Placed with Seller' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const CANCELLED_STEPS: StepConfig[] = [
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'refunded', label: 'Refunded' },
];

function OrderStatusTracker({ status }: { status: string }) {
  const normalizedStatus = (status || '').toLowerCase().trim();
  const isCancelledFlow = ['cancelled', 'refunding', 'refunded'].includes(normalizedStatus);
  const steps = isCancelledFlow ? CANCELLED_STEPS : REAL_STEPS;
  const matchedIndex = steps.findIndex((s) => s.key === normalizedStatus);
  const currentStepIndex = matchedIndex >= 0 ? matchedIndex : 0;
  const progressPercent = steps.length > 1 ? (currentStepIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div className="scrollbar-hide relative flex w-full flex-col overflow-x-auto pb-2">
      <div className="relative flex min-w-[560px] items-center justify-between px-4 sm:min-w-full sm:px-6">
        {/* Connecting Line background */}
        <div className="absolute top-4 right-6 left-6 h-0.5 -translate-y-1/2 bg-zinc-200 dark:bg-zinc-800" />

        {/* Active Connecting Line */}
        <div
          className="absolute top-4 left-6 h-0.5 -translate-y-1/2 bg-emerald-500 transition-all duration-500"
          style={{
            width: `calc(${progressPercent}% - 3rem * ${(progressPercent / 100).toFixed(2)})`,
          }}
        />

        {steps.map((step, idx) => {
          const isCompleted = idx < currentStepIndex;
          const isActive = idx === currentStepIndex;

          return (
            <div key={step.key} className="relative z-10 flex flex-col items-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-300 ${
                  isCompleted
                    ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/20'
                    : isActive
                      ? 'bg-black text-white ring-4 ring-black/10 dark:bg-white dark:text-black dark:ring-white/20'
                      : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600'
                }`}
              >
                {isCompleted ? (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : isActive ? (
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white dark:bg-black" />
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                )}
              </div>
              <span
                className={`mt-2.5 text-center text-[11px] whitespace-nowrap transition-colors ${
                  isActive
                    ? 'rounded-full bg-black/5 px-2.5 py-0.5 font-extrabold text-black dark:bg-white/10 dark:text-white'
                    : isCompleted
                      ? 'font-bold text-emerald-600 dark:text-emerald-400'
                      : 'font-medium text-zinc-400 dark:text-zinc-500'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface OrderDetailsViewProps {
  order: Order;
  onOrderUpdated?: (order: Order) => void;
}

export function OrderDetailsView({ order, onOrderUpdated }: OrderDetailsViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const canEdit = canManageOrders(user?.role);

  const [currentOrder, setCurrentOrder] = useState<Order>(order);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [editModalTab, setEditModalTab] = useState<EditOrderTab>('items');

  useEffect(() => {
    setCurrentOrder(order);
  }, [order]);

  const [trackingId, setTrackingId] = useState(order.tracking?.trackingId ?? '');
  const initialSeller =
    (order as any).seller?.storeName ||
    (order as any).seller?.name ||
    order.items?.find((i: any) => i.seller)?.seller?.storeName ||
    order.items?.find((i: any) => i.seller)?.seller?.name ||
    '';
  const [courierService, setCourierService] = useState<string>(
    order.tracking?.courierService ?? '',
  );
  const [assignedSeller, setAssignedSeller] = useState(initialSeller);
  const [orderStatus, setOrderStatus] = useState<string>(order.status);
  const normalizedStatus = (orderStatus || '').toLowerCase().trim();
  const normalizedPaymentStatus = (currentOrder.paymentStatus || '').toLowerCase().trim();
  const showRefundTimeline =
    ['cancelled', 'refunding', 'refunded'].includes(normalizedStatus) ||
    ['void_pending', 'voided', 'refund_pending', 'partially_refunded', 'refunded'].includes(
      normalizedPaymentStatus,
    );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    if (normalizedPaymentStatus !== 'authorized') {
      return;
    }
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => clearInterval(timer);
  }, [normalizedPaymentStatus]);

  const captureWindowInfo = React.useMemo(() => {
    if (
      normalizedPaymentStatus !== 'authorized' ||
      ['cancelled', 'refunding', 'refunded'].includes(normalizedStatus)
    ) {
      return null;
    }
    const createdMs = new Date(currentOrder.createdAt).getTime();
    if (!Number.isFinite(createdMs)) {
      return null;
    }
    const CAPTURE_WINDOW_MS = 72 * 60 * 60 * 1000;
    const deadlineMs = createdMs + CAPTURE_WINDOW_MS;
    const remainingMs = deadlineMs - nowMs;
    if (remainingMs <= 0) {
      return {
        expired: true,
        urgent: true,
        warning: true,
        label: 'Capture window expired (72h limit passed)',
      };
    }
    const totalMinutes = Math.floor(remainingMs / 60_000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return {
      expired: false,
      urgent: hours < 6,
      warning: hours < 24,
      label: `${hours}h ${minutes}m left to capture payment`,
    };
  }, [normalizedPaymentStatus, normalizedStatus, currentOrder.createdAt, nowMs]);

  const [isTrackingSaved, setIsTrackingSaved] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [contactMode, setContactMode] = useState<'none' | 'call' | 'whatsapp'>('none');
  const [selectedChatPhone, setSelectedChatPhone] = useState<string>(order.customer.phone);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isConfirmStockFlow, setIsConfirmStockFlow] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string>(order.status);
  const [tempCourier, setTempCourier] = useState<string>(order.tracking?.courierService ?? '');
  const [tempTracking, setTempTracking] = useState(order.tracking?.trackingId ?? '');
  const [tempSeller, setTempSeller] = useState(initialSeller);
  const [tempGettingPrices, setTempGettingPrices] = useState<Record<string, string>>({});
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [rawSellers, setRawSellers] = useState<any[]>([]);
  const [sellerOptions, setSellerOptions] = useState<SelectOption[]>([
    { label: 'Unassigned', value: '' },
  ]);

  const handleOrderUpdated = (updated: Order) => {
    const nextCourier = updated.tracking?.courierService ?? (updated as any).courierPartner ?? '';
    const nextTracking = updated.tracking?.trackingId ?? (updated as any).trackingNumber ?? '';
    const normalizedOrder: Order = {
      ...updated,
      tracking: {
        courierService: nextCourier,
        trackingId: nextTracking,
      },
    };
    setCurrentOrder(normalizedOrder);
    setOrderStatus(normalizedOrder.status);
    setPendingStatus(normalizedOrder.status);
    setCourierService(nextCourier);
    setTrackingId(nextTracking);
    setTempCourier(nextCourier);
    setTempTracking(nextTracking);
    const updatedSeller =
      (normalizedOrder as any).seller?.storeName ||
      (normalizedOrder as any).seller?.name ||
      normalizedOrder.items?.find((i: any) => i.seller)?.seller?.storeName ||
      normalizedOrder.items?.find((i: any) => i.seller)?.seller?.name ||
      '';
    setAssignedSeller(updatedSeller);
    if (onOrderUpdated) {
      onOrderUpdated(normalizedOrder);
    }
  };

  useEffect(() => {
    async function loadSellers() {
      try {
        const res: any = await api.get('/admin/sellers');
        const list: any[] = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : [];
        setRawSellers(list);

        if (list.length > 0) {
          // 1. Gather all product IDs, product seller IDs, and category IDs/names from order items
          const orderProductIds = new Set(
            (currentOrder.items || []).map((i: any) => i.productId).filter(Boolean),
          );
          const orderProductSellerIds = new Set(
            (currentOrder.items || [])
              .map((i: any) => i.productSellerId || i.sellerId || i.seller?.id)
              .filter(Boolean),
          );
          const orderCategoryIds = new Set(
            (currentOrder.items || []).map((i: any) => i.categoryId).filter(Boolean),
          );
          const orderCategoryNames = new Set(
            (currentOrder.items || [])
              .map((i: any) => i.categoryName?.toLowerCase())
              .filter(Boolean),
          );

          // 2. Classify into 3 tiers:
          // Top: Product Sellers
          // Middle: Category Sellers
          // Bottom: Other Sellers
          const productSellers: any[] = [];
          const categorySellers: any[] = [];
          const otherSellers: any[] = [];

          for (const seller of list) {
            const isProductSeller =
              orderProductSellerIds.has(seller.id) ||
              seller.products?.some((p: any) => orderProductIds.has(p.id));

            if (isProductSeller) {
              productSellers.push(seller);
              continue;
            }

            const isCategorySeller = seller.categories?.some(
              (c: any) =>
                orderCategoryIds.has(c.id) ||
                (c.name && orderCategoryNames.has(c.name.toLowerCase())),
            );

            if (isCategorySeller) {
              categorySellers.push(seller);
              continue;
            }

            otherSellers.push(seller);
          }

          const formatOption = (s: any, group: string, badge?: string): SelectOption => ({
            label: s.storeName ? `${s.storeName} (${s.name})` : s.name,
            value: s.storeName || s.name,
            group,
            badge,
          });

          const options: SelectOption[] = [
            { label: 'Unassigned', value: '' },
            ...productSellers.map((s) => formatOption(s, 'Product Sellers', 'Product Seller')),
            ...categorySellers.map((s) => formatOption(s, 'Category Sellers', 'Category Seller')),
            ...otherSellers.map((s) => formatOption(s, 'Other Sellers')),
          ];

          setSellerOptions(options);

          // Auto-select product seller if unassigned and exactly one product seller exists
          if (!initialSeller && productSellers.length > 0) {
            const defaultSeller = productSellers[0].storeName || productSellers[0].name;
            setAssignedSeller(defaultSeller);
            setTempSeller(defaultSeller);
          }
        }
      } catch (err) {
        console.error('Failed to load sellers in order details:', err);
      }
    }
    void loadSellers();
  }, [currentOrder, initialSeller]);

  const triggerGlobalOrderSync = (type = 'update') => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('ff_order_mutation_ts', Date.now().toString());
        window.dispatchEvent(
          new CustomEvent('ff-orders-updated', { detail: { orderId: currentOrder.id, type } }),
        );
      } catch {
        // ignore
      }
    }
  };

  const getItemGettingPriceKey = (item: Order['items'][number], idx: number) =>
    item.productId || item.id || String(idx);

  const buildInitialGettingPrices = () => {
    const initial: Record<string, string> = {};
    currentOrder.items.forEach((item, idx) => {
      const raw =
        item.gettingPrice ??
        (item.product?.gettingPrice !== null && item.product?.gettingPrice !== undefined
          ? Number(item.product.gettingPrice)
          : null);
      initial[getItemGettingPriceKey(item, idx)] =
        raw !== null && raw !== undefined && !Number.isNaN(Number(raw)) ? String(raw) : '';
    });
    return initial;
  };

  const updateOrderOnBackend = async (patchData: {
    status?: string;
    courierPartner?: string;
    trackingNumber?: string;
    sellerId?: string;
    itemGettingPrices?: { productId: string; gettingPrice: number }[];
  }) => {
    try {
      setIsUpdatingStatus(true);
      const upperStatus = patchData.status ? patchData.status.toUpperCase() : undefined;
      const updatedData: any = await api.patch(`/orders/${currentOrder.id}`, {
        ...(upperStatus ? { status: upperStatus } : {}),
        courierPartner: patchData.courierPartner,
        trackingNumber: patchData.trackingNumber,
        sellerId: patchData.sellerId,
        ...(patchData.itemGettingPrices && patchData.itemGettingPrices.length > 0
          ? { itemGettingPrices: patchData.itemGettingPrices }
          : {}),
      });

      if (patchData.status) {
        setOrderStatus(patchData.status.toLowerCase());
        setPendingStatus(patchData.status.toLowerCase());
      }
      if (patchData.courierPartner) {
        setCourierService(patchData.courierPartner);
      }
      if (patchData.trackingNumber !== undefined) {
        setTrackingId(patchData.trackingNumber);
      }

      if (updatedData) {
        const nextCourier =
          updatedData.courierPartner ??
          updatedData.tracking?.courierService ??
          patchData.courierPartner ??
          currentOrder.tracking?.courierService ??
          '';
        const nextTracking =
          updatedData.trackingNumber ??
          updatedData.tracking?.trackingId ??
          patchData.trackingNumber ??
          currentOrder.tracking?.trackingId ??
          '';

        handleOrderUpdated({
          ...currentOrder,
          ...updatedData,
          status: (updatedData.status || currentOrder.status).toLowerCase(),
          tracking: {
            courierService: nextCourier,
            trackingId: nextTracking,
          },
        });
      }

      triggerGlobalOrderSync('update');
      setIsUpdateModalOpen(false);
    } catch (err: any) {
      console.error('Failed to update order:', err);
      alert(err.message || 'Failed to update order on server');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const primaryPhone =
    currentOrder.customer?.phone || currentOrder.shippingAddress?.phoneNumber || '';
  const alternatePhone =
    currentOrder.customer?.altPhone || currentOrder.shippingAddress?.altPhoneNumber || '';

  const formatWhatsAppNumber = (rawPhone: string) => {
    const digits = rawPhone.replace(/\D/g, '');
    if (!digits) return '';
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
    return digits;
  };

  const handleSendTrackingToCustomer = () => {
    const waPhone = formatWhatsAppNumber(primaryPhone);
    const currentTrackUrl = getTrackingUrl(courierService, trackingId);
    const message = encodeURIComponent(
      `Hello ${currentOrder.customer?.name || 'Customer'}! 👋\n\nGreat news! Your Fashion Friday order *#${currentOrder.orderNumber}* has been shipped via *${courierService}*!\n\n📦 *Tracking Number:* ${trackingId || 'N/A'}\n🔗 *Live Tracking Link:* ${currentTrackUrl}\n\nThank you for shopping with us! ✨`,
    );
    window.open(`https://wa.me/${waPhone}?text=${message}`, '_blank');
  };

  const getCustomerOrderStatusMessage = () => {
    const statusLabels: Record<string, string> = {
      pending: 'Order Placed (Pending)',
      stock_check: 'Checking Stock Availability',
      confirmed: 'Stock Confirmed',
      stock_confirmed: 'Stock Confirmed',
      processing: 'Placed with Seller (Processing)',
      shipped: 'Shipped',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    };
    const statusLabel = statusLabels[normalizedStatus] ?? orderStatus;
    const itemsText = currentOrder.items
      .map((i) => `• ${i.productName}${i.size ? ` (${i.size})` : ''} × ${i.quantity}`)
      .join('\n');
    const trackingSection =
      normalizedStatus === 'shipped' && trackingId
        ? `\n\n📦 *Courier:* ${courierService || 'Courier'}\n🔢 *Tracking ID:* ${trackingId}${trackingUrl ? `\n🔗 *Track:* ${trackingUrl}` : ''}`
        : '';

    return `Hello ${currentOrder.customer?.name || 'Customer'}! 👋\n\nHere is an update on your Fashion Friday order *#${currentOrder.orderNumber}*:\n\n📌 *Current Status:* ${statusLabel}\n\n🛍️ *Items:*\n${itemsText}${trackingSection}\n\nThank you for shopping with Fashion Friday! ✨`;
  };

  const handleRequestReviewWhatsApp = () => {
    const rawDigits = (primaryPhone || '').replace(/\D/g, '');
    if (!rawDigits) {
      return;
    }
    const waPhone = rawDigits.length === 10 ? `91${rawDigits}` : rawDigits;
    const itemLinks = currentOrder.items
      .map((i) => {
        const slugOrId = i.productSlug || i.product?.slug || i.productId;
        const link = slugOrId
          ? `https://www.fashionfriday.in/product/${encodeURIComponent(slugOrId)}#review-section`
          : 'https://www.fashionfriday.in/account/orders';
        return `• *${i.productName}*\n  ${link}`;
      })
      .join('\n\n');
    const message = `Hello ${currentOrder.customer?.name || 'Customer'}! 🎉\n\nYour Fashion Friday order *#${currentOrder.orderNumber}* has been delivered! We hope you love it.\n\nCould you take 30 seconds to leave a quick star rating & review? Your feedback means a lot to us:\n\n${itemLinks}\n\nThank you for shopping with us! ⭐`;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleContactClick = (mode: 'call' | 'whatsapp') => {
    if (mode === 'whatsapp') {
      setSelectedChatPhone(primaryPhone);
      setContactMode('whatsapp');
      return;
    }
    if (alternatePhone) {
      setContactMode('call');
    } else {
      executeContact('call', primaryPhone);
    }
  };

  const executeContact = (
    mode: 'call' | 'whatsapp',
    phone: string,
    messageType: 'status' | 'empty' = 'empty',
  ) => {
    const cleanPhone = phone.replace(/[\s+]/g, '');
    const waPhone = formatWhatsAppNumber(phone);
    if (!waPhone && mode === 'whatsapp') {
      alert('No valid phone number available for WhatsApp');
      return;
    }
    if (mode === 'call') {
      window.open(`tel:${cleanPhone}`, '_self');
    } else if (messageType === 'status') {
      const text = encodeURIComponent(getCustomerOrderStatusMessage());
      window.open(`https://wa.me/${waPhone}?text=${text}`, '_blank');
    } else {
      window.open(`https://wa.me/${waPhone}`, '_blank');
    }
    setContactMode('none');
  };

  const rawTrackingUrl = getTrackingUrl(courierService, trackingId);
  const trackingUrl = rawTrackingUrl.startsWith('https://') ? sanitizeHref(rawTrackingUrl) : null;

  const handleSaveTracking = async () => {
    const matchedSeller = rawSellers.find(
      (s) => s.storeName === assignedSeller || s.name === assignedSeller || s.id === assignedSeller,
    );
    await updateOrderOnBackend({
      courierPartner: courierService,
      trackingNumber: trackingId,
      sellerId: matchedSeller?.id || null,
    });
    setIsTrackingSaved(true);
    setTimeout(() => {
      setIsTrackingSaved(false);
    }, 3000);
  };

  const handleConfirmStock = async (sellerId?: string | null) => {
    try {
      setIsUpdatingStatus(true);
      if (sellerId !== undefined) {
        await api.patch(`/orders/${currentOrder.id}`, { sellerId });
      }
      await api.post(`/orders/${currentOrder.id}/confirm-stock`, {});
      setOrderStatus('stock_confirmed');
      setIsUpdateModalOpen(false);
      setIsConfirmStockFlow(false);
      triggerGlobalOrderSync('confirm_stock');
      alert('Stock confirmed! Payment captured successfully on Razorpay.');
    } catch (err: any) {
      console.error('Failed to confirm stock:', err);
      alert(err.message || 'Failed to confirm stock and capture payment');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleRejectStock = async () => {
    if (
      window.confirm(
        'Are you sure this product is OUT OF STOCK? Payment authorization will be released back to customer with ZERO gateway fees.',
      )
    ) {
      try {
        setIsUpdatingStatus(true);
        await api.post(`/orders/${currentOrder.id}/reject-stock`, { reason: 'Out of stock' });
        setOrderStatus('cancelled');
        triggerGlobalOrderSync('cancel');
        alert('Order cancelled! Authorized funds released at ₹0 fee.');
      } catch (err: any) {
        console.error('Failed to reject stock:', err);
        alert(err.message || 'Failed to cancel order');
      } finally {
        setIsUpdatingStatus(false);
      }
    }
  };

  const getOrderSummaryText = () => {
    const itemsText = currentOrder.items
      .map((item) => {
        const { color: cName, quality: qName } = resolveItemColorAndQuality(item);
        const parts = [`Product Name: ${item.productName}`, `Size: ${item.size ?? 'N/A'}`];
        if (cName) parts.push(`Color: ${cName}`);
        if (qName) parts.push(`Quality: ${qName}`);
        parts.push(`Qty: ${item.quantity}`);
        return parts.join('\n');
      })
      .join('\n\n');

    const addrAny = currentOrder.shippingAddress as any;
    const bld = currentOrder.shippingAddress.building
      ? `${currentOrder.shippingAddress.building}, `
      : '';
    const lmk = currentOrder.shippingAddress.landmark
      ? ` (Landmark: ${currentOrder.shippingAddress.landmark})`
      : '';
    const streetVal = currentOrder.shippingAddress.street || addrAny?.addressLine || '';
    const pincodeVal = currentOrder.shippingAddress.pincode || addrAny?.pinCode || '';
    const fullNameVal = currentOrder.shippingAddress.fullName || currentOrder.customer.name;
    const phoneVal = currentOrder.shippingAddress.phoneNumber || currentOrder.customer.phone;
    const altPhoneVal =
      currentOrder.shippingAddress.altPhoneNumber || currentOrder.customer.altPhone || 'N/A';

    return `📝 Order Details Form

Order ID : #${currentOrder.orderNumber}
Full Name : ${fullNameVal}
Address : ${bld}${streetVal}${lmk}
City : ${currentOrder.shippingAddress.city}
District : ${currentOrder.shippingAddress.district || 'N/A'}
State : ${currentOrder.shippingAddress.state}
Pincode: ${pincodeVal}
Mobile Number : ${phoneVal}
Alt Number : ${altPhoneVal}

${itemsText}

Total: ₹${(Number(currentOrder.finalAmount ?? currentOrder.total) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} (${addrAny?.manualPaymentNote ? `Manual - ${addrAny.manualPaymentNote}` : currentOrder.paymentType.toUpperCase()})
`;
  };

  const handleCopy = () => {
    void navigator.clipboard.writeText(getOrderSummaryText());
    setIsCopied(true);
    setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  };

  const copyImageToClipboard = async (imageUrl: string) => {
    try {
      // The Clipboard API only accepts 'image/png'. We must convert the image (which might be jpeg/webp) to png via Canvas.
      const img = new globalThis.Image();
      img.crossOrigin = 'anonymous';
      img.src = imageUrl;

      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);

      canvas.toBlob(async (blob) => {
        if (blob) {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            console.log('Image copied to clipboard successfully!');
          } catch (clipboardErr) {
            console.error('Clipboard write failed:', clipboardErr);
          }
        }
      }, 'image/png');
    } catch (err) {
      console.error('Failed to process image for clipboard:', err);
    }
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(getOrderSummaryText());
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank', 'noopener,noreferrer');

    // Copy the first product's image in background so the user can paste in WhatsApp without blocking popup
    if (currentOrder.items.length > 0 && currentOrder.items[0].productImage) {
      void copyImageToClipboard(currentOrder.items[0].productImage);
    }
  };

  const handleInquiryWhatsApp = () => {
    if (currentOrder.items.length === 0) {
      return;
    }
    const item = currentOrder.items[0];
    const { color: cName, quality: qName } = resolveItemColorAndQuality(item);
    const textLines = [
      `*Product Name:* ${item.productName}`,
      `*Quantity:* ${item.quantity}`,
      `*Size:* ${item.size ?? 'N/A'}`,
    ];
    if (cName) textLines.push(`*Color:* ${cName}`);
    if (qName) textLines.push(`*Quality:* ${qName}`);
    textLines.push(`*Order ID:* ${currentOrder.orderNumber}`);

    const text = encodeURIComponent(textLines.join('\n\n'));

    const matchedAssignedSeller = rawSellers.find(
      (s) => s.storeName === assignedSeller || s.name === assignedSeller || s.id === assignedSeller,
    );
    const rawSellerPhone =
      item.seller?.phone || item.product?.seller?.phone || matchedAssignedSeller?.phone || '';
    const digits = rawSellerPhone.replace(/\D/g, '');
    const waPhone = digits.length === 10 ? `91${digits}` : digits.length > 10 ? digits : '';

    const waUrl = waPhone
      ? `https://api.whatsapp.com/send?phone=${waPhone}&text=${text}`
      : `https://api.whatsapp.com/send?text=${text}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');

    if (item.productImage) {
      void copyImageToClipboard(item.productImage);
    }
  };

  const courierOptions = [
    { label: 'Not Assigned', value: '' },
    ...COURIER_SERVICES.map((c) => ({ label: c, value: c })),
  ];

  return (
    <div className="scrollbar-hide mx-auto flex h-full w-full max-w-6xl flex-col gap-4 overflow-y-auto p-3 sm:gap-6 sm:p-6 md:p-8">
      {/* Top Section: Unified Order Command Card */}
      <div className="flex flex-col gap-5 rounded-2xl bg-white p-4 shadow-sm sm:gap-6 sm:rounded-3xl sm:p-8 dark:bg-[#141414]">
        {/* Header row: Order ID, Status Badge & Actions */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <h1 className="text-lg font-black tracking-tight text-black sm:text-xl dark:text-white">
              Order #{currentOrder.orderNumber}
            </h1>
            <OrderStatusBadge status={orderStatus as any} />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {showRefundTimeline && (
              <button
                type="button"
                onClick={() => setIsRefundModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-700 shadow-xs transition-all hover:bg-emerald-500/20 active:scale-95 sm:px-4 sm:py-2.5 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400"
                title="View live Razorpay refund timeline, settlement stages and Bank RRN"
              >
                <span>↺</span>
                <span className="whitespace-nowrap">Refund Timeline</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  setEditModalTab('items');
                  setIsEditModalOpen(true);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-900 shadow-sm transition-all hover:bg-zinc-50 active:scale-95 sm:px-4 sm:py-2.5 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
              >
                <span>✏️</span>
                <span className="whitespace-nowrap">Edit Order</span>
              </button>
            )}
            <button
              onClick={async () => {
                if (window.confirm('Are you sure you want to delete this order?')) {
                  try {
                    await api.delete(`/orders/${currentOrder.id}`);
                    triggerGlobalOrderSync('delete');
                    router.push('/orders');
                  } catch (err) {
                    console.error('Failed to delete order', err);
                    alert('Failed to delete order');
                  }
                }
              }}
              className="rounded-xl bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-600 transition-all hover:bg-red-500/20 active:scale-95 sm:px-4 sm:py-2.5 dark:bg-red-500/15 dark:text-red-400"
            >
              Delete
            </button>
            <button
              onClick={() => {
                setTempGettingPrices(buildInitialGettingPrices());
                setIsUpdateModalOpen(true);
              }}
              className="rounded-xl bg-black px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-black/80 active:scale-95 sm:px-5 sm:py-2.5 dark:bg-white dark:text-black dark:hover:bg-white/80"
            >
              Update Status
            </button>
          </div>
        </div>

        {/* Status Tracker Progress Bar */}
        <div className="w-full py-2">
          <OrderStatusTracker status={orderStatus} />
        </div>

        {/* Dynamic Action Sub-bar */}
        <div className="flex flex-col gap-4 rounded-2xl bg-zinc-50 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4 dark:bg-zinc-900/60">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-lg shadow-sm dark:bg-zinc-800">
              {normalizedStatus === 'pending' && '🔍'}
              {normalizedStatus === 'confirmed' && '🛒'}
              {normalizedStatus === 'processing' && '⏳'}
              {normalizedStatus === 'shipped' && '🚚'}
              {normalizedStatus === 'delivered' && '🎉'}
              {['cancelled', 'refunding', 'refunded'].includes(normalizedStatus) && '❌'}
            </div>
            <div>
              <div className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                Next Recommended Step
              </div>
              <div className="text-xs font-bold text-zinc-900 sm:text-sm dark:text-zinc-100">
                {normalizedStatus === 'pending' && 'Check stock with seller'}
                {normalizedStatus === 'confirmed' && 'Stock confirmed — place order with seller'}
                {normalizedStatus === 'processing' && 'Placed with seller — awaiting tracking ID'}
                {normalizedStatus === 'shipped' &&
                  'Package shipped — share live tracking with customer'}
                {normalizedStatus === 'delivered' && 'Order completed & delivered 🎉'}
                {['cancelled', 'refunding', 'refunded'].includes(normalizedStatus) &&
                  'Order has been cancelled'}
              </div>
              {captureWindowInfo && (
                <div
                  className={`mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    captureWindowInfo.urgent
                      ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                      : captureWindowInfo.warning
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        : 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
                  }`}
                >
                  <span>⏱️</span>
                  <span>{captureWindowInfo.label}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {(normalizedStatus === 'pending' || normalizedStatus === 'stock_check') && (
              <>
                <button
                  onClick={handleInquiryWhatsApp}
                  title="Send product image and details to seller WhatsApp to check stock availability"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95 sm:flex-initial sm:px-4"
                >
                  📲 Inquire Stock (WhatsApp)
                </button>
                <button
                  disabled={isUpdatingStatus}
                  onClick={() => {
                    setPendingStatus('stock_confirmed');
                    setTempSeller(assignedSeller);
                    setIsConfirmStockFlow(true);
                    setIsUpdateModalOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-black/80 active:scale-95 disabled:opacity-50 sm:flex-initial sm:px-4 dark:bg-white dark:text-black dark:hover:bg-white/80"
                >
                  ✅ Stock Available (Capture Payment)
                </button>
                <button
                  disabled={isUpdatingStatus}
                  onClick={handleRejectStock}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600/10 px-3.5 py-2 text-xs font-bold text-red-600 transition-all hover:bg-red-600/20 active:scale-95 disabled:opacity-50 sm:flex-initial sm:px-4 dark:bg-red-500/15 dark:text-red-400"
                >
                  ❌ Out of Stock (Void ₹0)
                </button>
              </>
            )}

            {(normalizedStatus === 'confirmed' || normalizedStatus === 'stock_confirmed') && (
              <>
                <button
                  onClick={handleWhatsApp}
                  title="Send complete order details and image to supplier via WhatsApp"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95 sm:flex-initial sm:px-4"
                >
                  📲 Send Details to Seller
                </button>
                <button
                  disabled={isUpdatingStatus}
                  onClick={() => {
                    setPendingStatus('processing');
                    setTempSeller(assignedSeller);
                    setTempGettingPrices(buildInitialGettingPrices());
                    setIsConfirmStockFlow(false);
                    setIsUpdateModalOpen(true);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-black/80 active:scale-95 disabled:opacity-50 sm:flex-initial sm:px-4 dark:bg-white dark:text-black dark:hover:bg-white/80"
                >
                  🛒 Placed with Seller
                </button>
              </>
            )}

            {normalizedStatus === 'processing' && (
              <button
                onClick={() => {
                  setPendingStatus('shipped');
                  setIsUpdateModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95 sm:w-auto"
              >
                📦 Add Tracking ID & Ship
              </button>
            )}

            {normalizedStatus === 'shipped' && (
              <>
                <button
                  onClick={handleSendTrackingToCustomer}
                  title="Send WhatsApp message to customer with tracking ID and live tracking link"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95 sm:flex-initial sm:px-4"
                >
                  💬 Send Tracking to Customer
                </button>
                {trackingUrl && (
                  <a
                    href={sanitizeHref(trackingUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95 sm:flex-initial sm:px-4"
                  >
                    🚚 Track Parcel
                  </a>
                )}
                <button
                  disabled={isUpdatingStatus}
                  onClick={() => updateOrderOnBackend({ status: 'delivered' })}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-black/80 active:scale-95 disabled:opacity-50 sm:flex-initial sm:px-4 dark:bg-white dark:text-black dark:hover:bg-white/80"
                >
                  🎉 Mark Delivered
                </button>
              </>
            )}

            {normalizedStatus === 'delivered' && (
              <button
                type="button"
                onClick={handleRequestReviewWhatsApp}
                title="Send WhatsApp message asking customer to review delivered product(s)"
                className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-black shadow-sm transition-all hover:bg-amber-400 active:scale-95 sm:flex-initial sm:px-4"
              >
                ⭐ Request Review
              </button>
            )}

            {['cancelled', 'refunding', 'refunded'].includes(normalizedStatus) && (
              <button
                type="button"
                onClick={() => setIsRefundModalOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-emerald-700 active:scale-95 sm:w-auto"
              >
                <span>↺</span>
                <span>View Refund Timeline & Bank RRN</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Content Area (Items & Finance) */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Items Card */}
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-[#141414]">
            <div className="flex items-center justify-between px-6 py-5">
              <div className="flex items-center gap-2.5">
                <h2 className="text-base font-bold text-black dark:text-white">Order Items</h2>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                  {currentOrder.items.length}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditModalTab('items');
                      setIsEditModalOpen(true);
                    }}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Edit Items
                  </button>
                )}
                <span className="text-xs font-semibold text-zinc-400">
                  #{currentOrder.orderNumber}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-4 p-4 pt-0 sm:p-6">
              {currentOrder.items.map((item, idx) => {
                const productHref =
                  item.productSlug || item.product?.slug || item.productId
                    ? `/products/${encodeURIComponent(item.productSlug || item.product?.slug || item.productId)}`
                    : null;

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (productHref) {
                        router.push(productHref);
                      }
                    }}
                    className={`group relative flex flex-col gap-4 rounded-2xl bg-zinc-50/80 p-3.5 transition-all hover:bg-zinc-100/80 sm:flex-row sm:items-start sm:gap-6 sm:p-4 sm:pr-28 md:sm:pr-32 dark:bg-zinc-900/40 dark:hover:bg-zinc-900/70 ${
                      productHref ? 'cursor-pointer' : ''
                    }`}
                  >
                    {/* Sticky Track Button on Right Side */}
                    <div
                      className="absolute top-4 right-4 hidden sm:block"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {(() => {
                        if (normalizedStatus === 'shipped') {
                          return (
                            <a
                              href={sanitizeHref(trackingUrl)}
                              target="_blank"
                              rel="noreferrer"
                              className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95 sm:px-4"
                            >
                              <svg
                                className="h-3 w-3"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 5l7 7-7 7"
                                />
                              </svg>
                              Track
                            </a>
                          );
                        }
                        const labels: Record<string, string> = {
                          pending: 'Order Placed',
                          confirmed: 'Confirmed',
                          processing: 'Placed with Seller',
                          delivered: 'Delivered',
                          cancelled: 'Cancelled',
                        };
                        return (
                          <button
                            disabled
                            className="flex cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-black/5 px-3 py-1.5 text-xs font-bold text-zinc-400 dark:bg-white/5 dark:text-zinc-500"
                          >
                            {labels[normalizedStatus] ?? normalizedStatus}
                          </button>
                        );
                      })()}
                    </div>

                    <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl bg-black/5 shadow-sm sm:h-36 sm:w-36 md:h-40 md:w-40 dark:bg-white/5">
                      {item.productImage &&
                      !item.productImage.includes('photo-1523381210434-271e8be1f52b') ? (
                        <Image
                          width={500}
                          height={500}
                          src={item.productImage}
                          alt={item.productName}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ShoppingBagIcon className="h-10 w-10 text-black/20 dark:text-white/20" />
                        </div>
                      )}
                    </div>
                    <div className="flex w-full flex-col justify-between sm:min-h-36 md:sm:min-h-40">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          {productHref ? (
                            <Link
                              href={productHref}
                              onClick={(e) => e.stopPropagation()}
                              className="text-base font-bold break-words text-black transition-colors group-hover:text-blue-600 sm:text-xl dark:text-white dark:group-hover:text-blue-400"
                            >
                              {item.productName}
                            </Link>
                          ) : (
                            <h3 className="text-base font-bold break-words text-black sm:text-xl dark:text-white">
                              {item.productName}
                            </h3>
                          )}
                        </div>
                        <p className="mt-1 text-xs font-semibold text-zinc-400 sm:text-sm dark:text-zinc-500">
                          SKU: {item.sku ?? 'N/A'}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-3">
                          {item.size && (
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-zinc-400 uppercase">
                                Size:
                              </span>
                              <span className="text-xs font-bold text-black sm:text-sm dark:text-white">
                                {item.size}
                              </span>
                            </div>
                          )}
                          {(() => {
                            const { color: cName, quality: qName } =
                              resolveItemColorAndQuality(item);
                            return (
                              <>
                                {cName && (
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-bold text-zinc-400 uppercase">
                                      Color:
                                    </span>
                                    <span className="text-xs font-bold text-black sm:text-sm dark:text-white">
                                      {cName}
                                    </span>
                                  </div>
                                )}
                                {qName && (
                                  <div className="flex items-center gap-1.5 rounded-lg bg-black/5 px-2 py-0.5 dark:bg-white/10">
                                    <span className="text-[10px] font-bold text-zinc-400 uppercase">
                                      Quality:
                                    </span>
                                    <span className="text-xs font-bold text-indigo-600 sm:text-sm dark:text-indigo-400">
                                      {qName}
                                    </span>
                                  </div>
                                )}
                              </>
                            );
                          })()}
                        </div>
                      </div>
                      <div className="mt-3 flex flex-col gap-3 pt-3 sm:mt-0 sm:pt-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-400 sm:text-sm dark:text-zinc-500">
                            {item.quantity} × ₹
                            {(Number(item.price) || 0).toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                            })}
                          </span>
                          <span className="text-lg font-black text-black sm:text-xl md:text-2xl dark:text-white">
                            ₹
                            {((Number(item.price) || 0) * (item.quantity || 1)).toLocaleString(
                              'en-IN',
                              {
                                minimumFractionDigits: 2,
                              },
                            )}
                          </span>
                        </div>

                        {/* Mobile Track Button */}
                        <div className="sm:hidden" onClick={(e) => e.stopPropagation()}>
                          {(() => {
                            if (normalizedStatus === 'shipped') {
                              return (
                                <a
                                  href={sanitizeHref(trackingUrl)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95"
                                >
                                  <svg
                                    className="h-4 w-4"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M9 5l7 7-7 7"
                                    />
                                  </svg>
                                  Track Package
                                </a>
                              );
                            }
                            const labels: Record<string, string> = {
                              pending: 'Order Placed',
                              confirmed: 'Confirmed',
                              processing: 'Placed with Seller',
                              delivered: 'Delivered',
                              cancelled: 'Cancelled',
                            };
                            return (
                              <button
                                disabled
                                className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-black/5 px-4 py-2.5 text-xs font-bold text-zinc-400 dark:bg-white/5 dark:text-zinc-500"
                              >
                                {labels[normalizedStatus] ?? normalizedStatus}
                              </button>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Summary Card */}
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-[#141414]">
            <div className="flex items-center justify-between px-6 py-5">
              <h2 className="text-base font-bold text-black dark:text-white">Payment Summary</h2>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditModalTab('pricing');
                    setIsEditModalOpen(true);
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Edit Pricing
                </button>
              )}
            </div>
            <div className="flex flex-col gap-3.5 px-6 pb-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              <div className="flex justify-between">
                <span>Subtotal ({currentOrder.items.length} items)</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  ₹
                  {(Number(currentOrder.totalAmount ?? currentOrder.total) || 0).toLocaleString(
                    'en-IN',
                    { minimumFractionDigits: 2 },
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span
                  className={
                    Number(currentOrder.discountAmount) > 0
                      ? 'font-bold text-emerald-600 dark:text-emerald-400'
                      : ''
                  }
                >
                  {Number(currentOrder.discountAmount) > 0
                    ? `-₹${Number(currentOrder.discountAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                    : '₹0.00'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Fees</span>
                <span>
                  {Number(currentOrder.shippingFees) > 0
                    ? `₹${Number(currentOrder.shippingFees).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                    : 'Free (₹0.00)'}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-zinc-100 pt-4 text-base font-black text-black dark:border-zinc-800 dark:text-white">
                <span>Total Amount</span>
                <span>
                  ₹
                  {(Number(currentOrder.finalAmount ?? currentOrder.total) || 0).toLocaleString(
                    'en-IN',
                    { minimumFractionDigits: 2 },
                  )}
                </span>
              </div>
              {(currentOrder.paymentType === 'cod' || currentOrder.paymentMethod === 'COD') && (
                <>
                  <div className="flex justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    <span>Advance Paid (Razorpay)</span>
                    <span>
                      ₹
                      {(Number(currentOrder.advanceAmount) || 200).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs font-bold text-orange-600 dark:text-orange-400">
                    <span>Balance Due on Delivery</span>
                    <span>
                      ₹
                      {Math.max(
                        0,
                        (Number(currentOrder.finalAmount ?? currentOrder.total) || 0) -
                          (Number(currentOrder.advanceAmount) || 200),
                      ).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-50 px-6 py-4 dark:bg-zinc-900/60">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                  Mode:
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                    (currentOrder.shippingAddress as any)?.manualPaymentNote
                      ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                      : currentOrder.paymentType === 'cod'
                        ? 'bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400'
                        : 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'
                  }`}
                >
                  {(currentOrder.shippingAddress as any)?.manualPaymentNote
                    ? `Manual (${(currentOrder.shippingAddress as any).manualPaymentNote})`
                    : currentOrder.paymentMethod ||
                      (currentOrder.paymentType === 'cod' ? 'Cash on Delivery' : 'Prepaid')}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {currentOrder.paymentStatus && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                      Status:
                    </span>
                    <span className="rounded-lg bg-zinc-200/80 px-2.5 py-1 text-xs font-bold text-zinc-700 uppercase dark:bg-zinc-800 dark:text-zinc-300">
                      {currentOrder.paymentStatus}
                    </span>
                  </div>
                )}
                {captureWindowInfo && (
                  <span
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                      captureWindowInfo.urgent
                        ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                        : captureWindowInfo.warning
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          : 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
                    }`}
                  >
                    ⏱️ {captureWindowInfo.label}
                  </span>
                )}
                {showRefundTimeline && (
                  <button
                    type="button"
                    onClick={() => setIsRefundModalOpen(true)}
                    className="flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-500/20 active:scale-95 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-400"
                    title="View live Razorpay refund timeline & Bank RRN"
                  >
                    <span>↺</span>
                    <span>Refund Timeline</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sellers & Getting Price Details Card */}
          {(() => {
            const itemCostDetails = currentOrder.items.map((item) => {
              const itemGettingPrice =
                item.gettingPrice ??
                (item.product?.gettingPrice !== null && item.product?.gettingPrice !== undefined
                  ? Number(item.product.gettingPrice)
                  : null);
              const itemSeller = item.seller || item.product?.seller || null;
              const itemSellerLabel = itemSeller
                ? itemSeller.storeName
                  ? `${itemSeller.storeName}${itemSeller.name ? ` (${itemSeller.name})` : ''}`
                  : itemSeller.name
                : null;
              return { item, itemGettingPrice, itemSeller, itemSellerLabel };
            });

            const hasAnyGettingPrice = itemCostDetails.some(
              ({ itemGettingPrice }) => itemGettingPrice !== null && itemGettingPrice !== undefined,
            );
            const totalGettingPrice = itemCostDetails.reduce(
              (sum, { item, itemGettingPrice }) =>
                itemGettingPrice !== null && itemGettingPrice !== undefined
                  ? sum + Number(itemGettingPrice) * (item.quantity || 1)
                  : sum,
              0,
            );
            const totalSellingAmount = Number(currentOrder.finalAmount ?? currentOrder.total) || 0;
            const totalProfit = totalSellingAmount - totalGettingPrice;

            return (
              <div className="overflow-hidden rounded-3xl bg-white shadow-sm dark:bg-[#141414]">
                <div className="flex items-center justify-between px-6 py-5">
                  <h2 className="text-base font-bold text-black dark:text-white">
                    Sellers &amp; Getting Price Details
                  </h2>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditModalTab('items');
                        setIsEditModalOpen(true);
                      }}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Edit Items
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-3 px-6 pb-6">
                  {itemCostDetails.map(
                    ({ item, itemGettingPrice, itemSeller, itemSellerLabel }, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col gap-2 rounded-2xl bg-zinc-50/80 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:bg-zinc-900/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-black dark:text-white">
                            {item.productName}
                          </p>
                          <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500">
                            SKU: {item.sku ?? 'N/A'} • Qty: {item.quantity || 1}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                              itemSellerLabel
                                ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                                : 'bg-zinc-200/70 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}
                          >
                            Seller: {itemSellerLabel ?? 'Unassigned'}
                            {itemSeller?.phone ? ` • ${itemSeller.phone}` : ''}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                              itemGettingPrice !== null && itemGettingPrice !== undefined
                                ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400'
                                : 'bg-zinc-200/70 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}
                          >
                            Getting Price:{' '}
                            {itemGettingPrice !== null && itemGettingPrice !== undefined
                              ? `₹${Number(itemGettingPrice).toLocaleString('en-IN', {
                                  minimumFractionDigits: 2,
                                })}`
                              : 'Not set'}
                          </span>
                        </div>
                      </div>
                    ),
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-50 px-6 py-4 dark:bg-zinc-900/60">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                      Order Seller:
                    </span>
                    <span className="rounded-lg bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                      {assignedSeller || 'Unassigned'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                        Total Getting Price:
                      </span>
                      <span className="rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
                        {hasAnyGettingPrice
                          ? `₹${totalGettingPrice.toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                            })}`
                          : 'Not set'}
                      </span>
                    </div>
                    {hasAnyGettingPrice && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wider text-zinc-400 uppercase dark:text-zinc-500">
                          Estimated Profit:
                        </span>
                        <span
                          className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                            totalProfit >= 0
                              ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                              : 'bg-red-500/10 text-red-600 dark:bg-red-500/15 dark:text-red-400'
                          }`}
                        >
                          {totalProfit >= 0 ? '+' : '-'}₹
                          {Math.abs(totalProfit).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    )}
                  </div>

                  {currentOrder.affiliate && (
                    <PartnerMarginCommissionCard
                      order={currentOrder}
                      totalProfit={totalProfit}
                      hasAnyGettingPrice={hasAnyGettingPrice}
                      onUpdated={(nextAmount, nextRate) => {
                        setCurrentOrder((prev) =>
                          prev.affiliateCommission
                            ? {
                                ...prev,
                                affiliateCommission: {
                                  ...prev.affiliateCommission,
                                  commissionAmount: nextAmount,
                                  commissionRate: nextRate,
                                },
                              }
                            : prev,
                        );
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Sidebar Cards (Customer & Shipping) */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 flex flex-col gap-6">
            {/* Customer & Address Card */}
            <div className="overflow-hidden rounded-3xl bg-white p-6 shadow-sm dark:bg-[#141414]">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-black dark:text-white">Shipping Details</h2>
                <div className="flex items-center gap-3">
                  {currentOrder.customer?.id && (
                    <Link
                      href={`/customers/${encodeURIComponent(currentOrder.customer.id)}`}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300"
                    >
                      View Profile
                    </Link>
                  )}
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditModalTab('customer');
                        setIsEditModalOpen(true);
                      }}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Edit Details
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">Full Name</span>
                  <span className="text-right font-bold text-black dark:text-white">
                    {currentOrder.shippingAddress.fullName || currentOrder.customer.name}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="shrink-0 text-xs font-medium text-zinc-400">Address</span>
                  <span className="max-w-[70%] text-right text-xs font-semibold break-words sm:text-sm">
                    {currentOrder.shippingAddress.building
                      ? `${currentOrder.shippingAddress.building}, `
                      : ''}
                    {currentOrder.shippingAddress.street ||
                      (currentOrder.shippingAddress as any).addressLine ||
                      'N/A'}
                  </span>
                </div>
                {currentOrder.shippingAddress.landmark && (
                  <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                    <span className="shrink-0 text-xs font-medium text-zinc-400">Landmark</span>
                    <span className="max-w-[70%] text-right text-xs font-semibold break-words">
                      {currentOrder.shippingAddress.landmark}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">City</span>
                  <span className="text-right">{currentOrder.shippingAddress.city || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">District</span>
                  <span className="text-right">
                    {currentOrder.shippingAddress.district || 'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">State</span>
                  <span className="text-right">{currentOrder.shippingAddress.state || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">Pincode</span>
                  <span className="text-right">
                    {currentOrder.shippingAddress.pincode ||
                      (currentOrder.shippingAddress as any).pinCode ||
                      'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">Mobile Number</span>
                  <span className="text-right">
                    {currentOrder.shippingAddress.phoneNumber ||
                      currentOrder.customer.phone ||
                      'N/A'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-xs font-medium text-zinc-400">Alt Number</span>
                  <span className="text-right">
                    {currentOrder.shippingAddress.altPhoneNumber ||
                      currentOrder.customer.altPhone ||
                      'N/A'}
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-3 pt-2">
                  <button
                    onClick={handleCopy}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-3 text-xs font-bold text-zinc-900 transition-all hover:bg-zinc-200 active:scale-95 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                      />
                    </svg>
                    {isCopied ? 'Copied!' : 'Copy Order Details'}
                  </button>

                  {contactMode === 'none' ? (
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => {
                          handleContactClick('whatsapp');
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#20bd5a] active:scale-95"
                      >
                        <WhatsAppIcon className="h-5 w-5" />
                        Chat
                      </button>
                      <button
                        onClick={() => {
                          handleContactClick('call');
                        }}
                        className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-xs font-bold text-white shadow-sm transition-all hover:bg-blue-700 active:scale-95"
                      >
                        <PhoneIcon className="h-5 w-5" />
                        Call
                      </button>
                    </div>
                  ) : contactMode === 'call' ? (
                    <div className="flex flex-col gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/60">
                      <div className="flex items-center justify-between px-1 pb-1">
                        <span className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                          Call which number?
                        </span>
                        <button
                          onClick={() => {
                            setContactMode('none');
                          }}
                          className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-black/5 hover:text-black dark:hover:bg-white/5 dark:hover:text-white"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                      <button
                        onClick={() => {
                          executeContact('call', primaryPhone);
                        }}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm font-bold text-black transition-colors hover:bg-zinc-100 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
                      >
                        <span>Primary</span>
                        <span>{primaryPhone}</span>
                      </button>
                      {alternatePhone && (
                        <button
                          onClick={() => {
                            executeContact('call', alternatePhone);
                          }}
                          className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm font-bold text-black transition-colors hover:bg-zinc-100 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
                        >
                          <span>Alternate</span>
                          <span>{alternatePhone}</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/60">
                      <div className="flex items-center justify-between px-1 pb-1">
                        <span className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                          WhatsApp Chat Options
                        </span>
                        <button
                          onClick={() => {
                            setContactMode('none');
                          }}
                          className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-black/5 hover:text-black dark:hover:bg-white/5 dark:hover:text-white"
                        >
                          <svg
                            className="h-4 w-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>

                      <div
                        className={`grid gap-1.5 pb-1 ${
                          alternatePhone ? 'grid-cols-2' : 'grid-cols-1'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedChatPhone(primaryPhone)}
                          className={`flex flex-col items-start rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                            selectedChatPhone === primaryPhone
                              ? 'bg-black text-white dark:bg-white dark:text-black'
                              : 'bg-white text-zinc-600 hover:bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-300'
                          }`}
                        >
                          <span className="text-[10px] font-bold uppercase opacity-70">
                            Primary
                          </span>
                          <span className="text-xs font-bold">{primaryPhone || 'N/A'}</span>
                        </button>
                        {alternatePhone && (
                          <button
                            type="button"
                            onClick={() => setSelectedChatPhone(alternatePhone)}
                            className={`flex flex-col items-start rounded-lg px-2.5 py-1.5 text-left transition-colors ${
                              selectedChatPhone === alternatePhone
                                ? 'bg-black text-white dark:bg-white dark:text-black'
                                : 'bg-white text-zinc-600 hover:bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-300'
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase opacity-70">
                              Alternate
                            </span>
                            <span className="text-xs font-bold">{alternatePhone}</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          executeContact('whatsapp', selectedChatPhone, 'status');
                        }}
                        className="flex items-center justify-between rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#20bd5a]"
                      >
                        <span>Send Order Status Message</span>
                        <span>→</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          executeContact('whatsapp', selectedChatPhone, 'empty');
                        }}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs font-bold text-black transition-colors hover:bg-zinc-100 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
                      >
                        <span>Send Empty Message</span>
                        <span>→</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Order Meta / Tracking Info Box */}
            <div className="overflow-hidden rounded-3xl bg-white p-6 shadow-sm dark:bg-[#141414]">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-black dark:text-white">Order Meta</h2>
                <div className="flex items-center gap-2">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditModalTab('fulfillment');
                        setIsEditModalOpen(true);
                      }}
                      className="text-xs font-bold text-purple-600 hover:text-purple-700 dark:text-purple-400 dark:hover:text-purple-300"
                    >
                      Full Edit
                    </button>
                  )}
                  {!isEditingMeta ? (
                    <button
                      onClick={() => {
                        setIsEditingMeta(true);
                      }}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Quick Edit
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        setIsEditingMeta(false);
                      }}
                      className="text-xs font-bold text-zinc-400 hover:text-black dark:hover:text-white"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800/60">
                  <span className="text-xs font-medium text-zinc-400">Order Date</span>
                  <span className="text-sm font-bold text-black dark:text-white">
                    {new Date(currentOrder.createdAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
                {!isEditingMeta ? (
                  <>
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800/60">
                      <span className="text-xs font-medium text-zinc-400">Seller</span>
                      <span className="text-sm font-bold text-black dark:text-white">
                        {assignedSeller || 'Unassigned'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800/60">
                      <span className="text-xs font-medium text-zinc-400">Courier</span>
                      <span className="text-sm font-bold text-black dark:text-white">
                        {courierService || 'Not Assigned'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800/60">
                      <span className="text-xs font-medium text-zinc-400">Tracking ID</span>
                      <span className="text-sm font-bold text-black dark:text-white">
                        {trackingId || 'Not Assigned'}
                      </span>
                    </div>
                    {trackingId && (
                      <a
                        href={sanitizeHref(trackingUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-3 text-xs font-bold text-zinc-900 transition-all hover:bg-zinc-200 active:scale-95 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
                      >
                        Track Package Live
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                        Seller
                      </label>
                      <CustomSelect
                        options={sellerOptions}
                        value={assignedSeller}
                        onChange={setAssignedSeller}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                        Courier Partner
                      </label>
                      <CustomSelect
                        options={courierOptions}
                        value={courierService}
                        onChange={setCourierService}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                        Tracking Number
                      </label>
                      <input
                        type="text"
                        value={trackingId}
                        onChange={(e) => {
                          setTrackingId(e.target.value);
                        }}
                        placeholder="Enter tracking ID"
                        className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-sm font-semibold text-black placeholder-black/20 transition-all outline-none focus:border-black/30 dark:border-white/10 dark:bg-[#111] dark:text-white dark:placeholder-white/20 dark:focus:border-white/30"
                      />
                    </div>
                    <button
                      onClick={() => {
                        void handleSaveTracking();
                        setIsEditingMeta(false);
                      }}
                      className="mt-2 w-full rounded-xl bg-black px-4 py-3 text-sm font-bold text-white transition-all hover:bg-black/80 active:scale-95 dark:bg-white dark:text-black dark:hover:bg-white/80"
                    >
                      {isTrackingSaved ? '✓ Saved' : 'Update Fulfillment'}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Update Status Modal */}
      {isUpdateModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4">
            <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-black/10 bg-white p-5 shadow-xl sm:p-6 dark:border-white/10 dark:bg-[#111]">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-lg font-bold text-black dark:text-white">
                  Update Order Status
                </h3>
                <button
                  onClick={() => {
                    setIsUpdateModalOpen(false);
                    setIsConfirmStockFlow(false);
                  }}
                  className="text-black/50 hover:text-black dark:text-white/50 dark:hover:text-white"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="flex flex-col gap-4">
                <div>
                  <label className="mb-2 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                    Status
                  </label>
                  <CustomSelect
                    options={[
                      { label: 'Order Placed (Pending)', value: 'pending' },
                      { label: 'Stock Check', value: 'stock_check' },
                      { label: 'Stock Confirmed', value: 'stock_confirmed' },
                      { label: 'Placed with Seller (Processing)', value: 'processing' },
                      { label: 'Shipped', value: 'shipped' },
                      { label: 'Delivered', value: 'delivered' },
                      { label: 'Cancelled', value: 'cancelled' },
                    ]}
                    value={pendingStatus}
                    onChange={setPendingStatus}
                  />
                </div>

                {(pendingStatus === 'confirmed' ||
                  pendingStatus === 'stock_confirmed' ||
                  pendingStatus === 'processing') && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-2 flex flex-col gap-4 rounded-xl border border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5"
                  >
                    <div>
                      <label className="mb-2 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                        {pendingStatus === 'processing'
                          ? 'Placed with Seller'
                          : pendingStatus === 'stock_confirmed' || pendingStatus === 'confirmed'
                            ? 'Stock Confirmed Seller'
                            : 'Assign Seller'}
                      </label>
                      <CustomSelect
                        options={sellerOptions}
                        value={tempSeller}
                        onChange={setTempSeller}
                      />
                    </div>

                    {pendingStatus === 'processing' &&
                      (() => {
                        const orderTotalAmount =
                          Number(currentOrder.finalAmount ?? currentOrder.total) || 0;
                        let enteredCount = 0;
                        const totalEnteredGettingPrice = currentOrder.items.reduce(
                          (sum, item, idx) => {
                            const val = tempGettingPrices[getItemGettingPriceKey(item, idx)];
                            const num = val !== undefined && val.trim() !== '' ? Number(val) : NaN;
                            if (!Number.isNaN(num) && num >= 0) {
                              enteredCount += 1;
                              return sum + num * (item.quantity || 1);
                            }
                            return sum;
                          },
                          0,
                        );
                        const calculatedProfit = orderTotalAmount - totalEnteredGettingPrice;

                        return (
                          <div className="flex flex-col gap-3 border-t border-black/10 pt-3 dark:border-white/10">
                            <span className="text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                              Getting Price (Per Item)
                            </span>
                            <div className="flex flex-col gap-2.5">
                              {currentOrder.items.map((item, idx) => {
                                const key = getItemGettingPriceKey(item, idx);
                                return (
                                  <div
                                    key={key}
                                    className="flex flex-col gap-1.5 rounded-xl border border-black/10 bg-white p-3 dark:border-white/10 dark:bg-[#111]"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="truncate text-xs font-bold text-black dark:text-white">
                                        {item.productName}
                                      </span>
                                      <span className="shrink-0 text-[11px] font-semibold text-black/50 dark:text-white/50">
                                        Qty: {item.quantity || 1} • Sell: ₹
                                        {Number(item.price || 0).toLocaleString('en-IN')}
                                      </span>
                                    </div>
                                    <div className="relative">
                                      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-bold text-black/40 dark:text-white/40">
                                        ₹
                                      </span>
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={tempGettingPrices[key] ?? ''}
                                        onChange={(e) =>
                                          setTempGettingPrices((prev) => ({
                                            ...prev,
                                            [key]: e.target.value,
                                          }))
                                        }
                                        placeholder="Enter getting price"
                                        className="w-full rounded-lg border border-black/10 bg-zinc-50 py-2 pr-3 pl-7 text-sm font-semibold text-black transition-all outline-none focus:border-black/30 focus:ring-2 focus:ring-black/5 dark:border-white/10 dark:bg-zinc-900 dark:text-white dark:focus:border-white/30 dark:focus:ring-white/5"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex flex-col gap-1.5 rounded-xl border border-black/10 bg-white p-3 text-xs dark:border-white/10 dark:bg-[#111]">
                              <div className="flex items-center justify-between text-black/60 dark:text-white/60">
                                <span className="font-semibold">Order Total (Selling)</span>
                                <span className="font-bold text-black dark:text-white">
                                  ₹
                                  {orderTotalAmount.toLocaleString('en-IN', {
                                    minimumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-black/60 dark:text-white/60">
                                <span className="font-semibold">Total Getting Price</span>
                                <span className="font-bold text-amber-600 dark:text-amber-400">
                                  ₹
                                  {totalEnteredGettingPrice.toLocaleString('en-IN', {
                                    minimumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center justify-between border-t border-black/10 pt-1.5 dark:border-white/10">
                                <span className="font-bold text-black dark:text-white">
                                  Estimated Profit
                                </span>
                                <span
                                  className={`text-sm font-extrabold ${
                                    enteredCount === 0
                                      ? 'text-black/40 dark:text-white/40'
                                      : calculatedProfit >= 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-red-600 dark:text-red-400'
                                  }`}
                                >
                                  {enteredCount === 0
                                    ? 'Enter getting price'
                                    : `${calculatedProfit >= 0 ? '+' : '-'}₹${Math.abs(
                                        calculatedProfit,
                                      ).toLocaleString('en-IN', {
                                        minimumFractionDigits: 2,
                                      })}`}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                  </motion.div>
                )}

                {pendingStatus === 'shipped' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="mt-2 flex flex-col gap-4 rounded-xl border border-black/5 bg-black/5 p-4 dark:border-white/5 dark:bg-white/5"
                  >
                    <div>
                      <label className="mb-2 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                        Courier Service
                      </label>
                      <CustomSelect
                        options={courierOptions}
                        value={tempCourier}
                        onChange={setTempCourier}
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-xs font-bold tracking-wider text-black/50 uppercase dark:text-white/50">
                        Tracking ID
                      </label>
                      <input
                        type="text"
                        value={tempTracking}
                        onChange={(e) => {
                          setTempTracking(e.target.value);
                        }}
                        placeholder="Enter Tracking ID"
                        className="w-full rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm font-semibold text-black transition-all outline-none focus:border-black/30 focus:ring-4 focus:ring-black/5 dark:border-white/10 dark:bg-[#111] dark:text-white dark:focus:border-white/30 dark:focus:ring-white/5"
                      />
                    </div>
                  </motion.div>
                )}

                <button
                  disabled={isUpdatingStatus}
                  onClick={async () => {
                    if (pendingStatus === 'shipped' && (!tempCourier || !tempTracking)) {
                      alert('Please enter both Courier Service and Tracking ID');
                      return;
                    }
                    const matchedSeller = rawSellers.find(
                      (s) =>
                        s.storeName === tempSeller || s.name === tempSeller || s.id === tempSeller,
                    );
                    if (
                      pendingStatus === 'confirmed' ||
                      pendingStatus === 'stock_confirmed' ||
                      pendingStatus === 'processing'
                    ) {
                      setAssignedSeller(tempSeller);
                    }
                    if (isConfirmStockFlow && pendingStatus === 'stock_confirmed') {
                      await handleConfirmStock(matchedSeller?.id ?? null);
                      return;
                    }
                    const itemGettingPrices =
                      pendingStatus === 'processing'
                        ? currentOrder.items
                            .map((item, idx) => {
                              const rawVal = tempGettingPrices[getItemGettingPriceKey(item, idx)];
                              const parsed =
                                rawVal !== undefined && rawVal.trim() !== '' ? Number(rawVal) : NaN;
                              if (!item.productId || Number.isNaN(parsed) || parsed < 0) {
                                return null;
                              }
                              return { productId: item.productId, gettingPrice: parsed };
                            })
                            .filter(
                              (entry): entry is { productId: string; gettingPrice: number } =>
                                entry !== null,
                            )
                        : undefined;
                    await updateOrderOnBackend({
                      status: pendingStatus,
                      courierPartner: pendingStatus === 'shipped' ? tempCourier : courierService,
                      trackingNumber: pendingStatus === 'shipped' ? tempTracking : trackingId,
                      sellerId: matchedSeller?.id,
                      itemGettingPrices,
                    });
                  }}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 text-sm font-bold text-white transition-all hover:bg-black/80 active:scale-95 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-white/80"
                >
                  {isUpdatingStatus
                    ? 'Saving Changes...'
                    : isConfirmStockFlow && pendingStatus === 'stock_confirmed'
                      ? 'Confirm Stock & Capture Payment'
                      : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Full Order Edit Modal */}
      <EditOrderModal
        order={currentOrder}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onOrderUpdated={handleOrderUpdated}
        initialTab={editModalTab}
        rawSellers={rawSellers}
      />

      {/* Razorpay Refund Timeline Modal */}
      <RefundTimelineModal
        order={currentOrder}
        isOpen={isRefundModalOpen}
        onClose={() => setIsRefundModalOpen(false)}
      />
    </div>
  );
}
