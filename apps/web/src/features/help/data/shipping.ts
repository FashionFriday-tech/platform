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
    title: 'Order Processing',
    icon: ClockIcon,
    description: 'The time it takes to prepare your order for dispatch.',
    details: [
      '1–2 business days standard handling and quality check',
      'Prepaid orders receive priority dispatch',
      'Orders are fulfilled Monday to Saturday',
    ],
  },
  {
    id: 'timelines',
    title: 'Delivery Timelines',
    icon: TruckIcon,
    description: 'Estimated pan-India transit times via courier partners.',
    details: [
      'Estimated total delivery: 3–7 business days across India',
      'Metros typically arrive faster (2–4 business days after dispatch)',
      'Remote pin codes may take up to 7–10 business days',
    ],
  },
  {
    id: 'methods',
    title: 'Shipping Charges & COD',
    icon: CreditCardIcon,
    description: 'How your payment option applies to shipping.',
    details: [
      'Prepaid orders: Free pan-India shipping',
      'COD orders: ₹200 extra non-refundable COD shipping fee paid upfront via Razorpay (not included in product price); full product amount due on delivery',
      'COD courier costs are higher than standard delivery; upfront collection prevents shipping loss on cancellations/RTOs (eligible items only)',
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
