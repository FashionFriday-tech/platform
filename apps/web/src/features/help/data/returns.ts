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
      'Window: Within 7 days from the delivery timestamp (T&C apply; not applicable to all products)',
      'Damaged / Wrong Items Only: Returns are strictly for damaged, defective, or wrong items—not for change of mind',
      'How to Initiate: Send your order ID & unboxing video on WhatsApp (+91 75589 69093)',
      'Proof Required: Continuous, uncut 360° unboxing video showing the sealed package & label',
      'Customer-Side Errors: If the customer selected the wrong product, color, or size, the customer bears the return/exchange shipping cost (eligible products only)',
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
      'The ₹200 COD fee is a non-refundable shipping charge—not an advance deducted from the product price',
      'Collected to prevent fake orders: a cancelled/refused COD parcel costs ₹200+ per customer (₹2,00,000+ across 1,000 cancellations)',
      'Prepaid orders enjoy free shipping; COD is available only on eligible products',
    ],
  },
  {
    id: 'logistics-cost',
    title: 'Shipping Responsibility',
    icon: TruckIcon,
    description: 'Clarity on who bears the transit costs.',
    points: [
      'Our Side: If the item is damaged, defective, or wrong from our side (verified by a 360° uncut unboxing video), we cover the replacement shipping cost',
      'Customer Side: If the customer selected the wrong product, color, or size, the customer bears the return/exchange shipping cost',
      'Eligibility: Returns and exchanges are subject to T&C and are not applicable to all products',
      'Verification: Videos with cuts, edits, or missing sealed-label footage will be rejected',
    ],
  },
];
