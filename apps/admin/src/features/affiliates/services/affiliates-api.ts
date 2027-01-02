import { fetcher } from '@/lib/api-client';

import {
  type AdminAffiliateDetail,
  type AdminAffiliatePayout,
  type AdminAffiliateRow,
  type AdminAffiliateStats,
  type AffiliateLogoType,
  type AffiliatePayoutStatus,
  type AffiliateStatus,
} from '../types';

export const affiliatesApi = {
  getStats: () => fetcher<AdminAffiliateStats>('/admin/affiliates/stats'),

  getAnalytics: () =>
    fetcher<{
      totalOrders: number;
      totalProductsSold: number;
      totalSales: number;
      totalCommissions: number;
      byPartner: {
        id: string;
        displayName: string;
        slug: string;
        orders: number;
        productsSold: number;
        totalSales: number;
        totalCommission: number;
      }[];
    }>('/admin/affiliates/analytics'),

  updateCommission: (commissionId: string, commissionAmount: number) =>
    fetcher<{
      id: string;
      commissionAmount: number;
      commissionRate: number;
      status: string;
    }>(`/admin/affiliates/commissions/${commissionId}`, {
      method: 'PATCH',
      body: JSON.stringify({ commissionAmount }),
    }),

  list: (params?: { status?: AffiliateStatus; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) {
      qs.set('status', params.status);
    }
    if (params?.search) {
      qs.set('search', params.search);
    }
    const query = qs.toString();
    return fetcher<AdminAffiliateRow[]>(`/admin/affiliates${query ? `?${query}` : ''}`);
  },

  getDetail: (id: string) => fetcher<AdminAffiliateDetail>(`/admin/affiliates/${id}`),

  create: (payload: {
    userIdentifier: string;
    displayName: string;
    slug?: string;
    logoType?: AffiliateLogoType;
    logoText?: string;
    logoImageUrl?: string;
    status?: AffiliateStatus;
    commissionRate?: number;
    maxCommissionPerOrder?: number;
    upiId?: string;
    note?: string;
  }) =>
    fetcher<AdminAffiliateRow>('/admin/affiliates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (
    id: string,
    payload: {
      displayName?: string;
      slug?: string;
      logoType?: AffiliateLogoType;
      logoText?: string;
      logoImageUrl?: string;
      status?: AffiliateStatus;
      tier?: 'SILVER' | 'GOLD' | 'PLATINUM' | 'ELITE' | null;
      commissionRate?: number;
      maxCommissionPerOrder?: number;
      upiId?: string;
      note?: string;
    },
  ) =>
    fetcher<AdminAffiliateRow>(`/admin/affiliates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  uploadLogo: (blob: Blob, slug: string) => {
    const formData = new FormData();
    formData.append('file', blob, `${slug || 'partner'}-logo.png`);
    if (slug) {
      formData.append('slug', slug);
    }
    return fetcher<{ url: string }>('/admin/affiliates/upload-logo', {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(30000),
    });
  },

  listPayouts: (status?: AffiliatePayoutStatus) => {
    const query = status ? `?status=${status}` : '';
    return fetcher<AdminAffiliatePayout[]>(`/admin/affiliates/payouts${query}`);
  },

  processPayout: (
    payoutId: string,
    payload: { status: 'PAID' | 'REJECTED'; utrReference?: string; adminNote?: string },
  ) =>
    fetcher<AdminAffiliatePayout>(`/admin/affiliates/payouts/${payoutId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};

export function getStorefrontAffiliateUrl(slug: string): string {
  const base =
    process.env.NEXT_PUBLIC_STOREFRONT_URL ||
    process.env.NEXT_PUBLIC_WEB_URL ||
    'https://fashionfriday.in';
  return `${base.replace(/\/$/, '')}/a/${slug}`;
}
