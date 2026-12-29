export type AffiliateLogoType = 'TEXT' | 'IMAGE';
export type AffiliateStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
export type AffiliateCommissionStatus = 'PENDING' | 'RELEASED' | 'CANCELLED';
export type AffiliatePayoutStatus = 'REQUESTED' | 'PAID' | 'REJECTED';

export interface AffiliateProfileData {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  logoType: AffiliateLogoType;
  logoText: string | null;
  logoImageUrl: string | null;
  status: AffiliateStatus;
  commissionRate: number;
  maxCommissionPerOrder: number;
  upiId: string | null;
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  totalPaidOut: number;
  totalOrders: number;
  approvedAt: string | null;
  createdAt: string;
}

export interface AffiliateCommissionItem {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  buyerName: string;
  orderAmount: number;
  commissionRate: number;
  commissionAmount: number;
  status: AffiliateCommissionStatus;
  releaseAfter: string | null;
  releasedAt: string | null;
  createdAt: string;
}

export interface AffiliatePayoutItem {
  id: string;
  amount: number;
  upiId: string;
  status: AffiliatePayoutStatus;
  utrReference: string | null;
  adminNote: string | null;
  requestedAt: string;
  processedAt: string | null;
}

export interface MyAffiliateDashboardResponse {
  enrolled: boolean;
  config: {
    defaultRate: number;
    defaultMaxCommission: number;
    returnWindowDays: number;
    minPayoutAmount: number;
  };
  profile: AffiliateProfileData | null;
  commissions: AffiliateCommissionItem[];
  payouts: AffiliatePayoutItem[];
}
