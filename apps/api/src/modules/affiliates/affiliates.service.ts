import {
  AffiliateCommissionStatus,
  AffiliateLogoType,
  AffiliatePayoutStatus,
  AffiliateStatus,
  OrderStatus,
  Prisma,
} from '@ff/database';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import crypto from 'node:crypto';

import { PrismaService } from '../../database/prisma.service';
import {
  AdminCreateAffiliateDto,
  AdminProcessPayoutDto,
  AdminUpdateAffiliateDto,
  AdminUpdateCommissionDto,
  ApplyAffiliateDto,
  RequestAffiliatePayoutDto,
  UpdateMyAffiliateDto,
} from './dto/affiliate.dto';

export interface PublicAffiliateInfo {
  id: string;
  slug: string;
  displayName: string;
  logoType: AffiliateLogoType;
  logoText: string | null;
  logoImageUrl: string | null;
}

interface CacheEntry {
  value: PublicAffiliateInfo | null;
  expiresAt: number;
}

@Injectable()
export class AffiliatesService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AffiliatesService.name);
  readonly defaultRate: number;
  readonly defaultMaxCommission: number;
  readonly returnWindowDays: number;
  readonly minPayoutAmount: number;

  // In-memory visit counter buffer (flushed once per minute so idle DB scales to zero)
  private readonly visitBuffer = new Map<
    string,
    { affiliateId: string; date: string; clicks: number; uniqueVisitors: number }
  >();
  private flushTimer: NodeJS.Timeout | null = null;
  private isFlushing = false;
  private readonly BOT_UA_REGEX =
    /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|twitterbot|telegrambot|discordbot|preview|lighthouse|headless/i;

  onModuleInit() {
    this.flushTimer = setInterval(() => {
      void this.flushVisitBuffer();
    }, 60_000);
  }

  async onModuleDestroy() {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
    await this.flushVisitBuffer();
  }

  private todayKey(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /**
   * High-scale, non-blocking visit recorder.
   * Buffers counters in memory and flushes to affiliate_daily_stats once per minute.
   */
  async recordVisit(rawSlug: string, isUnique: boolean, userAgent?: string) {
    if (userAgent && this.BOT_UA_REGEX.test(userAgent)) {
      return { ok: true, ignored: 'bot' };
    }
    const partner = await this.resolveBySlug(rawSlug);
    if (!partner) {
      return { ok: false };
    }

    const date = this.todayKey();
    const key = `${partner.id}:${date}`;
    const existing = this.visitBuffer.get(key);
    if (existing) {
      existing.clicks += 1;
      if (isUnique) {
        existing.uniqueVisitors += 1;
      }
    } else {
      this.visitBuffer.set(key, {
        affiliateId: partner.id,
        date,
        clicks: 1,
        uniqueVisitors: isUnique ? 1 : 0,
      });
    }
    return { ok: true };
  }

  async flushVisitBuffer(): Promise<number> {
    if (this.isFlushing || this.visitBuffer.size === 0) {
      return 0;
    }
    this.isFlushing = true;
    const entries = Array.from(this.visitBuffer.entries());
    this.visitBuffer.clear();

    let flushed = 0;
    for (const [key, item] of entries) {
      try {
        await this.prisma.db.affiliateDailyStat.upsert({
          where: {
            affiliateId_date: { affiliateId: item.affiliateId, date: item.date },
          },
          create: {
            affiliateId: item.affiliateId,
            date: item.date,
            clicks: item.clicks,
            uniqueVisitors: item.uniqueVisitors,
          },
          update: {
            clicks: { increment: item.clicks },
            uniqueVisitors: { increment: item.uniqueVisitors },
          },
        });
        flushed++;
      } catch (err) {
        this.logger.warn(`Failed to flush visit stats for ${key}:`, err);
        // Re-queue on transient error so counts are never silently dropped
        const curr = this.visitBuffer.get(key);
        if (curr) {
          curr.clicks += item.clicks;
          curr.uniqueVisitors += item.uniqueVisitors;
        } else {
          this.visitBuffer.set(key, item);
        }
      }
    }
    this.isFlushing = false;
    return flushed;
  }

  private async buildDailyTrends(affiliateId: string, days = 30) {
    const startDate = new Date();
    startDate.setUTCDate(startDate.getUTCDate() - (days - 1));
    const startKey = startDate.toISOString().slice(0, 10);

    const rows = await this.prisma.db.affiliateDailyStat.findMany({
      where: {
        affiliateId,
        date: { gte: startKey },
      },
      orderBy: { date: 'asc' },
    });

    const byDate = new Map(rows.map((r) => [r.date, r]));
    const trends: {
      date: string;
      visitors: number;
      clicks: number;
      orders: number;
      earnings: number;
    }[] = [];

    for (let i = 0; i < days; i++) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const dateKey = d.toISOString().slice(0, 10);
      const row = byDate.get(dateKey);
      const buf = this.visitBuffer.get(`${affiliateId}:${dateKey}`);
      trends.push({
        date: dateKey,
        visitors: (row?.uniqueVisitors ?? 0) + (buf?.uniqueVisitors ?? 0),
        clicks: (row?.clicks ?? 0) + (buf?.clicks ?? 0),
        orders: row?.orders ?? 0,
        earnings: Number(row?.commissionAmount ?? 0),
      });
    }

    return trends;
  }

  // Reserved slugs to protect system routes & prevent brand impersonation
  private readonly RESERVED_SLUGS = new Set([
    'admin',
    'api',
    'account',
    'login',
    'signup',
    'checkout',
    'cart',
    'product',
    'products',
    'category',
    'categories',
    'brands',
    'collections',
    'sale',
    'search',
    'help',
    'earn',
    'partner',
    'partners',
    'affiliate',
    'affiliates',
    'invite',
    'www',
    'support',
    'official',
    'store',
    'shop',
    'fashion-friday',
    'fashionfriday',
  ]);

  // Lightweight in-memory TTL cache so full-site browsing adds ~0 DB queries
  private readonly resolveCache = new Map<string, CacheEntry>();
  private readonly CACHE_TTL_MS = 5 * 60 * 1000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const rawRate = Number(this.configService.get('AFFILIATE_DEFAULT_RATE', 5));
    const rawMax = Number(this.configService.get('AFFILIATE_DEFAULT_MAX_COMMISSION', 100));
    const rawDays = Number(this.configService.get('AFFILIATE_RETURN_WINDOW_DAYS', 7));
    const rawMinPayout = Number(this.configService.get('AFFILIATE_MIN_PAYOUT', 500));

    this.defaultRate = Number.isFinite(rawRate) && rawRate >= 0 ? rawRate : 5;
    this.defaultMaxCommission = Number.isFinite(rawMax) && rawMax >= 0 ? rawMax : 100;
    this.returnWindowDays = Number.isFinite(rawDays) && rawDays >= 0 ? rawDays : 7;
    this.minPayoutAmount = Number.isFinite(rawMinPayout) && rawMinPayout > 0 ? rawMinPayout : 500;
  }

  private normalizeSlug(input: string): string {
    return input
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36);
  }

  private invalidateCache(slug?: string) {
    if (slug) {
      this.resolveCache.delete(slug.toLowerCase());
    } else {
      this.resolveCache.clear();
    }
  }

  private async ensureUniqueSlug(preferred?: string, fallbackName?: string): Promise<string> {
    const base = this.normalizeSlug(preferred || fallbackName || 'partner') || 'partner';
    const existing = await this.prisma.db.affiliateProfile.findUnique({
      where: { slug: base },
      select: { id: true },
    });
    if (!existing) {
      return base;
    }

    for (let i = 0; i < 6; i++) {
      const candidate = `${base}-${crypto.randomBytes(2).toString('hex')}`;
      const taken = await this.prisma.db.affiliateProfile.findUnique({
        where: { slug: candidate },
        select: { id: true },
      });
      if (!taken) {
        return candidate;
      }
    }
    return `${base}-${Date.now().toString(36)}`;
  }

  private formatBuyerName(fullName?: string | null): string {
    const trimmed = (fullName || '').trim();
    return trimmed || 'Customer';
  }

  private serializeProfile(profile: any) {
    return {
      ...profile,
      commissionRate: Number(profile.commissionRate),
      maxCommissionPerOrder: Number(profile.maxCommissionPerOrder),
      availableBalance: Number(profile.availableBalance),
      pendingBalance: Number(profile.pendingBalance),
      totalEarned: Number(profile.totalEarned),
      totalPaidOut: Number(profile.totalPaidOut),
    };
  }

  /**
   * Public lookup for /a/[slug] and Header flip logo.
   * Cached in memory for 5 minutes to keep DB load near zero.
   */
  async resolveBySlug(rawSlug: string): Promise<PublicAffiliateInfo | null> {
    const slug = this.normalizeSlug(rawSlug || '');
    if (!slug || slug.length < 2) {
      return null;
    }

    const cached = this.resolveCache.get(slug);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const profile = await this.prisma.db.affiliateProfile.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        displayName: true,
        logoType: true,
        logoText: true,
        logoImageUrl: true,
        status: true,
      },
    });

    const value: PublicAffiliateInfo | null =
      profile && profile.status === AffiliateStatus.APPROVED
        ? {
            id: profile.id,
            slug: profile.slug,
            displayName: profile.displayName,
            logoType: profile.logoType,
            logoText: profile.logoText,
            logoImageUrl: profile.logoImageUrl,
          }
        : null;

    this.resolveCache.set(slug, {
      value,
      expiresAt: Date.now() + this.CACHE_TTL_MS,
    });

    return value;
  }

  /**
   * Industry-standard live slug availability check with reserved-word protection
   * and automatic free suggestions when a slug is already taken.
   */
  async checkSlugAvailability(rawSlug: string, excludeUserId?: string) {
    const slug = this.normalizeSlug(rawSlug || '');
    if (!slug || slug.length < 3) {
      return {
        available: false,
        slug,
        reason: 'Slug must be at least 3 characters (letters, numbers, hyphens).',
        suggestions: [],
      };
    }

    if (this.RESERVED_SLUGS.has(slug)) {
      return {
        available: false,
        slug,
        reason: 'This link name is reserved. Please choose a different one.',
        suggestions: await this.buildSlugSuggestions(slug),
      };
    }

    const existing = await this.prisma.db.affiliateProfile.findUnique({
      where: { slug },
      select: { id: true, userId: true },
    });

    if (!existing || (excludeUserId && existing.userId === excludeUserId)) {
      return {
        available: true,
        slug,
        reason: null,
        suggestions: [],
      };
    }

    return {
      available: false,
      slug,
      reason: 'This store link is already taken.',
      suggestions: await this.buildSlugSuggestions(slug),
    };
  }

  private async buildSlugSuggestions(baseSlug: string): Promise<string[]> {
    const base = baseSlug.slice(0, 26);
    const candidates = [
      `${base}-store`,
      `${base}-official`,
      `${base}-in`,
      `${base}-${Math.floor(10 + Math.random() * 89)}`,
    ].map((c) => this.normalizeSlug(c));

    const taken = await this.prisma.db.affiliateProfile.findMany({
      where: { slug: { in: candidates } },
      select: { slug: true },
    });
    const takenSet = new Set(taken.map((t) => t.slug));
    return candidates
      .filter((c) => c.length >= 3 && !this.RESERVED_SLUGS.has(c) && !takenSet.has(c))
      .slice(0, 3);
  }

  /**
   * Customer applies to join Earn with Fashion Friday (admin approval required).
   */
  async apply(userId: string, dto: ApplyAffiliateDto) {
    const existing = await this.prisma.db.affiliateProfile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ConflictException('You have already applied for the affiliate program.');
    }

    let slug: string;
    if (dto.slug && dto.slug.trim().length > 0) {
      const check = await this.checkSlugAvailability(dto.slug);
      if (!check.available) {
        throw new ConflictException(check.reason || 'This store link is already taken.');
      }
      slug = check.slug;
    } else {
      slug = await this.ensureUniqueSlug(undefined, dto.displayName);
    }

    try {
      const created = await this.prisma.db.affiliateProfile.create({
        data: {
          userId,
          slug,
          displayName: dto.displayName.trim(),
          logoType: dto.logoType,
          logoText:
            dto.logoType === AffiliateLogoType.TEXT
              ? (dto.logoText || dto.displayName).trim()
              : null,
          logoImageUrl:
            dto.logoType === AffiliateLogoType.IMAGE ? dto.logoImageUrl?.trim() || null : null,
          upiId: dto.upiId.trim(),
          status: AffiliateStatus.PENDING,
          commissionRate: this.defaultRate,
          maxCommissionPerOrder: this.defaultMaxCommission,
        },
      });

      return this.serializeProfile(created);
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException('This store link is already taken. Please pick another.');
      }
      throw err;
    }
  }

  /**
   * Customer fetches their affiliate dashboard: profile, commissions (orders), and payout requests.
   */
  async getMyDashboard(userId: string) {
    const profile = await this.prisma.db.affiliateProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      return {
        enrolled: false,
        config: {
          defaultRate: this.defaultRate,
          defaultMaxCommission: this.defaultMaxCommission,
          returnWindowDays: this.returnWindowDays,
          minPayoutAmount: this.minPayoutAmount,
        },
        profile: null,
        commissions: [],
        payouts: [],
      };
    }

    const [commissions, payouts] = await Promise.all([
      this.prisma.db.affiliateCommission.findMany({
        where: { affiliateId: profile.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: {
          id: true,
          orderId: true,
          buyerNameSnapshot: true,
          orderAmount: true,
          commissionRate: true,
          commissionAmount: true,
          status: true,
          releaseAfter: true,
          releasedAt: true,
          createdAt: true,
          order: {
            select: {
              orderNumber: true,
              status: true,
              items: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                  quantity: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.db.affiliatePayoutRequest.findMany({
        where: { affiliateId: profile.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    const [trends, totalAgg] = await Promise.all([
      this.buildDailyTrends(profile.id, 30),
      this.prisma.db.affiliateDailyStat.aggregate({
        where: { affiliateId: profile.id },
        _sum: { uniqueVisitors: true, clicks: true },
      }),
    ]);

    let pendingVisitors = 0;
    let pendingClicks = 0;
    for (const item of this.visitBuffer.values()) {
      if (item.affiliateId === profile.id) {
        pendingVisitors += item.uniqueVisitors;
        pendingClicks += item.clicks;
      }
    }
    const totalVisitors = (totalAgg._sum.uniqueVisitors ?? 0) + pendingVisitors;
    const totalClicks = (totalAgg._sum.clicks ?? 0) + pendingClicks;

    return {
      enrolled: true,
      config: {
        defaultRate: this.defaultRate,
        defaultMaxCommission: this.defaultMaxCommission,
        returnWindowDays: this.returnWindowDays,
        minPayoutAmount: this.minPayoutAmount,
      },
      profile: this.serializeProfile(profile),
      analytics: {
        totalVisitors,
        totalClicks,
        trends,
      },
      commissions: commissions.map((c) => ({
        id: c.id,
        orderId: c.orderId,
        orderNumber: c.order.orderNumber,
        orderStatus: c.order.status,
        buyerName: c.buyerNameSnapshot,
        orderAmount: Number(c.orderAmount),
        commissionRate: Number(c.commissionRate),
        commissionAmount: Number(c.commissionAmount),
        status: c.status,
        releaseAfter: c.releaseAfter,
        releasedAt: c.releasedAt,
        createdAt: c.createdAt,
        items: c.order.items,
      })),
      payouts: payouts.map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
    };
  }

  async updateMyProfile(userId: string, dto: UpdateMyAffiliateDto) {
    const existing = await this.prisma.db.affiliateProfile.findUnique({
      where: { userId },
    });
    if (!existing) {
      throw new NotFoundException('Affiliate profile not found.');
    }

    let nextSlug = existing.slug;
    if (dto.slug !== undefined && dto.slug.trim().length > 0) {
      const normalized = this.normalizeSlug(dto.slug);
      if (normalized !== existing.slug) {
        const check = await this.checkSlugAvailability(normalized, userId);
        if (!check.available) {
          throw new ConflictException(check.reason || 'This store link is already taken.');
        }
        nextSlug = check.slug;
      }
    }

    try {
      const updated = await this.prisma.db.affiliateProfile.update({
        where: { id: existing.id },
        data: {
          slug: nextSlug,
          ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
          ...(dto.logoType !== undefined ? { logoType: dto.logoType } : {}),
          ...(dto.logoText !== undefined ? { logoText: dto.logoText.trim() || null } : {}),
          ...(dto.logoImageUrl !== undefined
            ? { logoImageUrl: dto.logoImageUrl.trim() || null }
            : {}),
          ...(dto.upiId !== undefined ? { upiId: dto.upiId.trim() } : {}),
        },
      });

      this.invalidateCache(existing.slug);
      this.invalidateCache(nextSlug);
      return this.serializeProfile(updated);
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException('This store link is already taken. Please pick another.');
      }
      throw err;
    }
  }

  /**
   * Customer requests a manual UPI payout (min ₹500, no max, no fee).
   * Atomically verifies and deducts availableBalance inside a transaction.
   */
  async requestPayout(userId: string, dto: RequestAffiliatePayoutDto) {
    const amount = Math.round(dto.amount * 100) / 100;
    if (amount < this.minPayoutAmount) {
      throw new BadRequestException(`Minimum payout amount is ₹${this.minPayoutAmount}.`);
    }

    return this.prisma.db.$transaction(async (tx) => {
      const profile = await tx.affiliateProfile.findUnique({
        where: { userId },
      });
      if (!profile || profile.status !== AffiliateStatus.APPROVED) {
        throw new BadRequestException('Only approved affiliates can request payouts.');
      }

      const upiId = (dto.upiId || profile.upiId || '').trim();
      if (!upiId) {
        throw new BadRequestException('Please provide a valid UPI ID before requesting a payout.');
      }

      const decremented = await tx.affiliateProfile.updateMany({
        where: {
          id: profile.id,
          availableBalance: { gte: amount },
        },
        data: {
          availableBalance: { decrement: amount },
          ...(dto.upiId ? { upiId } : {}),
        },
      });

      if (decremented.count === 0) {
        throw new BadRequestException('Insufficient available balance for this payout request.');
      }

      const payout = await tx.affiliatePayoutRequest.create({
        data: {
          affiliateId: profile.id,
          amount,
          upiId,
          status: AffiliatePayoutStatus.REQUESTED,
        },
      });

      return {
        ...payout,
        amount: Number(payout.amount),
      };
    });
  }

  /**
   * Resolves an affiliate slug for checkout/order creation.
   * Blocks self-referral by matching buyer userId OR buyer phone number.
   */
  async resolveEligibleAffiliateForOrder(
    rawSlug: string | undefined | null,
    buyerId: string,
    buyerPhone?: string | null,
  ): Promise<{ id: string; slug: string } | null> {
    if (!rawSlug) {
      return null;
    }
    const slug = this.normalizeSlug(rawSlug);
    if (!slug) {
      return null;
    }

    const profile = await this.prisma.db.affiliateProfile.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        userId: true,
        status: true,
        user: { select: { phone: true } },
      },
    });

    if (!profile || profile.status !== AffiliateStatus.APPROVED) {
      return null;
    }

    // Block self-referral by userId OR phone number
    if (profile.userId === buyerId) {
      return null;
    }
    if (
      buyerPhone &&
      profile.user.phone &&
      buyerPhone.replace(/\D/g, '').slice(-10) === profile.user.phone.replace(/\D/g, '').slice(-10)
    ) {
      return null;
    }

    return { id: profile.id, slug: profile.slug };
  }

  /**
   * Creates a PENDING AffiliateCommission when an affiliate-attributed order is payment-confirmed.
   * Whole order subtotal (excluding shipping). Default 5%, capped at ₹100 (or affiliate overrides).
   */
  async createPendingCommissionForOrder(
    tx: Prisma.TransactionClient | PrismaService['db'],
    orderId: string,
  ): Promise<void> {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        userId: true,
        affiliateId: true,
        totalAmount: true,
        finalAmount: true,
        shippingFees: true,
        user: { select: { name: true, phone: true } },
      },
    });

    if (!order?.affiliateId) {
      return;
    }

    const existing = await tx.affiliateCommission.findUnique({
      where: { orderId: order.id },
      select: { id: true },
    });
    if (existing) {
      return;
    }

    const affiliate = await tx.affiliateProfile.findUnique({
      where: { id: order.affiliateId },
      select: {
        id: true,
        userId: true,
        status: true,
        commissionRate: true,
        maxCommissionPerOrder: true,
        user: { select: { phone: true } },
      },
    });

    if (!affiliate || affiliate.status !== AffiliateStatus.APPROVED) {
      return;
    }

    // Double-check self-referral defense in depth
    if (affiliate.userId === order.userId) {
      return;
    }
    if (
      order.user.phone &&
      affiliate.user.phone &&
      order.user.phone.replace(/\D/g, '').slice(-10) ===
        affiliate.user.phone.replace(/\D/g, '').slice(-10)
    ) {
      return;
    }

    const baseAmount = Math.max(0, Number(order.finalAmount) - Number(order.shippingFees));
    const rate = Number(affiliate.commissionRate);
    const maxCap = Number(affiliate.maxCommissionPerOrder);
    const rawCommission = Math.round(((baseAmount * rate) / 100) * 100) / 100;
    const commissionAmount = Math.min(rawCommission, maxCap);

    if (commissionAmount <= 0) {
      return;
    }

    await tx.affiliateCommission.create({
      data: {
        affiliateId: affiliate.id,
        orderId: order.id,
        buyerId: order.userId,
        buyerNameSnapshot: this.formatBuyerName(order.user.name),
        orderAmount: baseAmount,
        commissionRate: rate,
        commissionAmount,
        status: AffiliateCommissionStatus.PENDING,
      },
    });

    await tx.affiliateProfile.update({
      where: { id: affiliate.id },
      data: {
        pendingBalance: { increment: commissionAmount },
        totalOrders: { increment: 1 },
      },
    });

    // Update daily rollup counters (1 row per affiliate per day)
    const today = this.todayKey();
    await tx.affiliateDailyStat.upsert({
      where: {
        affiliateId_date: { affiliateId: affiliate.id, date: today },
      },
      create: {
        affiliateId: affiliate.id,
        date: today,
        orders: 1,
        commissionAmount,
      },
      update: {
        orders: { increment: 1 },
        commissionAmount: { increment: commissionAmount },
      },
    });
  }

  /**
   * Schedules commission release 7 days after order is marked DELIVERED.
   */
  async scheduleReleaseOnDelivery(
    tx: Prisma.TransactionClient | PrismaService['db'],
    orderId: string,
  ): Promise<void> {
    const releaseAfter = new Date(Date.now() + this.returnWindowDays * 24 * 60 * 60 * 1000);
    await tx.affiliateCommission.updateMany({
      where: {
        orderId,
        status: AffiliateCommissionStatus.PENDING,
        releaseAfter: null,
      },
      data: { releaseAfter },
    });
  }

  /**
   * Cancels a PENDING commission if the order is cancelled or refunded before release.
   */
  async cancelCommissionForOrder(
    tx: Prisma.TransactionClient | PrismaService['db'],
    orderId: string,
  ): Promise<void> {
    const commission = await tx.affiliateCommission.findUnique({
      where: { orderId },
      select: { id: true, affiliateId: true, commissionAmount: true, status: true },
    });

    if (!commission || commission.status !== AffiliateCommissionStatus.PENDING) {
      return;
    }

    const updated = await tx.affiliateCommission.updateMany({
      where: { id: commission.id, status: AffiliateCommissionStatus.PENDING },
      data: { status: AffiliateCommissionStatus.CANCELLED },
    });

    if (updated.count > 0) {
      await tx.affiliateProfile.update({
        where: { id: commission.affiliateId },
        data: {
          pendingBalance: { decrement: commission.commissionAmount },
        },
      });
    }
  }

  /**
   * Worker method: releases PENDING commissions whose 7-day return window has elapsed.
   */
  async releaseDueCommissions(batchSize = 100): Promise<{ released: number; cancelled: number }> {
    const now = new Date();
    const due = await this.prisma.db.affiliateCommission.findMany({
      where: {
        status: AffiliateCommissionStatus.PENDING,
        releaseAfter: { lte: now },
      },
      take: batchSize,
      orderBy: { releaseAfter: 'asc' },
    });

    let released = 0;
    let cancelled = 0;

    for (const commission of due) {
      try {
        const result = await this.prisma.db.$transaction(async (tx) => {
          const order = await tx.order.findUnique({
            where: { id: commission.orderId },
            select: { status: true, refundedAmount: true },
          });

          if (order?.status !== OrderStatus.DELIVERED || Number(order.refundedAmount) > 0) {
            const c = await tx.affiliateCommission.updateMany({
              where: { id: commission.id, status: AffiliateCommissionStatus.PENDING },
              data: { status: AffiliateCommissionStatus.CANCELLED },
            });
            if (c.count > 0) {
              await tx.affiliateProfile.update({
                where: { id: commission.affiliateId },
                data: {
                  pendingBalance: { decrement: commission.commissionAmount },
                },
              });
              return 'cancelled';
            }
            return 'skipped';
          }

          const claimed = await tx.affiliateCommission.updateMany({
            where: { id: commission.id, status: AffiliateCommissionStatus.PENDING },
            data: {
              status: AffiliateCommissionStatus.RELEASED,
              releasedAt: new Date(),
            },
          });

          if (claimed.count === 0) {
            return 'skipped';
          }

          await tx.affiliateProfile.update({
            where: { id: commission.affiliateId },
            data: {
              pendingBalance: { decrement: commission.commissionAmount },
              availableBalance: { increment: commission.commissionAmount },
              totalEarned: { increment: commission.commissionAmount },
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
        this.logger.error(`Failed to release affiliate commission ${commission.id}:`, err);
      }
    }

    return { released, cancelled };
  }

  // =======================
  // ADMIN METHODS
  // =======================

  async adminGetStats() {
    const [
      totalAffiliates,
      pendingApplications,
      approvedAffiliates,
      pendingPayouts,
      payoutAgg,
      earnedAgg,
    ] = await Promise.all([
      this.prisma.db.affiliateProfile.count(),
      this.prisma.db.affiliateProfile.count({ where: { status: AffiliateStatus.PENDING } }),
      this.prisma.db.affiliateProfile.count({ where: { status: AffiliateStatus.APPROVED } }),
      this.prisma.db.affiliatePayoutRequest.count({
        where: { status: AffiliatePayoutStatus.REQUESTED },
      }),
      this.prisma.db.affiliatePayoutRequest.aggregate({
        where: { status: AffiliatePayoutStatus.PAID },
        _sum: { amount: true },
      }),
      this.prisma.db.affiliateProfile.aggregate({
        _sum: { totalEarned: true, pendingBalance: true, availableBalance: true },
      }),
    ]);

    return {
      totalAffiliates,
      pendingApplications,
      approvedAffiliates,
      pendingPayouts,
      totalPaidOut: Number(payoutAgg._sum.amount || 0),
      totalEarned: Number(earnedAgg._sum.totalEarned || 0),
      pendingBalance: Number(earnedAgg._sum.pendingBalance || 0),
      availableBalance: Number(earnedAgg._sum.availableBalance || 0),
    };
  }

  async adminList(status?: AffiliateStatus, search?: string) {
    const where: Prisma.AffiliateProfileWhereInput = {};
    if (status) {
      where.status = status;
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { displayName: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
        { user: { name: { contains: q, mode: 'insensitive' } } },
        { user: { email: { contains: q, mode: 'insensitive' } } },
        { user: { phone: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const rows = await this.prisma.db.affiliateProfile.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
        _count: { select: { commissions: true, payoutRequests: true } },
      },
    });

    return rows.map((row) => ({
      ...this.serializeProfile(row),
      user: row.user,
      commissionsCount: row._count.commissions,
      payoutsCount: row._count.payoutRequests,
    }));
  }

  async adminGetDetail(id: string) {
    const profile = await this.prisma.db.affiliateProfile.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
        commissions: {
          orderBy: { createdAt: 'desc' },
          take: 200,
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                status: true,
                paymentStatus: true,
                finalAmount: true,
                createdAt: true,
                items: {
                  select: {
                    id: true,
                    name: true,
                    image: true,
                    quantity: true,
                  },
                },
              },
            },
          },
        },
        payoutRequests: {
          orderBy: { createdAt: 'desc' },
          take: 100,
        },
      },
    });

    if (!profile) {
      throw new NotFoundException('Affiliate not found.');
    }

    const totalAgg = await this.prisma.db.affiliateDailyStat.aggregate({
      where: { affiliateId: profile.id },
      _sum: { uniqueVisitors: true, clicks: true },
    });

    return {
      ...this.serializeProfile(profile),
      user: profile.user,
      analytics: {
        totalVisitors: totalAgg._sum.uniqueVisitors ?? 0,
        totalClicks: totalAgg._sum.clicks ?? 0,
      },
      commissions: profile.commissions.map((c) => ({
        ...c,
        orderAmount: Number(c.orderAmount),
        commissionRate: Number(c.commissionRate),
        commissionAmount: Number(c.commissionAmount),
        order: {
          ...c.order,
          finalAmount: Number(c.order.finalAmount),
        },
      })),
      payoutRequests: profile.payoutRequests.map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
    };
  }

  async adminCreate(dto: AdminCreateAffiliateDto) {
    const identifier = dto.userIdentifier.trim();
    const user = await this.prisma.db.user.findFirst({
      where: {
        OR: [{ id: identifier }, { email: identifier }, { phone: identifier }],
      },
      select: { id: true, name: true, email: true, phone: true },
    });

    if (!user) {
      throw new NotFoundException(
        'No user found with that ID, email, or phone number.',
      );
    }

    const existing = await this.prisma.db.affiliateProfile.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('This user already has an affiliate profile.');
    }

    const slug = await this.ensureUniqueSlug(dto.slug, dto.displayName);
    const status = dto.status ?? AffiliateStatus.APPROVED;
    const logoType = dto.logoType ?? AffiliateLogoType.TEXT;

    const created = await this.prisma.db.affiliateProfile.create({
      data: {
        userId: user.id,
        slug,
        displayName: dto.displayName.trim(),
        logoType,
        logoText:
          logoType === AffiliateLogoType.TEXT
            ? (dto.logoText || dto.displayName).trim()
            : null,
        logoImageUrl:
          logoType === AffiliateLogoType.IMAGE ? dto.logoImageUrl?.trim() || null : null,
        status,
        commissionRate: dto.commissionRate ?? this.defaultRate,
        maxCommissionPerOrder: dto.maxCommissionPerOrder ?? this.defaultMaxCommission,
        upiId: dto.upiId?.trim() || null,
        note: dto.note?.trim() || null,
        approvedAt: status === AffiliateStatus.APPROVED ? new Date() : null,
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    this.invalidateCache(created.slug);
    return {
      ...this.serializeProfile(created),
      user: created.user,
    };
  }

  async adminUpdate(id: string, dto: AdminUpdateAffiliateDto) {
    const existing = await this.prisma.db.affiliateProfile.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Affiliate not found.');
    }

    let newSlug = existing.slug;
    if (dto.slug !== undefined && dto.slug.trim()) {
      const normalized = this.normalizeSlug(dto.slug);
      if (normalized !== existing.slug) {
        const taken = await this.prisma.db.affiliateProfile.findUnique({
          where: { slug: normalized },
          select: { id: true },
        });
        if (taken) {
          throw new ConflictException(`Slug "${normalized}" is already taken.`);
        }
        newSlug = normalized;
      }
    }

    const updated = await this.prisma.db.affiliateProfile.update({
      where: { id },
      data: {
        slug: newSlug,
        ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
        ...(dto.logoType !== undefined ? { logoType: dto.logoType } : {}),
        ...(dto.logoText !== undefined ? { logoText: dto.logoText.trim() || null } : {}),
        ...(dto.logoImageUrl !== undefined
          ? { logoImageUrl: dto.logoImageUrl.trim() || null }
          : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.tier !== undefined ? { tier: dto.tier } : {}),
        ...(dto.status === AffiliateStatus.APPROVED && !existing.approvedAt
          ? { approvedAt: new Date() }
          : {}),
        ...(dto.commissionRate !== undefined ? { commissionRate: dto.commissionRate } : {}),
        ...(dto.maxCommissionPerOrder !== undefined
          ? { maxCommissionPerOrder: dto.maxCommissionPerOrder }
          : {}),
        ...(dto.upiId !== undefined ? { upiId: dto.upiId.trim() || null } : {}),
        ...(dto.note !== undefined ? { note: dto.note.trim() || null } : {}),
      },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });

    this.invalidateCache(existing.slug);
    this.invalidateCache(newSlug);
    return {
      ...this.serializeProfile(updated),
      user: updated.user,
    };
  }

  async adminListPayouts(status?: AffiliatePayoutStatus) {
    const rows = await this.prisma.db.affiliatePayoutRequest.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        affiliate: {
          select: {
            id: true,
            displayName: true,
            slug: true,
            user: { select: { name: true, phone: true, email: true } },
          },
        },
      },
    });

    return rows.map((p) => ({
      ...p,
      amount: Number(p.amount),
    }));
  }

  async adminProcessPayout(payoutId: string, adminUserId: string, dto: AdminProcessPayoutDto) {
    if (
      dto.status !== AffiliatePayoutStatus.PAID &&
      dto.status !== AffiliatePayoutStatus.REJECTED
    ) {
      throw new BadRequestException('Status must be PAID or REJECTED.');
    }

    return this.prisma.db.$transaction(async (tx) => {
      const payout = await tx.affiliatePayoutRequest.findUnique({
        where: { id: payoutId },
      });
      if (!payout) {
        throw new NotFoundException('Payout request not found.');
      }
      if (payout.status !== AffiliatePayoutStatus.REQUESTED) {
        throw new BadRequestException('This payout request has already been processed.');
      }

      const claimed = await tx.affiliatePayoutRequest.updateMany({
        where: { id: payoutId, status: AffiliatePayoutStatus.REQUESTED },
        data: {
          status: dto.status,
          utrReference: dto.utrReference?.trim() || null,
          adminNote: dto.adminNote?.trim() || null,
          processedAt: new Date(),
          processedBy: adminUserId,
        },
      });

      if (claimed.count === 0) {
        throw new BadRequestException('This payout request has already been processed.');
      }

      if (dto.status === AffiliatePayoutStatus.PAID) {
        await tx.affiliateProfile.update({
          where: { id: payout.affiliateId },
          data: {
            totalPaidOut: { increment: payout.amount },
          },
        });
      } else {
        // Rejected -> refund availableBalance
        await tx.affiliateProfile.update({
          where: { id: payout.affiliateId },
          data: {
            availableBalance: { increment: payout.amount },
          },
        });
      }

      const updated = await tx.affiliatePayoutRequest.findUnique({ where: { id: payoutId } });
      return {
        ...updated,
        amount: Number(updated?.amount || 0),
      };
    });
  }

  /**
   * Admin manually updates a partner commission amount (e.g. to match 20% of actual margin).
   * Atomically adjusts pendingBalance or availableBalance, totalEarned, and daily rollup stats.
   */
  async adminUpdateCommission(commissionId: string, dto: AdminUpdateCommissionDto) {
    const nextAmount = Math.round(dto.commissionAmount * 100) / 100;

    return this.prisma.db.$transaction(async (tx) => {
      const existing = await tx.affiliateCommission.findUnique({
        where: { id: commissionId },
      });
      if (!existing) {
        throw new NotFoundException('Affiliate commission not found.');
      }

      const oldAmount = Number(existing.commissionAmount);
      const delta = Math.round((nextAmount - oldAmount) * 100) / 100;
      const orderAmount = Number(existing.orderAmount);
      const effectiveRate =
        orderAmount > 0 ? Math.round(((nextAmount / orderAmount) * 100) * 100) / 100 : 0;

      const updated = await tx.affiliateCommission.update({
        where: { id: commissionId },
        data: {
          commissionAmount: nextAmount,
          commissionRate: effectiveRate,
        },
      });

      if (delta !== 0) {
        if (existing.status === AffiliateCommissionStatus.PENDING) {
          await tx.affiliateProfile.update({
            where: { id: existing.affiliateId },
            data: { pendingBalance: { increment: delta } },
          });
        } else if (existing.status === AffiliateCommissionStatus.RELEASED) {
          await tx.affiliateProfile.update({
            where: { id: existing.affiliateId },
            data: {
              availableBalance: { increment: delta },
              totalEarned: { increment: delta },
            },
          });
        }

        const dateKey = existing.createdAt.toISOString().slice(0, 10);
        await tx.affiliateDailyStat.updateMany({
          where: { affiliateId: existing.affiliateId, date: dateKey },
          data: { commissionAmount: { increment: delta } },
        });
      }

      return {
        ...updated,
        orderAmount: Number(updated.orderAmount),
        commissionRate: Number(updated.commissionRate),
        commissionAmount: Number(updated.commissionAmount),
      };
    });
  }

  /**
   * Aggregated partner sales analytics for /analytics admin page:
   * total products sold, total sales revenue, total commissions, and per-partner breakdown.
   */
  async adminGetAnalytics() {
    const commissions = await this.prisma.db.affiliateCommission.findMany({
      where: {
        status: { not: AffiliateCommissionStatus.CANCELLED },
      },
      include: {
        affiliate: {
          select: { id: true, displayName: true, slug: true },
        },
        order: {
          select: {
            id: true,
            finalAmount: true,
            items: { select: { quantity: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    let totalProductsSold = 0;
    let totalSales = 0;
    let totalCommissions = 0;

    const byPartnerMap = new Map<
      string,
      {
        id: string;
        displayName: string;
        slug: string;
        orders: number;
        productsSold: number;
        totalSales: number;
        totalCommission: number;
      }
    >();

    for (const c of commissions) {
      const qty = c.order.items.reduce((sum, item) => sum + item.quantity, 0);
      const sale = Number(c.orderAmount);
      const comm = Number(c.commissionAmount);

      totalProductsSold += qty;
      totalSales += sale;
      totalCommissions += comm;

      const existing = byPartnerMap.get(c.affiliateId);
      if (existing) {
        existing.orders += 1;
        existing.productsSold += qty;
        existing.totalSales += sale;
        existing.totalCommission += comm;
      } else {
        byPartnerMap.set(c.affiliateId, {
          id: c.affiliate.id,
          displayName: c.affiliate.displayName,
          slug: c.affiliate.slug,
          orders: 1,
          productsSold: qty,
          totalSales: sale,
          totalCommission: comm,
        });
      }
    }

    const byPartner = Array.from(byPartnerMap.values()).sort(
      (a, b) => b.totalSales - a.totalSales,
    );

    return {
      totalOrders: commissions.length,
      totalProductsSold,
      totalSales: Math.round(totalSales * 100) / 100,
      totalCommissions: Math.round(totalCommissions * 100) / 100,
      byPartner,
    };
  }
}
