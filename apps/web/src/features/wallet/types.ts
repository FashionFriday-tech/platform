export type TransactionType = 'reward' | 'refund' | 'purchase';

export interface Transaction {
  id: string;
  type: TransactionType;
  walletType?: 'REFUND' | 'REWARD';
  amount: number;
  date: string;
  status: 'completed' | 'pending' | 'failed';
  description: string;
  referenceId?: string | null;
  timestamp: number;
}

export interface WalletTotals {
  total: number;
  refundBalance: number;
  rewardWallet: number;
}

export interface MyWalletApiResponse {
  totals: WalletTotals;
  updatedAt: string | null;
  transactions: Transaction[];
}
