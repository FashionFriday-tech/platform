import { type CartItem } from '@/features/cart';
import { SITE_URL } from '@/lib/seo';

export type CheckoutStep = 'cart' | 'review' | 'payment';

const DEFAULT_WHATSAPP_SUPPORT_NUMBER = '917558969093';

export function getWhatsAppSupportNumber(): string {
  const configured = process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT_NUMBER;
  if (!configured) {
    return DEFAULT_WHATSAPP_SUPPORT_NUMBER;
  }
  const digits = configured.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits || DEFAULT_WHATSAPP_SUPPORT_NUMBER;
}

export interface BuildCheckoutWhatsAppUrlParams {
  step: CheckoutStep;
  items?: CartItem[];
  totalAmount?: number;
  paymentMethod?: 'prepay' | 'cod';
  errorMessage?: string | null;
}

const STEP_LABELS: Record<CheckoutStep, string> = {
  cart: 'Shopping Bag',
  review: 'Order Review & Address',
  payment: 'Payment',
};

/**
 * Builds a pre-filled wa.me link with non-sensitive checkout context
 * (step, items with size/color/link one by one, total, and optional payment error) so support can help quickly.
 */
export function buildCheckoutWhatsAppUrl({
  step,
  items = [],
  totalAmount,
  paymentMethod,
  errorMessage,
}: BuildCheckoutWhatsAppUrlParams): string {
  const supportNumber = getWhatsAppSupportNumber();

  const itemLines = items.map((item, index) => {
    const name = item.product?.name || 'Item';
    const details: string[] = [];
    if (item.size) {
      details.push(`Size: ${item.size}`);
    }
    if (item.color) {
      details.push(`Color: ${item.color}`);
    }
    const meta = details.length > 0 ? ` (${details.join(', ')})` : '';
    const qty = item.quantity && item.quantity > 1 ? ` x${item.quantity}` : '';
    const slug = item.product?.slug;
    const link = slug ? `\n   ${SITE_URL}/product/${encodeURIComponent(slug)}` : '';
    return `${index + 1}. ${name}${meta}${qty}${link}`;
  });

  const lines: string[] = [
    `Hi Fashion Friday Team, I need help during checkout (${STEP_LABELS[step]}).`,
  ];

  if (itemLines.length > 0) {
    lines.push('');
    lines.push('Items:');
    lines.push(...itemLines);
  }

  if (typeof totalAmount === 'number' && totalAmount > 0) {
    lines.push('');
    lines.push(`Order Total: ₹${totalAmount.toLocaleString('en-IN')}`);
  }

  if (step === 'payment' && paymentMethod) {
    lines.push(
      `Payment Option: ${paymentMethod === 'cod' ? 'Cash on Delivery (₹200 Non-Refundable Shipping Fee)' : 'UPI / Online Payment'}`,
    );
  }

  if (errorMessage) {
    lines.push(`Issue faced: ${errorMessage}`);
  }

  const encoded = encodeURIComponent(lines.join('\n'));
  return `https://wa.me/${supportNumber}?text=${encoded}`;
}
