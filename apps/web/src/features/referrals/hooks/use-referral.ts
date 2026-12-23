'use client';
import React, { useCallback, useEffect, useMemo, useState } from 'react';

import { ClockIcon, UsersIcon, WalletIcon } from '@ff/ui';

import { fetcher } from '@/lib/api-client';

import { fetchMyReferralsAction } from '../services/referrals.actions';
import {
  type MyReferralsApiResponse,
  type ReferralMetric,
  type ReferralUser,
  type SortCriteria,
} from '../types';

export function useReferral() {
  const [copied, setCopied] = useState(false);
  const [sortCriteria, setSortCriteria] = useState<SortCriteria>('all');
  const [data, setData] = useState<MyReferralsApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const loadReferrals = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setIsUnauthorized(false);
    try {
      // Try server action first so HttpOnly auth cookies on the web origin are used
      const actionRes = await fetchMyReferralsAction();
      if (actionRes.success) {
        setData(actionRes.data);
        return;
      }

      // Fallback to client fetch (supports localStorage Bearer token or cross-origin cookie)
      try {
        const clientRes = await fetcher<MyReferralsApiResponse>('/referrals/me', {
          cache: 'no-store',
        });
        setData(clientRes);
        return;
      } catch (clientErr) {
        const status = actionRes.status;
        if (status === 401) {
          setIsUnauthorized(true);
          setError('Please sign in to view your referrals.');
        } else {
          setError(
            actionRes.error ||
              (clientErr instanceof Error ? clientErr.message : 'Failed to load referrals'),
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load referrals');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReferrals();
  }, [loadReferrals]);

  const referralCode = data?.referralCode ?? '';
  const [origin, setOrigin] = useState('https://fashionfriday.in');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const referralLink = referralCode ? `${origin}/invite/${referralCode}` : '';

  const metrics: ReferralMetric[] = useMemo(() => {
    const activated = data?.metrics.activatedAmount ?? 0;
    const inactive = data?.metrics.inactiveAmount ?? 0;
    const networkCount = data?.metrics.networkCount ?? 0;

    return [
      {
        label: 'Activated',
        value: `₹${activated.toLocaleString('en-IN')}`,
        icon: React.createElement(WalletIcon, { size: 16 }),
        color: 'text-emerald-500',
      },
      {
        label: 'Inactive',
        value: `₹${inactive.toLocaleString('en-IN')}`,
        icon: React.createElement(ClockIcon, { size: 16 }),
        color: 'text-orange-500',
      },
      {
        label: 'Network',
        value: `${networkCount} ${networkCount === 1 ? 'User' : 'Users'}`,
        icon: React.createElement(UsersIcon, { size: 16 }),
        color: 'text-foreground',
      },
    ];
  }, [data]);

  const rawUsers: ReferralUser[] = useMemo(() => data?.users ?? [], [data]);

  const sortedUsers = useMemo(() => {
    let filteredList = [...rawUsers];
    if (sortCriteria === 'active') {
      filteredList = filteredList.filter((u) => u.status === 'Active');
    } else if (sortCriteria === 'Inactive') {
      filteredList = filteredList.filter((u) => u.status === 'Inactive');
    }
    return filteredList.sort((a, b) => b.timestamp - a.timestamp);
  }, [sortCriteria, rawUsers]);

  const handleCopy = useCallback((text: string) => {
    if (!text) {
      return;
    }
    navigator.clipboard.writeText(text).catch(() => {
      // Handle or log error silently
    });
    setCopied(true);
    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }, []);

  const onShareClick = useCallback(() => {
    if (!referralLink) {
      return;
    }
    const rewardAmount = data?.rewardAmount ?? 100;

    const handleShare = async () => {
      const shareData: ShareData = {
        title: 'Fashion Friday - Style That Moves',
        text: `Hey! Check out Fashion Friday. Use my referral link to get ₹${rewardAmount} reward!`,
        url: referralLink,
      };

      if (navigator.canShare?.({ files: [] })) {
        try {
          const response = await fetch('/images/refferal/hero.png');
          const blob = await response.blob();
          const file = new File([blob], 'invite.png', { type: blob.type });
          shareData.files = [file];
        } catch {
          // Silent catch
        }
      }

      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch {
          // Silent catch
        }
      } else {
        handleCopy(referralLink);
      }
    };

    void handleShare();
  }, [referralLink, data?.rewardAmount, handleCopy]);

  return {
    copied,
    isLoading,
    error,
    isUnauthorized,
    reload: loadReferrals,
    sortCriteria,
    setSortCriteria,
    referralCode,
    referralLink,
    metrics,
    sortedUsers,
    handleCopy,
    onShareClick,
  };
}
