export type PromoDiscountType = 'PERCENTAGE' | 'FLAT';

export interface PromoStats {
  totalUses: number;
  uniqueUsers: number;
  totalDiscountGiven: number;
  totalRevenue: number;
}

export interface PromoCodeItem {
  id: string;
  code: string;
  description: string | null;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  allowMultiplePerUser: boolean;
  maxPerUser: number | null;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  stats: PromoStats;
}

export interface PromoRedemptionItem {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  discountAmount: number;
  orderTotal: number;
  createdAt: string;
}

export interface PromoCodeDetail extends PromoCodeItem {
  redemptions: PromoRedemptionItem[];
}
