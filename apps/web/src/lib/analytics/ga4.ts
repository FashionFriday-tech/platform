import type { CartItem } from '@/features/cart/types';

export interface Ga4Item {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const PURCHASE_DEDUP_PREFIX = 'ff_ga4_purchased_';
const PENDING_PURCHASE_KEY = 'ff_ga4_pending_purchase';

function sendGa4Event(eventName: string, params: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !GA_MEASUREMENT_ID) {
    return;
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
    return;
  }

  // Fallback if gtag hasn't finished initializing yet
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(['event', eventName, params]);
}

export function cartItemToGa4Item(item: CartItem): Ga4Item {
  const brand = Array.isArray(item.product?.brand)
    ? item.product.brand[0]
    : typeof item.product?.brand === 'string'
      ? item.product.brand
      : undefined;

  const variantParts = [item.size, item.color].filter(
    (part) => Boolean(part) && part.toLowerCase() !== 'standard',
  );

  return {
    item_id: item.productId || item.product?.id || item.id,
    item_name: item.product?.name || 'Product',
    ...(brand ? { item_brand: brand } : {}),
    ...(variantParts.length > 0 ? { item_variant: variantParts.join(' / ') } : {}),
    price: item.product?.sellingPrice ?? 0,
    quantity: item.quantity || 1,
  };
}

export function trackViewItem(item: Ga4Item): void {
  sendGa4Event('view_item', {
    currency: 'INR',
    value: item.price ?? 0,
    items: [item],
  });
}

export function trackAddToCart(item: Ga4Item): void {
  const quantity = item.quantity ?? 1;
  const price = item.price ?? 0;
  sendGa4Event('add_to_cart', {
    currency: 'INR',
    value: price * quantity,
    items: [{ ...item, quantity }],
  });
}

export function trackBeginCheckout(items: Ga4Item[], value: number): void {
  if (items.length === 0) {
    return;
  }
  sendGa4Event('begin_checkout', {
    currency: 'INR',
    value,
    items,
  });
}

interface PendingPurchaseSnapshot {
  transactionId: string;
  value: number;
  items: Ga4Item[];
}

export function savePendingPurchaseSnapshot(
  transactionId: string,
  items: Ga4Item[],
  value: number,
): void {
  if (typeof window === 'undefined' || !transactionId) {
    return;
  }
  try {
    const payload: PendingPurchaseSnapshot = { transactionId, items, value };
    sessionStorage.setItem(PENDING_PURCHASE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function consumePendingPurchaseSnapshot(transactionId: string): Ga4Item[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = sessionStorage.getItem(PENDING_PURCHASE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as PendingPurchaseSnapshot;
    if (!transactionId || parsed.transactionId === transactionId) {
      sessionStorage.removeItem(PENDING_PURCHASE_KEY);
      return Array.isArray(parsed.items) ? parsed.items : [];
    }
  } catch {
    // ignore
  }
  return [];
}

export function trackPurchase(params: {
  transactionId: string;
  value: number;
  items: Ga4Item[];
  shipping?: number;
}): void {
  if (typeof window === 'undefined' || !params.transactionId) {
    return;
  }

  // Prevent duplicate purchase events on page refresh
  try {
    const dedupKey = `${PURCHASE_DEDUP_PREFIX}${params.transactionId}`;
    if (sessionStorage.getItem(dedupKey) === '1') {
      return;
    }
    sessionStorage.setItem(dedupKey, '1');
  } catch {
    // ignore storage errors
  }

  sendGa4Event('purchase', {
    transaction_id: params.transactionId,
    currency: 'INR',
    value: params.value,
    shipping: params.shipping ?? 0,
    items: params.items,
  });
}
