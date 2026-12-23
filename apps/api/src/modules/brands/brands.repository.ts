import { Prisma } from '@ff/database';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class BrandsRepository implements OnModuleInit {
  private readonly logger = new Logger(BrandsRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    try {
      await this.prisma.db.$executeRawUnsafe(
        'ALTER TABLE "brands" ADD COLUMN IF NOT EXISTS "bgImage" TEXT;',
      );
    } catch (err) {
      this.logger.warn(
        `Could not ensure brands.bgImage column on startup: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async findAll() {
    const [brands, products] = await Promise.all([
      this.prisma.db.brand.findMany({
        orderBy: { name: 'asc' },
      }),
      this.prisma.db.product.findMany({
        select: { brand: true },
      }),
    ]);

    const normalize = (value: string) =>
      value
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '');

    const countMap = new Map<string, number>();
    for (const product of products) {
      if (!Array.isArray(product.brand)) {
        continue;
      }
      const uniqueKeys = new Set<string>();
      for (const rawBrand of product.brand) {
        if (!rawBrand) {
          continue;
        }
        const key = normalize(rawBrand);
        if (key) {
          uniqueKeys.add(key);
        }
      }
      for (const key of uniqueKeys) {
        countMap.set(key, (countMap.get(key) ?? 0) + 1);
      }
    }

    return brands.map((brand) => {
      const nameKey = normalize(brand.name);
      const slugKey = normalize(brand.slug);
      const count =
        countMap.get(nameKey) ?? (slugKey !== nameKey ? countMap.get(slugKey) : undefined) ?? 0;

      return {
        ...brand,
        productCount: count,
      };
    });
  }

  async findActive() {
    return this.prisma.db.brand.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  async findById(id: string) {
    return this.prisma.db.brand.findUnique({
      where: { id },
    });
  }

  async findBySlug(slug: string) {
    return this.prisma.db.brand.findUnique({
      where: { slug },
    });
  }

  async findActiveBySlug(slug: string) {
    let cleanSlug = slug.toLowerCase().trim();
    try {
      cleanSlug = decodeURIComponent(slug).toLowerCase().trim();
    } catch {
      // Keep raw slug if malformed percent-encoding
    }
    const withoutHyphens = cleanSlug.replace(/-/g, '');
    const withSpaces = cleanSlug.replace(/-/g, ' ');
    const withHyphens = cleanSlug.replace(/\s+/g, '-');
    return this.prisma.db.brand.findFirst({
      where: {
        OR: [
          { slug: { equals: cleanSlug, mode: 'insensitive' } },
          { slug: { equals: withHyphens, mode: 'insensitive' } },
          { slug: { equals: withoutHyphens, mode: 'insensitive' } },
          { name: { equals: cleanSlug, mode: 'insensitive' } },
          { name: { equals: withSpaces, mode: 'insensitive' } },
        ],
        isActive: true,
      },
    });
  }

  async create(data: Prisma.BrandCreateInput) {
    return this.prisma.db.brand.create({ data });
  }

  async update(id: string, data: Prisma.BrandUpdateInput) {
    return this.prisma.db.brand.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.db.brand.delete({
      where: { id },
    });
  }
}
