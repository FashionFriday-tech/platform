import type React from 'react';

export interface ReferralUser {
  id: string;
  name: string;
  date: string;
  status: 'Active' | 'Inactive';
  rewardAmount: number;
  timestamp: number;
}

export interface ReferralMetric {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}

export type SortCriteria = 'all' | 'active' | 'Inactive';

export interface MyReferralsApiResponse {
  referralCode: string;
  rewardAmount: number;
  returnWindowDays: number;
  metrics: {
    activatedAmount: number;
    inactiveAmount: number;
    networkCount: number;
  };
  users: ReferralUser[];
}
