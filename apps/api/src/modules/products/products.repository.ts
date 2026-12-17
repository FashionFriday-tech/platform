import { Gender, generateBrandId, Prisma } from '@ff/database';
import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.ProductCreateInput) {
    return this.prisma.db.product.create({
      data: {
        id: data.id || generateBrandId('PROD'),
        ...data,
      },
    });
  }

  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.ProductWhereInput;
    orderBy?:
      | Prisma.ProductOrderByWithRelationInput
      | Prisma.ProductOrderByWithRelationInput[];
  }) {
    const { skip, take, where, orderBy } = params;

    return this.prisma.db.$transaction([
      this.prisma.db.product.count({ where }),
      this.prisma.db.product.findMany({
        skip,
        take,
        where,
        orderBy: orderBy ?? { createdAt: 'desc' },
        include: {
          category: true,
          seller: true,
          _count: {
            select: {
              wishlistItems: true,
              cartItems: true,
              notifications: true,
              clickLogs: true,
            },
          },
        },
      }),
    ]);
  }

  async findPublicProducts(params: {
    skip?: number;
    take?: number;
    where?: Prisma.ProductWhereInput;
    orderBy?:
      | Prisma.ProductOrderByWithRelationInput
      | Prisma.ProductOrderByWithRelationInput[];
  }) {
    const { skip, take, where, orderBy } = params;

    return this.prisma.db.$transaction([
      this.prisma.db.product.count({ where }),
      this.prisma.db.product.findMany({
        skip,
        take,
        where,
        orderBy: orderBy ?? { createdAt: 'desc' },
        include: { category: true },
      }),
    ]);
  }

  async findDistinctBrandsAndCategories() {
    const [brands, categories] = await Promise.all([
      this.prisma.db.brand.findMany({
        where: { isActive: true },
        select: { name: true, slug: true },
      }),
      this.prisma.db.category.findMany({
        select: { name: true, slug: true },
      }),
    ]);
    return { brands, categories };
  }

  async findMatchingCategoryIds(categoryIdentifier: string, gender?: Gender): Promise<string[]> {
    const clean = categoryIdentifier.trim().toLowerCase();
    const baseSlug = clean.replace(/^(men|women)-/, '');

    const categories = await this.prisma.db.category.findMany({
      where: {
        AND: [
          {
            OR: [
              { id: categoryIdentifier },
              { slug: { equals: clean, mode: 'insensitive' } },
              { slug: { equals: baseSlug, mode: 'insensitive' } },
              { slug: { contains: baseSlug, mode: 'insensitive' } },
              { name: { equals: clean, mode: 'insensitive' } },
              { name: { equals: baseSlug, mode: 'insensitive' } },
              { name: { contains: baseSlug, mode: 'insensitive' } },
            ],
          },
          ...(gender
            ? [
                {
                  gender: {
                    in: [gender, Gender.UNISEX],
                  },
                },
              ]
            : []),
        ],
      },
      select: { id: true },
    });

    return categories.map((c) => c.id);
  }

  async findQuickSuggestions(
    query: string,
    matchedBrandNames: string[] = [],
    extraKeywords: string[] = [],
  ) {
    const clean = query.trim();
    const orConditions: any[] = [
      { name: { contains: clean, mode: 'insensitive' } },
      { description: { contains: clean, mode: 'insensitive' } },
    ];

    if (matchedBrandNames.length > 0) {
      orConditions.push({ brand: { hasSome: matchedBrandNames } });
    }

    for (const kw of extraKeywords) {
      orConditions.push({ name: { contains: kw, mode: 'insensitive' } });
      orConditions.push({ description: { contains: kw, mode: 'insensitive' } });
    }

    return this.prisma.db.product.findMany({
      take: 6,
      where: {
        status: 'PUBLISHED',
        OR: orConditions,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        mainImage: true,
        sellingPrice: true,
        brand: true,
      },
    });
  }

  async findById(id: string) {
    return this.prisma.db.product.findUnique({
      where: { id },
      include: {
        category: true,
        seller: true,
        _count: {
          select: {
            wishlistItems: true,
            cartItems: true,
            notifications: true,
            clickLogs: true,
          },
        },
      },
    });
  }

  async findBySlug(slug: string) {
    return this.prisma.db.product.findUnique({
      where: { slug },
      include: {
        category: true,
        seller: true,
        _count: {
          select: {
            wishlistItems: true,
            cartItems: true,
            notifications: true,
            clickLogs: true,
          },
        },
      },
    });
  }

  async update(id: string, data: Prisma.ProductUpdateInput) {
    return this.prisma.db.product.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.db.product.delete({
      where: { id },
    });
  }
}
