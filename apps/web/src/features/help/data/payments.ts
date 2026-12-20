import {
  AlertCircleIcon,
  BanknoteIcon,
  CreditCardIcon,
  type IconComponent,
  RefreshCcwIcon,
} from '@ff/ui';

export interface PaymentSection {
  id: string;
  title: string;
  icon: IconComponent;
  description: string;
  details: string[];
}

export const paymentData: PaymentSection[] = [
  {
    id: 'methods',
    title: 'Accepted Gateways',
    icon: CreditCardIcon,
    description: 'Encrypted online payments processed via Razorpay.',
    details: [
      'UPI: GPay, PhonePe, Paytm (Instant)',
      'Cards: Visa, Mastercard, RuPay & AMEX',
      'Net Banking: Supported across Indian banks',
    ],
  },
  {
    id: 'cod-security',
    title: 'COD Shipping Charge',
    icon: BanknoteIcon,
    description: 'Non-refundable ₹200 COD shipping fee (prepaid orders get free shipping).',
    details: [
      'Prepaid orders include FREE shipping; COD-eligible items require a ₹200 non-refundable COD shipping fee paid online via Razorpay (not deducted from the product price)',
      'Full product amount is payable in cash/UPI upon doorstep delivery',
      'Why we collect ₹200 upfront: it prevents fake or unverified orders—if a customer cancels or refuses a COD parcel, we lose ₹200+ in two-way courier charges (across 1,000 cancellations, that is ₹2,00,000+ in losses)',
    ],
  },
  {
    id: 'failure-protocol',
    title: 'Transaction Failures',
    icon: AlertCircleIcon,
    description: 'Standard procedure for debited but failed payments.',
    details: [
      'Auto-refund initiated by bank/gateway if order is not created',
      'Credits typically reflect within 5–7 business days',
      'Contact WhatsApp support (+91 75589 69093) with payment ID if delayed',
    ],
  },
  {
    id: 'settlements',
    title: 'Approved Claim Settlement',
    icon: RefreshCcwIcon,
    description: 'How approved return claims are settled.',
    details: [
      'Architect Wallet credit (100% of product value) for approved claims',
      'Wallet credits do not expire and can be used on future orders',
      'Approved claims require an uncut 360° unboxing video within 7 days',
    ],
  },
];
