import { MAJOR_COLORS } from '@ff/schemas';
import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { UploadService } from '../upload/upload.service';

const HEX_TO_NAME = new Map<string, string>();
for (const c of MAJOR_COLORS) {
  HEX_TO_NAME.set(c.hex.trim().toUpperCase(), c.name.trim());
}

const COMMON_COLOR_WORDS = [
  'Yellow',
  'Grey',
  'Gray',
  'Black',
  'White',
  'Red',
  'Blue',
  'Green',
  'Pink',
  'Beige',
  'Navy',
  'Purple',
  'Orange',
  'Brown',
  'Gold',
  'Silver',
  'Olive',
  'Cream',
  'Tan',
  'Mint',
  'Maroon',
  'Teal',
  'Sage',
  'Coral',
  'Lilac',
  'Lavender',
  'Burgundy',
  'Khaki',
];

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadService: UploadService,
  ) {}

  /**
   * Group-Aware Reviews Retrieval.
   * If the product belongs to a modelGroup, aggregates all active database reviews across all colorways in that group.
   */
  async getReviewsByProduct(productIdOrSlugOrGroup: string) {
    let siblingProducts: {
      id: string;
      name: string;
      slug: string;
      modelGroup: string | null;
      mainImage: string;
      colors: string[];
    }[] = [];

    let targetModelGroup: string | null = null;
    let baseModelName: string | null = null;

    // 1. Try finding by ID or Slug first
    const product = await this.prisma.db.product.findFirst({
      where: {
        OR: [{ id: productIdOrSlugOrGroup }, { slug: productIdOrSlugOrGroup }],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        modelGroup: true,
        mainImage: true,
        colors: true,
        categoryId: true,
      },
    });

    if (product) {
      targetModelGroup = product.modelGroup;
      baseModelName = this.extractBaseModelName(product.name);

      if (targetModelGroup) {
        siblingProducts = await this.prisma.db.product.findMany({
          where: {
            modelGroup: targetModelGroup,
          },
          select: {
            id: true,
            name: true,
            slug: true,
            modelGroup: true,
            mainImage: true,
            colors: true,
          },
        });
      } else if (baseModelName && baseModelName.length >= 4) {
        // Fallback for products without an explicit modelGroup yet
        siblingProducts = await this.prisma.db.product.findMany({
          where: {
            categoryId: product.categoryId,
            name: {
              startsWith: baseModelName,
              mode: 'insensitive',
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            modelGroup: true,
            mainImage: true,
            colors: true,
          },
          take: 12,
        });
      }

      if (siblingProducts.length === 0) {
        siblingProducts = [product];
      }
    } else {
      // 2. Check if productIdOrSlugOrGroup matches a modelGroup name directly
      siblingProducts = await this.prisma.db.product.findMany({
        where: {
          modelGroup: {
            equals: productIdOrSlugOrGroup,
            mode: 'insensitive',
          },
        },
        select: {
          id: true,
          name: true,
          slug: true,
          modelGroup: true,
          mainImage: true,
          colors: true,
        },
      });

      if (siblingProducts.length > 0) {
        targetModelGroup = productIdOrSlugOrGroup;
      }
    }

    const siblingIds = siblingProducts.map((p) => p.id);
    const productMap = new Map(siblingProducts.map((p) => [p.id, p]));

    // 3. Query all reviews from DB for these sibling product IDs
    const dbReviews =
      siblingIds.length > 0
        ? await this.prisma.db.review.findMany({
            where: {
              productId: { in: siblingIds },
              isActive: true,
            },
            include: {
              product: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  mainImage: true,
                  colors: true,
                },
              },
            },
            orderBy: { createdAt: 'desc' },
          })
        : [];

    const formattedReviews = dbReviews.map((r) => {
      const prod = r.product || productMap.get(r.productId);
      const colorLabel = prod ? this.resolveColorwayLabel(prod.name, prod.colors) : 'Original';

      return {
        id: r.id,
        userName: r.userName,
        name: r.userName,
        initials: this.extractInitials(r.userName),
        comment: r.comment,
        productImage: r.productImage || prod?.mainImage || '',
        image:
          r.productImage ||
          prod?.mainImage ||
          'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-logo.webp',
        rating: r.rating,
        membership: r.rating >= 5 ? 'platinum' : r.rating === 4 ? 'gold' : 'silver',
        colorway: colorLabel,
        colorHex: prod?.colors?.[0] || '#000000',
        productName: prod?.name || '',
        productId: r.productId,
        createdAt: r.createdAt.toISOString(),
        verified: true,
      };
    });

    const totalReviews = formattedReviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (formattedReviews.reduce((acc, cur) => acc + cur.rating, 0) / totalReviews).toFixed(1),
          )
        : 0;

    return {
      modelGroup: targetModelGroup,
      totalReviews,
      averageRating,
      reviews: formattedReviews,
      siblingCount: siblingProducts.length,
    };
  }

  async getAllReviews() {
    return this.prisma.db.review.findMany({
      include: {
        product: {
          select: { name: true, category: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createReview(data: {
    productId: string;
    userName: string;
    rating: number;
    comment: string;
    productImage?: string;
    isActive?: boolean;
  }) {
    return this.prisma.db.review.create({
      data: {
        productId: data.productId,
        userName: data.userName,
        rating: data.rating,
        comment: data.comment,
        productImage: data.productImage,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateReview(
    id: string,
    data: {
      userName?: string;
      rating?: number;
      comment?: string;
      productImage?: string;
      isActive?: boolean;
    },
  ) {
    const existing = await this.prisma.db.review.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Review not found');
    }

    if (
      data.productImage !== undefined &&
      data.productImage !== existing.productImage &&
      existing.productImage
    ) {
      try {
        await this.uploadService.deleteFile(existing.productImage);
      } catch (err) {
        console.error('Failed to delete old review image during update', err);
      }
    }

    return this.prisma.db.review.update({
      where: { id },
      data,
    });
  }

  async deleteReview(id: string) {
    const review = await this.prisma.db.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }

    if (review.productImage) {
      try {
        await this.uploadService.deleteFile(review.productImage);
      } catch (err) {
        console.error('Failed to clean up review image', err);
      }
    }

    return this.prisma.db.review.delete({
      where: { id },
    });
  }

  // --- Helper Methods ---

  private extractBaseModelName(name: string): string | null {
    if (!name) {
      return null;
    }
    const cleaned = name.split(/\s*[-–—/]\s*|\s*\(|\s*'/)[0]?.trim();
    return cleaned && cleaned.length >= 4 ? cleaned : null;
  }

  private extractInitials(name: string): string {
    if (!name) {
      return 'VB';
    }
    const parts = name.trim().split(/\s+/);
    if (parts.length > 1) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  private resolveColorwayLabel(name: string, colors: string[]): string {
    if (Array.isArray(colors) && colors.length > 0) {
      const resolvedNames: string[] = [];
      for (const raw of colors) {
        if (!raw) {
          continue;
        }
        const trimmed = raw.trim();
        if (trimmed.startsWith('#') || /^[0-9A-Fa-f]{6}$/.test(trimmed)) {
          const hex = (trimmed.startsWith('#') ? trimmed : `#${trimmed}`).toUpperCase();
          const matched = HEX_TO_NAME.get(hex);
          if (matched) {
            resolvedNames.push(matched);
            continue;
          }
        } else if (trimmed.length > 0 && trimmed.length <= 25) {
          resolvedNames.push(trimmed);
        }
      }
      if (resolvedNames.length > 0) {
        return Array.from(new Set(resolvedNames)).slice(0, 2).join(' / ');
      }
    }

    if (name) {
      const parts = name.split(/\s*[-–—/]\s*/);
      if (parts.length > 1) {
        const last = parts[parts.length - 1]?.trim();
        if (last && last.length <= 24) {
          return last;
        }
      }

      for (const kw of COMMON_COLOR_WORDS) {
        // eslint-disable-next-line security/detect-non-literal-regexp
        const regex = new RegExp(`\\b${kw}\\b`, 'i');
        if (regex.test(name)) {
          return kw;
        }
      }
    }

    return 'Original';
  }
}
