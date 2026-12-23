export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned'
  | (string & {});

export interface OrderItem {
  id: string;
  productId?: string;
  productSlug?: string | null;
  slug?: string | null;
  name: string;
  price: number;
  size: string;
  image: string;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  statusLabel?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  finalAmount?: number | string;
  totalAmount?: number | string;
  refundedAmount?: number | string;
  advanceAmount?: number | string;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  createdAt: string | Date;
  date?: string;
  origin?: string;
  destination?: string;
  shippingAddress?: any;
  items: OrderItem[];
  totalPrice?: number;
  courierPartner?: string;
  trackingNumber?: string;
}
