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
