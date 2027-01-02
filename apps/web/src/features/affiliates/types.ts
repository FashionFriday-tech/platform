export type AffiliateLogoType = 'TEXT' | 'IMAGE';
export type AffiliateStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
export type AffiliateCommissionStatus = 'PENDING' | 'RELEASED' | 'CANCELLED';
export type AffiliatePayoutStatus = 'REQUESTED' | 'PAID' | 'REJECTED';

export type AffiliateTier = 'SILVER' | 'GOLD' | 'PLATINUM' | 'ELITE';

export interface AffiliateProfileData {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  logoType: AffiliateLogoType;
  logoText: string | null;
  logoImageUrl: string | null;
  status: AffiliateStatus;
  tier?: AffiliateTier | null;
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

export interface AffiliateOrderProduct {
  id: string;
  name: string;
  image: string;
  quantity: number;
}

export interface AffiliateDailyTrendPoint {
  date: string;
  visitors: number;
  clicks: number;
  orders: number;
  earnings: number;
}

export interface AffiliateAnalyticsSummary {
  totalVisitors: number;
  totalClicks: number;
  trends: AffiliateDailyTrendPoint[];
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
  items?: AffiliateOrderProduct[];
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
  analytics?: AffiliateAnalyticsSummary;
  commissions: AffiliateCommissionItem[];
  payouts: AffiliatePayoutItem[];
}
