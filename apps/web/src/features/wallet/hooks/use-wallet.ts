'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { fetcher } from '@/lib/api-client';

import { fetchMyWalletAction } from '../services/wallet.actions';
import type { MyWalletApiResponse, Transaction, TransactionType, WalletTotals } from '../types';

const EMPTY_TOTALS: WalletTotals = {
  total: 0,
  rewardWallet: 0,
  refundBalance: 0,
};

export function useWallet() {
  const [filter, setFilter] = useState<'all' | TransactionType>('all');
  const [data, setData] = useState<MyWalletApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const loadWallet = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setIsUnauthorized(false);
    try {
      // Try server action first so HttpOnly auth cookies on the web origin are used
      const actionRes = await fetchMyWalletAction();
      if (actionRes.success) {
        setData(actionRes.data);
        return;
      }

      // Fallback to client fetch (supports localStorage Bearer token or cross-origin cookie)
      try {
        const clientRes = await fetcher<MyWalletApiResponse>('/wallet/me', {
          cache: 'no-store',
        });
        setData(clientRes);
        return;
      } catch (clientErr) {
        if (actionRes.status === 401) {
          setIsUnauthorized(true);
          setError('Please sign in to view your wallet.');
        } else {
          setError(
            actionRes.error ||
              (clientErr instanceof Error ? clientErr.message : 'Failed to load wallet'),
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load wallet');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWallet();
  }, [loadWallet]);

  const totals: WalletTotals = useMemo(() => data?.totals ?? EMPTY_TOTALS, [data]);
  const transactions: Transaction[] = useMemo(() => data?.transactions ?? [], [data]);

  const lastSyncedLabel = useMemo(() => {
    if (!data?.updatedAt) {
      return 'Live';
    }
    const d = new Date(data.updatedAt);
    if (Number.isNaN(d.getTime())) {
      return 'Live';
    }
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
    });
  }, [data?.updatedAt]);

  const sortedLedger = useMemo(() => {
    return transactions
      .filter((t) => filter === 'all' || t.type === filter)
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [filter, transactions]);

  return {
    filter,
    setFilter,
    totals,
    transactions,
    sortedLedger,
    lastSyncedLabel,
    isLoading,
    error,
    isUnauthorized,
    reload: loadWallet,
  };
}
