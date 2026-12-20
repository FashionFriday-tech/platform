import {
  BoxIcon,
  CameraIcon,
  CreditCardIcon,
  GavelIcon,
  type IconComponent,
  InfoIcon,
  RefreshCcwIcon,
  ShieldCheckIcon,
  TruckIcon,
  UserCheckIcon,
} from '@ff/ui';

export interface TermItem {
  id: string;
  title: string;
  desc: string;
  icon: IconComponent;
  content: string;
}

export const termsData: TermItem[] = [
  {
    id: '01',
    title: 'Acceptance & Eligibility',
    desc: 'System Access Protocol',
    icon: UserCheckIcon,
    content:
      'By accessing this platform, social checkouts, or WhatsApp orders, you agree to these terms. You must be 18+ or have guardian consent. All provided information must be accurate.',
  },
  {
    id: '02',
    title: 'Product Representation',
    desc: 'Visual & Sizing Advisory',
    icon: BoxIcon,
    content:
      'Images are for reference only. Minor color/texture variances exist due to lighting. Size guides are advisory. Accessories in photography are not included.',
  },
  {
    id: '03',
    title: 'Quality Tier Disclosure',
    desc: 'Manufacturing Classification',
    icon: InfoIcon,
    content:
      'Quality grades (OG, Surplus, UA, etc.) are internal classifications. These are non-retail grades and are not brand-authorized. You acknowledge the tier selected.',
  },
  {
    id: '04',
    title: 'The Unboxing Mandate',
    desc: 'Mandatory Verification',
    icon: CameraIcon,
    content:
      'Strict Requirement: Continuous, uncut 360° unboxing video starting from the sealed package is mandatory for any claim. No video = No return/replacement.',
  },
  {
    id: '05',
    title: 'Pricing & Payment',
    desc: 'Transaction Protocols',
    icon: CreditCardIcon,
    content:
      'Prices change without notice. Failed payments cancel orders. We use secure third-party gateways. Taxes and shipping are finalized at checkout.',
  },
  {
    id: '06',
    title: 'COD Shipping Charge',
    desc: 'Non-Refundable ₹200 Fee',
    icon: ShieldCheckIcon,
    content:
      'Prepaid orders include free shipping. COD-eligible orders require a ₹200 non-refundable COD shipping fee paid online via Razorpay (NOT deducted from the product price; full product amount is due on delivery). We collect this to prevent fake orders—refused or cancelled COD parcels cost ₹200+ per customer (₹2,00,000+ across 1,000 cancellations).',
  },
  {
    id: '07',
    title: 'Shipping & Logistics',
    desc: '24–48h Dispatch • 2–7 Working Days',
    icon: TruckIcon,
    content:
      'Orders are dispatched within 24–48 hours. Delivery takes 2–7 working days after dispatch depending on your location and local courier serviceability. Weather or courier disruptions are beyond our control. Address accuracy is the customer’s responsibility.',
  },
  {
    id: '08',
    title: 'Returns & Exchanges',
    desc: 'Damaged / Wrong Items • T&C Apply',
    icon: RefreshCcwIcon,
    content:
      'Returns apply only to damaged, defective, or wrong items (not applicable to all products; T&C apply). Report within 7 days of delivery via WhatsApp (+91 75589 69093) with an uncut 360° unboxing video. Our-side errors: we cover replacement shipping. Customer-side issues (wrong product, color, or size selected): customer bears return/exchange shipping where eligible.',
  },
  {
    id: '09',
    title: 'Order Cancellation',
    desc: 'System Rights',
    icon: GavelIcon,
    content:
      'Confirmation is not acceptance. We reserve the right to cancel orders due to stock errors, pricing glitches, or fraud detection flags.',
  },
];
