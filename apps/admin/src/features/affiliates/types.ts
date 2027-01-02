export type AffiliateLogoType = 'TEXT' | 'IMAGE';
export type AffiliateStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
export type AffiliateCommissionStatus = 'PENDING' | 'RELEASED' | 'CANCELLED';
export type AffiliatePayoutStatus = 'REQUESTED' | 'PAID' | 'REJECTED';

export interface AdminAffiliateStats {
  totalAffiliates: number;
  pendingApplications: number;
  approvedAffiliates: number;
  pendingPayouts: number;
  totalPaidOut: number;
  totalEarned: number;
  pendingBalance: number;
  availableBalance: number;
}

export interface AdminAffiliateUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt?: string;
}

export interface AdminAffiliateRow {
  id: string;
  userId: string;
  slug: string;
  displayName: string;
  logoType: AffiliateLogoType;
  logoText: string | null;
  logoImageUrl: string | null;
  status: AffiliateStatus;
  tier?: 'SILVER' | 'GOLD' | 'PLATINUM' | 'ELITE' | null;
  commissionRate: number;
  maxCommissionPerOrder: number;
  upiId: string | null;
  note: string | null;
  availableBalance: number;
  pendingBalance: number;
  totalEarned: number;
  totalPaidOut: number;
  totalOrders: number;
  approvedAt: string | null;
  createdAt: string;
  user: AdminAffiliateUser;
  commissionsCount?: number;
  payoutsCount?: number;
}

export interface AdminAffiliateCommission {
  id: string;
  orderId: string;
  buyerId: string;
  buyerNameSnapshot: string;
  orderAmount: number;
  commissionRate: number;
  commissionAmount: number;
  status: AffiliateCommissionStatus;
  releaseAfter: string | null;
  releasedAt: string | null;
  createdAt: string;
  order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    finalAmount: number;
    createdAt: string;
    items?: { id: string; name: string; image: string; quantity: number }[];
  };
}

export interface AdminAffiliatePayout {
  id: string;
  affiliateId: string;
  amount: number;
  upiId: string;
  status: AffiliatePayoutStatus;
  utrReference: string | null;
  adminNote: string | null;
  requestedAt: string;
  processedAt: string | null;
  affiliate?: {
    id: string;
    displayName: string;
    slug: string;
    user: { name: string; phone: string; email: string };
  };
}

export interface AdminAffiliateDetail extends AdminAffiliateRow {
  analytics?: { totalVisitors: number; totalClicks: number };
  commissions: AdminAffiliateCommission[];
  payoutRequests: AdminAffiliatePayout[];
}
