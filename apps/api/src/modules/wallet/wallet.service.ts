import { WalletTransactionStatus, WalletType } from '@ff/database';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

export interface WalletTransactionItem {
  id: string;
  type: 'reward' | 'refund' | 'purchase';
  walletType: WalletType;
  amount: number;
  date: string;
  status: 'completed' | 'pending' | 'failed';
  description: string;
  referenceId: string | null;
  timestamp: number;
}

export interface MyWalletResponse {
  totals: {
    total: number;
    refundBalance: number;
    rewardWallet: number;
  };
  updatedAt: string | null;
  transactions: WalletTransactionItem[];
}

@Injectable()
export class WalletService {
  constructor(private readonly prisma: PrismaService) {}

  private formatDate(date: Date): string {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  private mapStatus(status: WalletTransactionStatus): 'completed' | 'pending' | 'failed' {
    switch (status) {
      case WalletTransactionStatus.COMPLETED:
        return 'completed';
      case WalletTransactionStatus.FAILED:
        return 'failed';
      case WalletTransactionStatus.PENDING:
      default:
        return 'pending';
    }
  }

  async getMyWallet(userId: string): Promise<MyWalletResponse> {
    const [wallet, rows] = await Promise.all([
      this.prisma.db.wallet.findUnique({
        where: { userId },
        select: {
          refundBalance: true,
          rewardBalance: true,
          updatedAt: true,
        },
      }),
      this.prisma.db.walletTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          type: true,
          amount: true,
          reason: true,
          status: true,
          referenceId: true,
          createdAt: true,
        },
      }),
    ]);

    const refundBalance = wallet ? Number(wallet.refundBalance) : 0;
    const rewardWallet = wallet ? Number(wallet.rewardBalance) : 0;

    const transactions: WalletTransactionItem[] = rows.map((row) => {
      const amount = Number(row.amount);
      const txType: WalletTransactionItem['type'] =
        amount < 0 ? 'purchase' : row.type === WalletType.REFUND ? 'refund' : 'reward';

      return {
        id: row.id,
        type: txType,
        walletType: row.type,
        amount,
        date: this.formatDate(row.createdAt),
        status: this.mapStatus(row.status),
        description: row.reason,
        referenceId: row.referenceId,
        timestamp: row.createdAt.getTime(),
      };
    });

    return {
      totals: {
        total: refundBalance + rewardWallet,
        refundBalance,
        rewardWallet,
      },
      updatedAt: wallet ? wallet.updatedAt.toISOString() : null,
      transactions,
    };
  }
}
