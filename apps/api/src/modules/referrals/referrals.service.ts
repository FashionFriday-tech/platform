import {
  OrderStatus,
  Prisma,
  ReferralRewardStatus,
  WalletTransactionStatus,
  WalletType,
} from '@ff/database';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';

import { PrismaService } from '../../database/prisma.service';

export interface ReferralActivityItem {
  id: string;
  name: string;
  date: string;
  status: 'Active' | 'Inactive';
  rewardAmount: number;
  timestamp: number;
}

export interface MyReferralsResponse {
  referralCode: string;
  rewardAmount: number;
  returnWindowDays: number;
  metrics: {
    activatedAmount: number;
    inactiveAmount: number;
    networkCount: number;
  };
  users: ReferralActivityItem[];
}

@Injectable()
export class ReferralsService {
  private readonly logger = new Logger(ReferralsService.name);
  readonly rewardAmount: number;
  readonly returnWindowDays: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const rawReward = Number(this.configService.get('REFERRAL_REWARD_AMOUNT', 100));
    const rawDays = Number(this.configService.get('REFERRAL_RETURN_WINDOW_DAYS', 7));
    this.rewardAmount = Number.isFinite(rawReward) && rawReward >= 0 ? rawReward : 100;
    this.returnWindowDays = Number.isFinite(rawDays) && rawDays >= 0 ? rawDays : 7;
  }

  /**
   * Formats a full name into privacy-safe "First L." format.
   */
  private formatDisplayName(fullName?: string | null): string {
    const trimmed = (fullName || '').trim();
    if (!trimmed) {
      return 'Customer';
    }
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) {
      return parts[0];
    }
    return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
  }

  private formatShortDate(date: Date): string {
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yy = String(date.getFullYear()).slice(-2);
    return `${dd}/${mm}/${yy}`;
  }

  /**
   * Generates a unique, human-friendly referral code (e.g. FF-A1B2C3).
   */
  private generateCandidateCode(name?: string): string {
    const cleanPrefix = (name || '')
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .slice(0, 4);
    const prefix = cleanPrefix.length >= 2 ? cleanPrefix : 'FF';
    const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `${prefix}-${randomPart}`;
  }

  /**
   * Ensures a user has a Referral record with a unique referralCode.
   * Safe against concurrent calls via unique constraint retry.
   */
  async ensureReferralRecord(userId: string, name?: string, referredByUserId?: string | null) {
    const existing = await this.prisma.db.referral.findUnique({
      where: { userId },
    });
    if (existing) {
      return existing;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = this.generateCandidateCode(name);
      try {
        return await this.prisma.db.referral.create({
          data: {
            userId,
            referralCode: code,
            referredBy: referredByUserId && referredByUserId !== userId ? referredByUserId : null,
          },
        });
      } catch (err: any) {
        if (err?.code === 'P2002') {
          // Either userId already created concurrently or referralCode collided
          const concurrent = await this.prisma.db.referral.findUnique({ where: { userId } });
          if (concurrent) {
            return concurrent;
          }
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to generate unique referral code');
  }

  /**
   * Public validation for /invite/[code] landing page.
   * Returns only non-PII metadata.
   */
  async validateCode(code: string) {
    const normalized = code.trim().toUpperCase();
    if (!normalized || normalized.length < 4 || normalized.length > 24) {
      return { valid: false, rewardAmount: this.rewardAmount };
    }

    const referral = await this.prisma.db.referral.findUnique({
      where: { referralCode: normalized },
      select: {
        referralCode: true,
        user: { select: { name: true, accountStatus: true } },
      },
    });

    if (referral?.user.accountStatus !== 'ACTIVE') {
      return { valid: false, rewardAmount: this.rewardAmount };
    }

    const firstName = referral.user.name.trim().split(/\s+/)[0] || 'A friend';
    return {
      valid: true,
      referralCode: referral.referralCode,
      referrerFirstName: firstName,
      rewardAmount: this.rewardAmount,
    };
  }

  /**
   * Attributes a newly signed-up user to a referrer if a valid referralCode was provided.
   * Never throws on invalid referralCode so signup is never blocked.
   */
  async attributeOnSignup(newUserId: string, newUserName: string, referralCode?: string) {
    let referrerId: string | null = null;

    if (referralCode && referralCode.trim().length >= 4) {
      const normalized = referralCode.trim().toUpperCase();
      const referrer = await this.prisma.db.referral.findUnique({
        where: { referralCode: normalized },
        select: { userId: true, user: { select: { accountStatus: true } } },
      });

      if (referrer && referrer.userId !== newUserId && referrer.user.accountStatus === 'ACTIVE') {
        referrerId = referrer.userId;
      }
    }

    return this.ensureReferralRecord(newUserId, newUserName, referrerId);
  }

  /**
   * Option A:
   * - Fetches the user's own Referral record (creates lazily if missing)
   * - Fetches all referred users (via Referral.referredBy) + their ReferralReward (if they placed an order)
   * - Users who only created an account (no order) OR have a PENDING reward -> Inactive (locked)
   * - Users with a RELEASED reward -> Active (credited to Wallet.rewardBalance)
   */
  async getMyReferrals(userId: string, userName?: string): Promise<MyReferralsResponse> {
    const myReferral = await this.ensureReferralRecord(userId, userName);

    const [referredUsers, rewards] = await Promise.all([
      this.prisma.db.referral.findMany({
        where: { referredBy: userId },
        select: {
          userId: true,
          createdAt: true,
          user: { select: { name: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.db.referralReward.findMany({
        where: { referrerId: userId },
        select: {
          referredUserId: true,
          rewardAmount: true,
          status: true,
          createdAt: true,
          releasedAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
    ]);

    // Map latest non-cancelled reward (or latest reward) per referredUserId
    const rewardByUser = new Map<string, (typeof rewards)[number]>();
    for (const r of rewards) {
      const existing = rewardByUser.get(r.referredUserId);
      if (
        !existing ||
        (existing.status === ReferralRewardStatus.CANCELLED &&
          r.status !== ReferralRewardStatus.CANCELLED)
      ) {
        rewardByUser.set(r.referredUserId, r);
      }
    }

    let activatedAmount = 0;
    let inactiveAmount = 0;

    const users: ReferralActivityItem[] = referredUsers.map((ref) => {
      const reward = rewardByUser.get(ref.userId);
      const isReleased = reward?.status === ReferralRewardStatus.RELEASED;
      const isCancelled = reward?.status === ReferralRewardStatus.CANCELLED;
      const amount = reward ? Number(reward.rewardAmount) : this.rewardAmount;

      if (isReleased) {
        activatedAmount += amount;
      } else if (!isCancelled) {
        // Signed up only OR order is PENDING delivery / return window
        inactiveAmount += amount;
      }

      const eventDate = isReleased && reward.releasedAt ? reward.releasedAt : ref.createdAt;
      return {
        id: ref.userId,
        name: this.formatDisplayName(ref.user.name),
        date: this.formatShortDate(eventDate),
        status: isReleased ? 'Active' : 'Inactive',
        rewardAmount: amount,
        timestamp: eventDate.getTime(),
      };
    });

    return {
      referralCode: myReferral.referralCode,
      rewardAmount: this.rewardAmount,
      returnWindowDays: this.returnWindowDays,
      metrics: {
        activatedAmount,
        inactiveAmount,
        networkCount: referredUsers.length,
      },
      users,
    };
  }

  /**
   * Called when a user places an order.
   * Creates a PENDING ReferralReward ONLY if:
   * 1. The user was referred (Referral.referredBy != null)
   * 2. They have no existing PENDING or RELEASED ReferralReward (first qualifying order)
   */
  async createPendingRewardForOrder(
    tx: Prisma.TransactionClient,
    referredUserId: string,
    orderId: string,
  ): Promise<void> {
    const referral = await tx.referral.findUnique({
      where: { userId: referredUserId },
      select: { referredBy: true },
    });

    if (!referral?.referredBy || referral.referredBy === referredUserId) {
      return;
    }

    const existingActiveOrPending = await tx.referralReward.findFirst({
      where: {
        referredUserId,
        status: { in: [ReferralRewardStatus.PENDING, ReferralRewardStatus.RELEASED] },
      },
      select: { id: true },
    });

    if (existingActiveOrPending) {
      return;
    }

    await tx.referralReward.create({
      data: {
        referrerId: referral.referredBy,
        referredUserId,
        orderId,
        rewardAmount: this.rewardAmount,
        status: ReferralRewardStatus.PENDING,
      },
    });
  }

  /**
   * Called when an order transitions to DELIVERED.
   * Sets releaseAfter = now + returnWindowDays so the reward unlocks only after the return period.
   */
  async scheduleReleaseOnDelivery(
    tx: Prisma.TransactionClient | PrismaService['db'],
    orderId: string,
  ): Promise<void> {
    const days =
      Number.isFinite(this.returnWindowDays) && this.returnWindowDays >= 0
        ? this.returnWindowDays
        : 7;
    const releaseAfter = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    await tx.referralReward.updateMany({
      where: {
        orderId,
        status: ReferralRewardStatus.PENDING,
        releaseAfter: null,
      },
      data: { releaseAfter },
    });
  }

  /**
   * Called when an order is cancelled or fully refunded.
   * Cancels any PENDING referral reward for that order.
   */
  async cancelRewardForOrder(
    tx: Prisma.TransactionClient | PrismaService['db'],
    orderId: string,
  ): Promise<void> {
    await tx.referralReward.updateMany({
      where: {
        orderId,
        status: ReferralRewardStatus.PENDING,
      },
      data: { status: ReferralRewardStatus.CANCELLED },
    });
  }

  /**
   * Processes due PENDING rewards whose return window has elapsed.
   * Uses atomic conditional update + Prisma transaction to guarantee idempotency.
   */
  async releaseDueRewards(batchSize = 100): Promise<{ released: number; cancelled: number }> {
    const now = new Date();
    const dueRewards = await this.prisma.db.referralReward.findMany({
      where: {
        status: ReferralRewardStatus.PENDING,
        releaseAfter: { lte: now },
      },
      select: {
        id: true,
        referrerId: true,
        orderId: true,
        rewardAmount: true,
      },
      take: batchSize,
      orderBy: { releaseAfter: 'asc' },
    });

    let released = 0;
    let cancelled = 0;

    for (const reward of dueRewards) {
      try {
        const result = await this.prisma.db.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { id: reward.orderId },
            select: { status: true, refundedAmount: true },
          });

          // If order is missing, cancelled, or refunded during return window -> cancel reward
          if (order?.status !== OrderStatus.DELIVERED || Number(order.refundedAmount) > 0) {
            const updated = await tx.referralReward.updateMany({
              where: { id: reward.id, status: ReferralRewardStatus.PENDING },
              data: { status: ReferralRewardStatus.CANCELLED },
            });
            return updated.count > 0 ? 'cancelled' : 'skipped';
          }

          // Atomically claim PENDING -> RELEASED
          const claimed = await tx.referralReward.updateMany({
            where: { id: reward.id, status: ReferralRewardStatus.PENDING },
            data: {
              status: ReferralRewardStatus.RELEASED,
              releasedAt: new Date(),
            },
          });

          if (claimed.count === 0) {
            return 'skipped';
          }

          // Update referrer stats
          await tx.referral.update({
            where: { userId: reward.referrerId },
            data: {
              totalReferrals: { increment: 1 },
              totalEarned: { increment: reward.rewardAmount },
            },
          });

          // Upsert wallet & credit rewardBalance
          await tx.wallet.upsert({
            where: { userId: reward.referrerId },
            create: {
              userId: reward.referrerId,
              rewardBalance: reward.rewardAmount,
            },
            update: {
              rewardBalance: { increment: reward.rewardAmount },
            },
          });

          await tx.walletTransaction.create({
            data: {
              userId: reward.referrerId,
              type: WalletType.REWARD,
              amount: reward.rewardAmount,
              reason: 'Referral reward released after return window',
              status: WalletTransactionStatus.COMPLETED,
              referenceId: reward.id,
            },
          });

          return 'released';
        });

        if (result === 'released') {
          released++;
        }
        if (result === 'cancelled') {
          cancelled++;
        }
      } catch (err) {
        this.logger.error(`Failed to process referral reward ${reward.id}:`, err);
      }
    }

    return { released, cancelled };
  }
}
