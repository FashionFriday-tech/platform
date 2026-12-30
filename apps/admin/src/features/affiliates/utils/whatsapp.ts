import { getStorefrontAffiliateUrl } from '../services/affiliates-api';

interface AffiliateMessageTarget {
  displayName: string;
  slug: string;
  commissionRate: number;
  maxCommissionPerOrder: number;
  user: {
    name: string;
    phone: string;
  };
}

function normalizeWhatsAppPhone(rawPhone: string): string {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

export function buildAffiliateApprovedWhatsAppUrl(aff: AffiliateMessageTarget): string {
  const phone = normalizeWhatsAppPhone(aff.user.phone);
  const storeUrl = getStorefrontAffiliateUrl(aff.slug);
  const firstName = (aff.user.name || '').trim().split(/\s+/)[0] || 'Partner';

  const message = [
    `Hi ${firstName}!`,
    ``,
    `Congratulations! Your *Fashion Friday Partner (FF Partners)* application for *${aff.displayName}* has been *APPROVED*.`,
    ``,
    `Your Partner Store Link:`,
    storeUrl,
    ``,
    `Commission Details:`,
    `• Rate: ${aff.commissionRate}% per order (up to ₹${aff.maxCommissionPerOrder}/order)`,
    ``,
    `Start sharing your link or any product link from Fashion Friday to earn on every order. Welcome to the team!`,
  ].join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildStoreNameChangeWhatsAppUrl(
  aff: AffiliateMessageTarget,
  customReason?: string,
): string {
  const phone = normalizeWhatsAppPhone(aff.user.phone);
  const firstName = (aff.user.name || '').trim().split(/\s+/)[0] || 'Partner';
  const reasonLine = customReason?.trim()
    ? `Reason: ${customReason.trim()}`
    : `Some store names are not eligible under our partner branding guidelines.`;

  const message = [
    `Hi ${firstName},`,
    ``,
    `Thank you for applying to *Fashion Friday Partners (FF Partners)*.`,
    ``,
    `We reviewed your application for *"${aff.displayName}"* (/a/${aff.slug}), and we need you to *change your store name* before we can keep it active.`,
    reasonLine,
    ``,
    `Please reply with your preferred new store name (and logo if you'd like to update it), and we'll update your partner account right away.`,
  ].join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
