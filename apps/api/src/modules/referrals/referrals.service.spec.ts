import {
  OrderStatus,
  ReferralRewardStatus,
  WalletTransactionStatus,
  WalletType,
} from '@ff/database';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';

import { PrismaService } from '../../database/prisma.service';
import { ReferralsService } from './referrals.service';

describe('ReferralsService', () => {
  let service: ReferralsService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      db: {
        $transaction: jest.fn((cb) => cb(prismaMock.db)),
        referral: {
          findUnique: jest.fn(),
          findMany: jest.fn(),
          create: jest.fn(),
          update: jest.fn(),
        },
        referralReward: {
          findFirst: jest.fn(),
          findMany: jest.fn(),
          create: jest.fn(),
          updateMany: jest.fn(),
        },
        order: {
          findUnique: jest.fn(),
        },
        wallet: {
          upsert: jest.fn(),
        },
        walletTransaction: {
          create: jest.fn(),
        },
      },
    };

    const configMock = {
      get: jest.fn((_key: string, defaultVal: unknown) => defaultVal),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReferralsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock },
      ],
    }).compile();

    service = module.get<ReferralsService>(ReferralsService);
  });

  describe('validateCode', () => {
    it('returns valid=true with only first name for active referrer', async () => {
      prismaMock.db.referral.findUnique.mockResolvedValue({
        referralCode: 'AJMA-1234AB',
        user: { name: 'Ajmal Khan', accountStatus: 'ACTIVE' },
      });

      const res = await service.validateCode('ajma-1234ab');
      expect(res).toEqual({
        valid: true,
        referralCode: 'AJMA-1234AB',
        referrerFirstName: 'Ajmal',
        rewardAmount: 100,
      });
    });

    it('returns valid=false for inactive or missing referrer', async () => {
      prismaMock.db.referral.findUnique.mockResolvedValue(null);
      expect(await service.validateCode('NOPE-0000')).toEqual({
        valid: false,
        rewardAmount: 100,
      });
    });
  });

  describe('attributeOnSignup', () => {
    it('blocks self-referral', async () => {
      prismaMock.db.referral.findUnique
        .mockResolvedValueOnce({ userId: 'user-1', user: { accountStatus: 'ACTIVE' } })
        .mockResolvedValueOnce(null);
      prismaMock.db.referral.create.mockResolvedValue({ userId: 'user-1', referredBy: null });

      await service.attributeOnSignup('user-1', 'Ajmal', 'AJMA-1234AB');

      expect(prismaMock.db.referral.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-1',
            referredBy: null,
          }),
        }),
      );
    });
  });

  describe('getMyReferrals (Option A)', () => {
    it('shows signup-only and pending-order referrals as Inactive, and released as Active', async () => {
      prismaMock.db.referral.findUnique.mockResolvedValue({
        userId: 'referrer-1',
        referralCode: 'REFR-AABBCC',
      });
      prismaMock.db.referral.findMany.mockResolvedValue([
        { userId: 'u-signup-only', createdAt: new Date('2026-01-10'), user: { name: 'Fredy Sam' } },
        { userId: 'u-pending', createdAt: new Date('2026-01-11'), user: { name: 'Aditi Rao' } },
        { userId: 'u-released', createdAt: new Date('2026-01-12'), user: { name: 'Sana Khan' } },
      ]);
      prismaMock.db.referralReward.findMany.mockResolvedValue([
        {
          referredUserId: 'u-pending',
          rewardAmount: 100,
          status: ReferralRewardStatus.PENDING,
          createdAt: new Date('2026-01-11'),
          releasedAt: null,
        },
        {
          referredUserId: 'u-released',
          rewardAmount: 100,
          status: ReferralRewardStatus.RELEASED,
          createdAt: new Date('2026-01-12'),
          releasedAt: new Date('2026-01-20'),
        },
      ]);

      const res = await service.getMyReferrals('referrer-1', 'Captain');

      expect(res.metrics).toEqual({
        activatedAmount: 100,
        inactiveAmount: 200,
        networkCount: 3,
      });
      expect(res.users.find((u) => u.id === 'u-signup-only')?.status).toBe('Inactive');
      expect(res.users.find((u) => u.id === 'u-pending')?.status).toBe('Inactive');
      expect(res.users.find((u) => u.id === 'u-released')?.status).toBe('Active');
      expect(res.users.find((u) => u.id === 'u-signup-only')?.name).toBe('Fredy S.');
    });
  });

  describe('createPendingRewardForOrder', () => {
    it('creates PENDING reward on first qualifying order only', async () => {
      prismaMock.db.referral.findUnique.mockResolvedValue({ referredBy: 'referrer-1' });
      prismaMock.db.referralReward.findFirst.mockResolvedValue(null);

      await service.createPendingRewardForOrder(prismaMock.db, 'u-1', 'ORD-1');

      expect(prismaMock.db.referralReward.create).toHaveBeenCalledWith({
        data: {
          referrerId: 'referrer-1',
          referredUserId: 'u-1',
          orderId: 'ORD-1',
          rewardAmount: 100,
          status: ReferralRewardStatus.PENDING,
        },
      });
    });

    it('skips if user already has a PENDING or RELEASED reward', async () => {
      prismaMock.db.referral.findUnique.mockResolvedValue({ referredBy: 'referrer-1' });
      prismaMock.db.referralReward.findFirst.mockResolvedValue({ id: 'rew-existing' });

      await service.createPendingRewardForOrder(prismaMock.db, 'u-1', 'ORD-2');

      expect(prismaMock.db.referralReward.create).not.toHaveBeenCalled();
    });
  });

  describe('releaseDueRewards', () => {
    it('releases reward and credits wallet when order is DELIVERED and not refunded', async () => {
      prismaMock.db.referralReward.findMany.mockResolvedValue([
        { id: 'rew-1', referrerId: 'referrer-1', orderId: 'ORD-1', rewardAmount: 100 },
      ]);
      prismaMock.db.order.findUnique.mockResolvedValue({
        status: OrderStatus.DELIVERED,
        refundedAmount: 0,
      });
      prismaMock.db.referralReward.updateMany.mockResolvedValue({ count: 1 });

      const stats = await service.releaseDueRewards();

      expect(stats).toEqual({ released: 1, cancelled: 0 });
      expect(prismaMock.db.wallet.upsert).toHaveBeenCalledWith({
        where: { userId: 'referrer-1' },
        create: { userId: 'referrer-1', rewardBalance: 100 },
        update: { rewardBalance: { increment: 100 } },
      });
      expect(prismaMock.db.walletTransaction.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          userId: 'referrer-1',
          type: WalletType.REWARD,
          amount: 100,
          status: WalletTransactionStatus.COMPLETED,
          referenceId: 'rew-1',
        }),
      });
    });

    it('cancels reward if order was refunded during return window', async () => {
      prismaMock.db.referralReward.findMany.mockResolvedValue([
        { id: 'rew-2', referrerId: 'referrer-1', orderId: 'ORD-2', rewardAmount: 100 },
      ]);
      prismaMock.db.order.findUnique.mockResolvedValue({
        status: OrderStatus.DELIVERED,
        refundedAmount: 500,
      });
      prismaMock.db.referralReward.updateMany.mockResolvedValue({ count: 1 });

      const stats = await service.releaseDueRewards();

      expect(stats).toEqual({ released: 0, cancelled: 1 });
      expect(prismaMock.db.wallet.upsert).not.toHaveBeenCalled();
    });
  });
});
