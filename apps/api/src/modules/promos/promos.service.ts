import { OrderStatus, PaymentStatus, PromoDiscountType } from '@ff/database';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

export interface CreatePromoInput {
  code: string;
  description?: string | null;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  allowMultiplePerUser?: boolean;
  maxPerUser?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
}

export interface UpdatePromoInput {
  description?: string | null;
  discountType?: PromoDiscountType;
  discountValue?: number;
  minOrderAmount?: number;
  maxDiscount?: number | null;
  usageLimit?: number | null;
  allowMultiplePerUser?: boolean;
  maxPerUser?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  isActive?: boolean;
}

export interface ValidatedPromoResult {
  valid: true;
  promoId: string;
  code: string;
  description: string | null;
  discountType: PromoDiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  discountAmount: number;
  finalTotal: number;
  allowMultiplePerUser: boolean;
}

@Injectable()
export class PromosService implements OnModuleInit {
  private readonly logger = new Logger(PromosService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    const statements = [
      `DO $$ BEGIN CREATE TYPE "PromoDiscountType" AS ENUM ('PERCENTAGE', 'FLAT'); EXCEPTION WHEN duplicate_object THEN null; END $$;`,
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "promoCode" TEXT;`,
      `ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "promoDiscount" DECIMAL(12,2) NOT NULL DEFAULT 0;`,
      `CREATE TABLE IF NOT EXISTS "promo_codes" (
        "id" TEXT NOT NULL,
        "code" TEXT NOT NULL,
        "description" TEXT,
        "discountType" "PromoDiscountType" NOT NULL,
        "discountValue" DECIMAL(12,2) NOT NULL,
        "minOrderAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
        "maxDiscount" DECIMAL(12,2),
        "usageLimit" INTEGER,
        "allowMultiplePerUser" BOOLEAN NOT NULL DEFAULT false,
        "maxPerUser" INTEGER,
        "startsAt" TIMESTAMP(3),
        "expiresAt" TIMESTAMP(3),
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "promo_codes_pkey" PRIMARY KEY ("id")
      );`,
      `ALTER TABLE "promo_codes" ADD COLUMN IF NOT EXISTS "startsAt" TIMESTAMP(3);`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "promo_codes_code_key" ON "promo_codes"("code");`,
      `CREATE INDEX IF NOT EXISTS "promo_codes_code_idx" ON "promo_codes"("code");`,
      `CREATE INDEX IF NOT EXISTS "promo_codes_isActive_idx" ON "promo_codes"("isActive");`,
      `CREATE TABLE IF NOT EXISTS "promo_redemptions" (
        "id" TEXT NOT NULL,
        "promoCodeId" TEXT NOT NULL,
        "userId" TEXT NOT NULL,
        "orderId" TEXT NOT NULL,
        "discountAmount" DECIMAL(12,2) NOT NULL,
        "orderTotal" DECIMAL(12,2) NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "promo_redemptions_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "promo_redemptions_promoCodeId_fkey" FOREIGN KEY ("promoCodeId") REFERENCES "promo_codes"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "promo_redemptions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "promo_redemptions_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE
      );`,
      `CREATE UNIQUE INDEX IF NOT EXISTS "promo_redemptions_orderId_key" ON "promo_redemptions"("orderId");`,
      `CREATE INDEX IF NOT EXISTS "promo_redemptions_promoCodeId_idx" ON "promo_redemptions"("promoCodeId");`,
      `CREATE INDEX IF NOT EXISTS "promo_redemptions_userId_idx" ON "promo_redemptions"("userId");`,
      `CREATE INDEX IF NOT EXISTS "promo_redemptions_promoCodeId_userId_idx" ON "promo_redemptions"("promoCodeId", "userId");`,
    ];

    for (const sql of statements) {
      try {
        await this.prisma.db.$executeRawUnsafe(sql);
      } catch (err) {
        this.logger.warn(
          `Promo schema safeguard warning: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  private normalizeCode(raw: string): string {
    return raw.trim().toUpperCase().replace(/\s+/g, '');
  }

  private calculateDiscount(
    subtotal: number,
    discountType: PromoDiscountType,
    discountValue: number,
    maxDiscount: number | null,
  ): number {
    if (subtotal <= 0 || discountValue <= 0) {
      return 0;
    }

    let rawDiscount = 0;
    if (discountType === PromoDiscountType.PERCENTAGE) {
      rawDiscount = Math.round((subtotal * discountValue) / 100);
      if (maxDiscount !== null && maxDiscount > 0) {
        rawDiscount = Math.min(rawDiscount, Math.round(maxDiscount));
      }
    } else {
      rawDiscount = Math.round(discountValue);
    }

    // Never allow discount to exceed subtotal (keep at least ₹1 payable)
    const maxAllowed = Math.max(0, Math.floor(subtotal) - 1);
    return Math.min(rawDiscount, maxAllowed);
  }

  /**
   * Validates a promo code against active status, expiry, minimum order,
   * global usage limit, and per-user redemption limits (excluding cancelled orders).
   */
  async validatePromo(
    rawCode: string,
    subtotal: number,
    userId?: string,
  ): Promise<ValidatedPromoResult> {
    const code = this.normalizeCode(rawCode || '');
    if (!code) {
      throw new BadRequestException('Please enter a promo code');
    }

    const promo = await this.prisma.db.promoCode.findUnique({
      where: { code },
    });

    if (!promo || !promo.isActive) {
      throw new BadRequestException('Invalid or inactive promo code');
    }

    if (promo.startsAt && promo.startsAt.getTime() > Date.now()) {
      throw new BadRequestException(
        `This promo code starts on ${promo.startsAt.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })}`,
      );
    }

    if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('This promo code has expired');
    }

    const minOrder = Number(promo.minOrderAmount || 0);
    if (subtotal < minOrder) {
      throw new BadRequestException(
        `Minimum order amount of ₹${minOrder.toLocaleString('en-IN')} is required for code ${promo.code}`,
      );
    }

    // Count confirmed (non-pending, non-cancelled) redemptions globally
    if (promo.usageLimit !== null && promo.usageLimit > 0) {
      const globalUsed = await this.prisma.db.promoRedemption.count({
        where: {
          promoCodeId: promo.id,
          order: {
            status: { notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED] },
            paymentStatus: { not: PaymentStatus.PENDING },
          },
        },
      });
      if (globalUsed >= promo.usageLimit) {
        throw new BadRequestException('This promo code has reached its usage limit');
      }
    }

    // Count confirmed (non-pending, non-cancelled) redemptions for this specific user
    if (userId) {
      const userUsed = await this.prisma.db.promoRedemption.count({
        where: {
          promoCodeId: promo.id,
          userId,
          order: {
            status: { notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED] },
            paymentStatus: { not: PaymentStatus.PENDING },
          },
        },
      });

      if (!promo.allowMultiplePerUser && userUsed >= 1) {
        throw new BadRequestException('You have already used this promo code');
      }

      if (promo.allowMultiplePerUser && promo.maxPerUser !== null && promo.maxPerUser > 0) {
        if (userUsed >= promo.maxPerUser) {
          throw new BadRequestException(
            `You have reached the maximum usage limit (${promo.maxPerUser}) for this promo code`,
          );
        }
      }
    }

    const discountValue = Number(promo.discountValue);
    const maxDiscount = promo.maxDiscount !== null ? Number(promo.maxDiscount) : null;
    const discountAmount = this.calculateDiscount(
      subtotal,
      promo.discountType,
      discountValue,
      maxDiscount,
    );

    if (discountAmount <= 0) {
      throw new BadRequestException('This promo code cannot be applied to the current order');
    }

    return {
      valid: true,
      promoId: promo.id,
      code: promo.code,
      description: promo.description,
      discountType: promo.discountType,
      discountValue,
      minOrderAmount: minOrder,
      maxDiscount,
      discountAmount,
      finalTotal: Math.max(0, subtotal - discountAmount),
      allowMultiplePerUser: promo.allowMultiplePerUser,
    };
  }

  async recordRedemption(params: {
    promoCodeId: string;
    userId: string;
    orderId: string;
    discountAmount: number;
    orderTotal: number;
  }) {
    return this.prisma.db.promoRedemption.create({
      data: {
        promoCodeId: params.promoCodeId,
        userId: params.userId,
        orderId: params.orderId,
        discountAmount: params.discountAmount,
        orderTotal: params.orderTotal,
      },
    });
  }

  async listAll() {
    const promos = await this.prisma.db.promoCode.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        redemptions: {
          where: {
            order: {
              status: { notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED] },
              paymentStatus: { not: PaymentStatus.PENDING },
            },
          },
          select: {
            userId: true,
            discountAmount: true,
            orderTotal: true,
          },
        },
      },
    });

    return promos.map((p) => {
      const uniqueUsers = new Set(p.redemptions.map((r) => r.userId)).size;
      const totalDiscountGiven = p.redemptions.reduce(
        (sum, r) => sum + Number(r.discountAmount),
        0,
      );
      const totalRevenue = p.redemptions.reduce((sum, r) => sum + Number(r.orderTotal), 0);

      return {
        id: p.id,
        code: p.code,
        description: p.description,
        discountType: p.discountType,
        discountValue: Number(p.discountValue),
        minOrderAmount: Number(p.minOrderAmount),
        maxDiscount: p.maxDiscount !== null ? Number(p.maxDiscount) : null,
        usageLimit: p.usageLimit,
        allowMultiplePerUser: p.allowMultiplePerUser,
        maxPerUser: p.maxPerUser,
        startsAt: p.startsAt ? p.startsAt.toISOString() : null,
        expiresAt: p.expiresAt ? p.expiresAt.toISOString() : null,
        isActive: p.isActive,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
        stats: {
          totalUses: p.redemptions.length,
          uniqueUsers,
          totalDiscountGiven,
          totalRevenue,
        },
      };
    });
  }

  async getById(id: string) {
    const promo = await this.prisma.db.promoCode.findUnique({
      where: { id },
      include: {
        redemptions: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
            order: {
              select: {
                id: true,
                orderNumber: true,
                status: true,
                paymentStatus: true,
                paymentMethod: true,
                finalAmount: true,
              },
            },
          },
        },
      },
    });

    if (!promo) {
      throw new NotFoundException('Promo code not found');
    }

    const activeRedemptions = promo.redemptions.filter(
      (r) =>
        r.order.status !== OrderStatus.PENDING &&
        r.order.status !== OrderStatus.CANCELLED &&
        r.order.paymentStatus !== PaymentStatus.PENDING,
    );
    const uniqueUsers = new Set(activeRedemptions.map((r) => r.userId)).size;
    const totalDiscountGiven = activeRedemptions.reduce(
      (sum, r) => sum + Number(r.discountAmount),
      0,
    );
    const totalRevenue = activeRedemptions.reduce((sum, r) => sum + Number(r.orderTotal), 0);

    return {
      id: promo.id,
      code: promo.code,
      description: promo.description,
      discountType: promo.discountType,
      discountValue: Number(promo.discountValue),
      minOrderAmount: Number(promo.minOrderAmount),
      maxDiscount: promo.maxDiscount !== null ? Number(promo.maxDiscount) : null,
      usageLimit: promo.usageLimit,
      allowMultiplePerUser: promo.allowMultiplePerUser,
      maxPerUser: promo.maxPerUser,
      startsAt: promo.startsAt ? promo.startsAt.toISOString() : null,
      expiresAt: promo.expiresAt ? promo.expiresAt.toISOString() : null,
      isActive: promo.isActive,
      createdAt: promo.createdAt.toISOString(),
      updatedAt: promo.updatedAt.toISOString(),
      stats: {
        totalUses: activeRedemptions.length,
        uniqueUsers,
        totalDiscountGiven,
        totalRevenue,
      },
      redemptions: promo.redemptions
        .filter(
          (r) =>
            r.order.status !== OrderStatus.PENDING &&
            r.order.paymentStatus !== PaymentStatus.PENDING,
        )
        .map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user.name,
        userEmail: r.user.email,
        userPhone: r.user.phone,
        orderId: r.orderId,
        orderNumber: r.order.orderNumber,
        orderStatus: r.order.status,
        paymentStatus: r.order.paymentStatus,
        paymentMethod: r.order.paymentMethod,
        discountAmount: Number(r.discountAmount),
        orderTotal: Number(r.orderTotal),
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async create(dto: CreatePromoInput) {
    const code = this.normalizeCode(dto.code || '');
    if (!code || code.length < 3) {
      throw new BadRequestException('Promo code must be at least 3 characters');
    }

    if (!dto.discountValue || dto.discountValue <= 0) {
      throw new BadRequestException('Discount value must be greater than 0');
    }

    if (dto.discountType === PromoDiscountType.PERCENTAGE && dto.discountValue > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100%');
    }

    const existing = await this.prisma.db.promoCode.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException(`Promo code "${code}" already exists`);
    }

    const created = await this.prisma.db.promoCode.create({
      data: {
        code,
        description: dto.description?.trim() || null,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minOrderAmount: dto.minOrderAmount ?? 0,
        maxDiscount: dto.maxDiscount && dto.maxDiscount > 0 ? dto.maxDiscount : null,
        usageLimit: dto.usageLimit && dto.usageLimit > 0 ? dto.usageLimit : null,
        allowMultiplePerUser: Boolean(dto.allowMultiplePerUser),
        maxPerUser:
          dto.allowMultiplePerUser && dto.maxPerUser && dto.maxPerUser > 0 ? dto.maxPerUser : null,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        isActive: dto.isActive !== false,
      },
    });

    return this.getById(created.id);
  }

  async update(id: string, dto: UpdatePromoInput) {
    const existing = await this.prisma.db.promoCode.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Promo code not found');
    }

    const nextType = dto.discountType ?? existing.discountType;
    const nextValue = dto.discountValue ?? Number(existing.discountValue);
    if (nextValue <= 0) {
      throw new BadRequestException('Discount value must be greater than 0');
    }
    if (nextType === PromoDiscountType.PERCENTAGE && nextValue > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100%');
    }

    const nextAllowMultiple =
      dto.allowMultiplePerUser !== undefined
        ? dto.allowMultiplePerUser
        : existing.allowMultiplePerUser;

    await this.prisma.db.promoCode.update({
      where: { id },
      data: {
        ...(dto.description !== undefined ? { description: dto.description?.trim() || null } : {}),
        ...(dto.discountType !== undefined ? { discountType: dto.discountType } : {}),
        ...(dto.discountValue !== undefined ? { discountValue: dto.discountValue } : {}),
        ...(dto.minOrderAmount !== undefined ? { minOrderAmount: dto.minOrderAmount } : {}),
        ...(dto.maxDiscount !== undefined
          ? { maxDiscount: dto.maxDiscount && dto.maxDiscount > 0 ? dto.maxDiscount : null }
          : {}),
        ...(dto.usageLimit !== undefined
          ? { usageLimit: dto.usageLimit && dto.usageLimit > 0 ? dto.usageLimit : null }
          : {}),
        allowMultiplePerUser: nextAllowMultiple,
        ...(dto.maxPerUser !== undefined || dto.allowMultiplePerUser !== undefined
          ? {
              maxPerUser:
                nextAllowMultiple && dto.maxPerUser && dto.maxPerUser > 0
                  ? dto.maxPerUser
                  : nextAllowMultiple
                    ? existing.maxPerUser
                    : null,
            }
          : {}),
        ...(dto.startsAt !== undefined
          ? { startsAt: dto.startsAt ? new Date(dto.startsAt) : null }
          : {}),
        ...(dto.expiresAt !== undefined
          ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });

    return this.getById(id);
  }

  async remove(id: string) {
    const promo = await this.prisma.db.promoCode.findUnique({
      where: { id },
      include: { _count: { select: { redemptions: true } } },
    });
    if (!promo) {
      throw new NotFoundException('Promo code not found');
    }
    if (promo._count.redemptions > 0) {
      throw new BadRequestException(
        'Cannot delete a promo code that has been redeemed. Please deactivate it instead to preserve tracking history.',
      );
    }
    await this.prisma.db.promoCode.delete({ where: { id } });
    return { success: true };
  }
}
