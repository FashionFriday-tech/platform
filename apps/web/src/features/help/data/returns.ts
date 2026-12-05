import { FileCheckIcon, type IconComponent, ShieldAlertIcon, TruckIcon, WalletIcon } from '@ff/ui';

export interface PolicySection {
  id: string;
  title: string;
  icon: IconComponent;
  description: string;
  points: string[];
}

export const returnsData: PolicySection[] = [
  {
    id: 'eligibility',
    title: 'Return Eligibility',
    icon: FileCheckIcon,
    description: 'Standard criteria for a successful return request.',
    points: [
      'Window: Within 7 days from the delivery timestamp',
      'Approved Reasons Only: Damaged/defective item or wrong product/item sent from our side',
      'How to Initiate: Send your order ID & unboxing video on WhatsApp (+91 75589 69093)',
      'Proof Required: Continuous, uncut 360° unboxing video showing the sealed package & label',
      'Not Eligible: Customer-side issues (change of mind, fit/preference, etc.) cannot be returned due to shipping & handling costs',
      'Condition: Unused, unwashed, with all original tags & packaging intact',
    ],
  },
  {
    id: 'refund-wallet',
    title: 'Wallet-First Refunds',
    icon: WalletIcon,
    description: 'Our streamlined settlement process via Store Credits.',
    points: [
      '100% of the product value is credited to your Architect Wallet',
      'Credits never expire and can be used on any future purchase',
      'Direct bank/source refunds are not available under our protocol',
    ],
  },
  {
    id: 'cod-protocol',
    title: 'COD Fee Policy',
    icon: ShieldAlertIcon,
    description: 'Transparency regarding Cash on Delivery logistics.',
    points: [
      'The COD fee is a non-refundable service charge for courier handling',
      'This fee is paid in advance to secure the slot and prevent RTOs',
      'It is separate from the product price and is never refundable',
    ],
  },
  {
    id: 'logistics-cost',
    title: 'Shipping Responsibility',
    icon: TruckIcon,
    description: 'Clarity on who bears the transit costs.',
    points: [
      'Customer Side: Returns are not accepted for customer-side issues due to shipping & handling costs; shipping is deducted for cancellations/RTOs',
      'Our Side: We cover all costs for damaged items or wrong products sent from our side (with 360° uncut unboxing video)',
      'Exchanges (Select Products Only): Not applicable on all products. Where eligible, the customer bears the full two-way shipping cost (return delivery + resend packaging & shipping charges)',
      'Verification: Videos with cuts, edits, or missing sealed-label footage will be rejected',
    ],
  },
];
