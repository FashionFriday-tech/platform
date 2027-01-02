import { AffiliateLogoType, AffiliatePayoutStatus, AffiliateStatus } from '@ff/database';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const applyAffiliateSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(3).max(40).optional(),
  logoType: z.nativeEnum(AffiliateLogoType),
  logoText: z.string().trim().max(30).optional(),
  logoImageUrl: z.string().trim().max(500).optional(),
  upiId: z.string().trim().min(3).max(100),
});

export class ApplyAffiliateDto extends createZodDto(applyAffiliateSchema) {}

const updateMyAffiliateSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  slug: z.string().trim().min(3).max(40).optional(),
  logoType: z.nativeEnum(AffiliateLogoType).optional(),
  logoText: z.string().trim().max(30).optional(),
  logoImageUrl: z.string().trim().max(500).optional(),
  upiId: z.string().trim().min(3).max(100).optional(),
});

export class UpdateMyAffiliateDto extends createZodDto(updateMyAffiliateSchema) {}

const requestAffiliatePayoutSchema = z.object({
  amount: z.coerce.number().min(500),
  upiId: z.string().trim().min(3).max(100).optional(),
});

export class RequestAffiliatePayoutDto extends createZodDto(requestAffiliatePayoutSchema) {}

const adminCreateAffiliateSchema = z.object({
  userIdentifier: z.string().trim().min(1),
  displayName: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(3).max(40).optional(),
  logoType: z.nativeEnum(AffiliateLogoType).optional(),
  logoText: z.string().trim().max(30).optional(),
  logoImageUrl: z.string().trim().max(500).optional(),
  status: z.nativeEnum(AffiliateStatus).optional(),
  tier: z.enum(['SILVER', 'GOLD', 'PLATINUM', 'ELITE']).nullable().optional(),
  commissionRate: z.coerce.number().min(0).max(50).optional(),
  maxCommissionPerOrder: z.coerce.number().min(0).optional(),
  upiId: z.string().trim().max(100).optional(),
  note: z.string().trim().max(500).optional(),
});

export class AdminCreateAffiliateDto extends createZodDto(adminCreateAffiliateSchema) {}

const adminUpdateAffiliateSchema = z.object({
  displayName: z.string().trim().min(2).max(60).optional(),
  slug: z.string().trim().min(3).max(40).optional(),
  logoType: z.nativeEnum(AffiliateLogoType).optional(),
  logoText: z.string().trim().max(30).optional(),
  logoImageUrl: z.string().trim().max(500).optional(),
  status: z.nativeEnum(AffiliateStatus).optional(),
  tier: z.enum(['SILVER', 'GOLD', 'PLATINUM', 'ELITE']).nullable().optional(),
  commissionRate: z.coerce.number().min(0).max(50).optional(),
  maxCommissionPerOrder: z.coerce.number().min(0).optional(),
  upiId: z.string().trim().max(100).optional(),
  note: z.string().trim().max(500).optional(),
});

export class AdminUpdateAffiliateDto extends createZodDto(adminUpdateAffiliateSchema) {}

const adminProcessPayoutSchema = z.object({
  status: z.nativeEnum(AffiliatePayoutStatus),
  utrReference: z.string().trim().max(120).optional(),
  adminNote: z.string().trim().max(500).optional(),
});

export class AdminProcessPayoutDto extends createZodDto(adminProcessPayoutSchema) {}

const adminUpdateCommissionSchema = z.object({
  commissionAmount: z.coerce.number().min(0).max(100000),
});

export class AdminUpdateCommissionDto extends createZodDto(adminUpdateCommissionSchema) {}
