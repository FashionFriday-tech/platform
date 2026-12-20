import {
  AlertCircleIcon,
  CameraIcon,
  ClockIcon,
  CreditCardIcon,
  type IconComponent,
  MapPinIcon,
  RefreshCcwIcon,
  TruckIcon,
} from '@ff/ui';

export interface ShippingSection {
  id: string;
  title: string;
  icon: IconComponent;
  description: string;
  details: string[];
}

export const shippingData: ShippingSection[] = [
  {
    id: 'processing',
    title: 'Order Dispatch',
    icon: ClockIcon,
    description: 'The time it takes to inspect and dispatch your order.',
    details: [
      'Dispatch time: 24–48 hours after order confirmation',
      'Prepaid orders receive priority dispatch with free shipping',
      'Orders are fulfilled Monday to Saturday',
    ],
  },
  {
    id: 'timelines',
    title: 'Delivery Timelines',
    icon: TruckIcon,
    description: 'Estimated pan-India transit times after dispatch.',
    details: [
      'Delivery time: 2–7 working days after dispatch (24–48 hours)',
      'Actual arrival depends on your delivery location and local courier area serviceability',
      'Remote pin codes may take toward the upper end of the 2–7 working day window',
    ],
  },
  {
    id: 'methods',
    title: 'Shipping Charges & COD',
    icon: CreditCardIcon,
    description: 'How your payment option applies to shipping.',
    details: [
      'Prepaid orders: Free pan-India shipping',
      'COD orders (eligible items only): ₹200 non-refundable COD shipping fee paid upfront via Razorpay (not deducted from product price); full product amount due on delivery',
      'Why ₹200 upfront: collected to prevent fake orders—a cancelled/refused COD parcel costs us ₹200+ per customer in courier losses (₹2,00,000+ across 1,000 cancellations)',
    ],
  },
  {
    id: 'tracking',
    title: 'Live Tracking',
    icon: MapPinIcon,
    description: "Stay updated on your package's movement.",
    details: [
      'Tracking ID available on your Orders page after dispatch',
      'Order updates sent via notifications and WhatsApp',
      'Courier tracking activates once scanned by the carrier',
    ],
  },
  {
    id: 'exceptions',
    title: 'Delivery Exceptions',
    icon: AlertCircleIcon,
    description: 'External factors that may affect transit timelines.',
    details: [
      'Weather disruptions or regional courier delays',
      'Peak festival or sale volume',
      'Accurate delivery address and phone number are the customer’s responsibility',
    ],
  },
  {
    id: 'rto',
    title: 'Failed Delivery (RTO)',
    icon: RefreshCcwIcon,
    description: 'What happens when a package cannot be delivered.',
    details: [
      'Couriers typically attempt delivery up to 3 times before returning',
      'RTO packages require re-shipping charges to dispatch again',
      'Contact WhatsApp (+91 75589 69093) immediately for address corrections',
    ],
  },
  {
    id: 'protection',
    title: 'Transit Protection',
    icon: CameraIcon,
    description: 'Mandatory protocol for damaged or wrong-item claims.',
    details: [
      'Continuous, uncut 360° unboxing video starting from the sealed package',
      'Report damaged or wrong items within 7 days of delivery via WhatsApp',
      'Shipping label must be clearly visible at the start of the video',
    ],
  },
];
