import { Gender, Prisma, ProductStatus } from '@ff/database';
import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../database/prisma.service';
import { ProductsRepository } from '../products.repository';

function levenshteinDistance(s1: string, s2: string): number {
  if (typeof s1 !== 'string' || typeof s2 !== 'string') {
    return 0;
  }

  // Constrain string lengths using Math.min to prevent loop bound injection (DoS)
  const MAX_SEARCH_LEN = 32;
  const len1 = Math.min(s1.length, MAX_SEARCH_LEN);
  const len2 = Math.min(s2.length, MAX_SEARCH_LEN);

  if (len1 === 0) {
    return len2;
  }
  if (len2 === 0) {
    return len1;
  }

  const a = s1.slice(0, len1).toLowerCase();
  const b = s2.slice(0, len2).toLowerCase();
  const matrix: number[][] = [];

  for (let i = 0; i <= len2; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= len1; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= len2; i++) {
    for (let j = 1; j <= len1; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1, // insertion
          matrix[i - 1][j] + 1, // deletion
        );
      }
    }
  }

  return matrix[len2][len1];
}

const SYNONYM_MAP: Record<string, string[]> = {
  shoe: ['Sneakers', 'Nike', 'Crocs'],
  shoes: ['Sneakers', 'Nike', 'Crocs'],
  sneaker: ['Sneakers', 'Nike'],
  sneakers: ['Sneakers', 'Nike'],
  kicks: ['Sneakers', 'Nike'],
  runner: ['Pegasus', 'Running', 'Sneakers'],
  running: ['Pegasus', 'Running Pro', 'Sneakers'],
  watch: ['Rolex', 'Watches'],
  watches: ['Rolex', 'Watches'],
  timepiece: ['Rolex', 'Watches'],
  clog: ['Crocs'],
  clogs: ['Crocs'],
  basketball: ['KD18', 'LeBron', 'Basketball Pro'],
  jordan: ['Air Force', 'Retro', 'Sneakers', 'Nike'],
  streetwear: ['Lifestyle', 'Y2K Style', 'Sneakers'],
  retro: ['Classic Retro', 'Air Force', 'Nike'],
};

@Injectable()
export class PublicProductsService {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly prisma: PrismaService,
  ) {}

  private paginate([total, data]: [number, any[]], skip: number, take: number) {
    return {
      data,
      meta: {
        total,
        skip,
        take,
        page: Math.floor(skip / take) + 1,
        totalPages: Math.ceil(total / take),
      },
    };
  }

  async getPublicProducts(skip = 0, take = 10, brand?: string, collection?: string) {
    const where: any = {
      status: ProductStatus.PUBLISHED,
    };

    if (brand) {
      let decoded = brand.trim();
      try {
        decoded = decodeURIComponent(brand).trim();
      } catch {
        // Keep raw brand query if malformed percent-encoding
      }
      const normalized = decoded.toLowerCase();
      const withSpaces = normalized.replace(/-/g, ' ');
      const withHyphens = normalized.replace(/\s+/g, '-');
      const withoutHyphens = normalized.replace(/-/g, '');

      let canonicalBrandName: string | undefined;
      let canonicalBrandSlug: string | undefined;
      try {
        const matchedBrand = await this.prisma.db.brand.findFirst({
          where: {
            OR: [
              { slug: { equals: normalized, mode: 'insensitive' } },
              { slug: { equals: withHyphens, mode: 'insensitive' } },
              { slug: { equals: withoutHyphens, mode: 'insensitive' } },
              { name: { equals: decoded, mode: 'insensitive' } },
              { name: { equals: withSpaces, mode: 'insensitive' } },
            ],
            isActive: true,
          },
          select: { name: true, slug: true },
        });
        if (matchedBrand) {
          canonicalBrandName = matchedBrand.name;
          canonicalBrandSlug = matchedBrand.slug;
        }
      } catch {
        // ignore
      }

      const titleCase = decoded
        .split(/[\s-]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
      const variants = Array.from(
        new Set(
          [
            decoded,
            decoded.toUpperCase(),
            decoded.toLowerCase(),
            decoded.replace(/-/g, ' '),
            decoded.replace(/-/g, ' ').toUpperCase(),
            decoded.replace(/-/g, ' ').toLowerCase(),
            titleCase,
            canonicalBrandName,
            canonicalBrandName?.toUpperCase(),
            canonicalBrandName?.toLowerCase(),
            canonicalBrandSlug,
          ].filter((v): v is string => Boolean(v)),
        ),
      );

      where.OR = [
        { brand: { hasSome: variants } },
        {
          name: { contains: canonicalBrandName ?? decoded.replace(/-/g, ' '), mode: 'insensitive' },
        },
      ];
    }

    if (collection) {
      const decoded = decodeURIComponent(collection).trim();
      let collectionName: string | undefined;
      try {
        const found = await this.prisma.db.collection.findFirst({
          where: {
            OR: [
              { slug: { equals: decoded, mode: 'insensitive' } },
              { name: { equals: decoded.replace(/-/g, ' '), mode: 'insensitive' } },
            ],
          },
          select: { name: true, slug: true },
        });
        if (found) {
          collectionName = found.name;
        }
      } catch {
        // ignore
      }

      const variants = [
        decoded,
        decoded.toLowerCase(),
        decoded.toUpperCase(),
        decoded.replace(/-/g, ' '),
        decoded.replace(/-/g, ' ').toUpperCase(),
        collectionName,
        collectionName?.toLowerCase(),
        collectionName?.toUpperCase(),
        decoded
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' '),
      ].filter(Boolean) as string[];

      where.collections = {
        hasSome: Array.from(new Set(variants)),
      };
    }

    const result = await this.productsRepository.findPublicProducts({
      skip,
      take,
      where,
      orderBy: { createdAt: 'desc' as const },
    });
    return this.paginate(result, skip, take);
  }

  private cachedBrandsAndCategories?: {
    data: {
      brands: { name: string; slug: string }[];
      categories: { name: string; slug: string }[];
    };
    expiresAt: number;
  };

  private async getBrandsAndCategories() {
    const now = Date.now();
    if (this.cachedBrandsAndCategories && this.cachedBrandsAndCategories.expiresAt > now) {
      return this.cachedBrandsAndCategories.data;
    }

    const data = await this.productsRepository.findDistinctBrandsAndCategories();
    this.cachedBrandsAndCategories = {
      data,
      expiresAt: now + 5 * 60 * 1000, // 5 min TTL
    };
    return data;
  }

  private findBestTypoMatch(
    query: string,
    brands: { name: string; slug: string }[],
    categories: { name: string; slug: string }[],
  ): string | undefined {
    const clean = query.trim().toLowerCase();
    if (clean.length < 3) {
      return undefined;
    }

    const candidates = [...brands.map((b) => b.name), ...categories.map((c) => c.name)];

    let bestCandidate: string | undefined;
    let minDistance = Infinity;

    for (const candidate of candidates) {
      const dist = levenshteinDistance(clean, candidate);
      const maxAllowed = clean.length <= 4 ? 1 : clean.length <= 7 ? 2 : 3;

      if (dist <= maxAllowed && dist < minDistance) {
        minDistance = dist;
        bestCandidate = candidate;
      }
    }

    return bestCandidate;
  }

  private async executeSearch(
    searchTerm: string,
    brands: { name: string; slug: string }[],
    skip: number,
    take: number,
  ) {
    const term = searchTerm.trim();
    if (!term) {
      return { total: 0, products: [] };
    }

    const lowerTerm = term.toLowerCase();

    // Find brands that contain this term
    const matchedBrandNames = brands
      .filter((b) => b.name.toLowerCase().includes(lowerTerm))
      .map((b) => b.name);

    // Split multi-word query into distinct tokens
    const tokens = term.split(/\s+/).filter((t) => t.length > 1);

    const orConditions: any[] = [
      { name: { contains: term, mode: 'insensitive' } },
      { description: { contains: term, mode: 'insensitive' } },
      { category: { name: { contains: term, mode: 'insensitive' } } },
    ];

    if (matchedBrandNames.length > 0) {
      const brandVariants = Array.from(
        new Set(
          matchedBrandNames.flatMap((n) => [
            n,
            n.toUpperCase(),
            n.toLowerCase(),
            n.replace(/-/g, ' '),
            n.replace(/-/g, ' ').toUpperCase(),
          ]),
        ),
      );
      orConditions.push({ brand: { hasSome: brandVariants } });
    }

    // Check synonym map
    const synonyms = SYNONYM_MAP[lowerTerm] || [];
    for (const token of tokens) {
      const tokenSynonyms = SYNONYM_MAP[token.toLowerCase()];
      if (tokenSynonyms) {
        synonyms.push(...tokenSynonyms);
      }
    }

    if (synonyms.length > 0) {
      const uniqueSynonyms = Array.from(new Set(synonyms));
      uniqueSynonyms.forEach((syn) => {
        orConditions.push({ name: { contains: syn, mode: 'insensitive' } });
        orConditions.push({ description: { contains: syn, mode: 'insensitive' } });
        orConditions.push({ category: { name: { contains: syn, mode: 'insensitive' } } });
      });
    }

    // Try primary search with exact/synonym conditions
    let [total, products] = await this.productsRepository.findPublicProducts({
      skip,
      take,
      where: {
        status: ProductStatus.PUBLISHED,
        OR: orConditions,
      },
      orderBy: { createdAt: 'desc' },
    });

    // If multi-word search yielded 0 results, fall back to matching ANY token
    if (total === 0 && tokens.length > 1) {
      const tokenOrConditions: any[] = [];
      tokens.forEach((t) => {
        tokenOrConditions.push({ name: { contains: t, mode: 'insensitive' } });
        tokenOrConditions.push({ description: { contains: t, mode: 'insensitive' } });
      });

      const fallbackResult = await this.productsRepository.findPublicProducts({
        skip,
        take,
        where: {
          status: ProductStatus.PUBLISHED,
          OR: tokenOrConditions,
        },
        orderBy: { createdAt: 'desc' },
      });

      total = fallbackResult[0];
      products = fallbackResult[1];
    }

    return { total, products };
  }

  async getProductsBySearch(q: string, skip = 0, take = 50) {
    const rawQuery = (q || '').trim().slice(0, 80);
    if (!rawQuery) {
      return this.paginate([0, []], skip, take);
    }

    const { brands, categories } = await this.getBrandsAndCategories();

    let { total, products } = await this.executeSearch(rawQuery, brands, skip, take);
    let didYouMean: string | undefined;
    let isFallback = false;

    // Typo fallback if 0 matches (e.g. "nuke" -> "Nike")
    if (total === 0) {
      const corrected = this.findBestTypoMatch(rawQuery, brands, categories);
      if (corrected && corrected.toLowerCase() !== rawQuery.toLowerCase()) {
        const typoResult = await this.executeSearch(corrected, brands, skip, take);
        if (typoResult.total > 0) {
          total = typoResult.total;
          products = typoResult.products;
          didYouMean = corrected;
        }
      }
    }

    // If still 0 matches, return top published products as recommendations rather than an empty screen
    if (total === 0) {
      const recommendedResult = await this.productsRepository.findPublicProducts({
        skip: 0,
        take: 12,
        where: { status: ProductStatus.PUBLISHED },
        orderBy: { createdAt: 'desc' },
      });
      total = recommendedResult[0];
      products = recommendedResult[1];
      isFallback = true;
    }

    const paginated = this.paginate([total, products], skip, take);
    return {
      ...paginated,
      meta: {
        ...paginated.meta,
        query: rawQuery,
        didYouMean,
        isFallback,
      },
    };
  }

  async getSearchSuggestions(q?: string) {
    const rawQuery = (q || '').trim().slice(0, 80);
    const { brands, categories } = await this.getBrandsAndCategories();

    // When query is empty, provide dynamic popular brands & categories from database
    if (!rawQuery) {
      return {
        popular: [
          ...brands.slice(0, 6).map((b) => b.name),
          ...categories.slice(0, 4).map((c) => c.name),
        ],
        brands: [],
        categories: [],
        products: [],
        didYouMean: undefined,
      };
    }

    const matchingBrands = brands
      .filter((b) => b.name.toLowerCase().includes(rawQuery.toLowerCase()))
      .slice(0, 5);

    const matchingCategories = categories
      .filter((c) => c.name.toLowerCase().includes(rawQuery.toLowerCase()))
      .slice(0, 5);

    const matchedBrandNames = matchingBrands.map((b) => b.name);
    const extraKeywords: string[] = [];
    const lowerQuery = rawQuery.toLowerCase();
    if (SYNONYM_MAP[lowerQuery]) {
      extraKeywords.push(...SYNONYM_MAP[lowerQuery]);
    }
    const queryTokens = rawQuery.split(/\s+/).filter((t) => t.length > 1);
    for (const t of queryTokens) {
      if (SYNONYM_MAP[t.toLowerCase()]) {
        extraKeywords.push(...SYNONYM_MAP[t.toLowerCase()]);
      }
    }
    const uniqueKeywords = Array.from(new Set(extraKeywords));

    let products = await this.productsRepository.findQuickSuggestions(
      rawQuery,
      matchedBrandNames,
      uniqueKeywords,
    );

    let didYouMean: string | undefined;
    if (products.length === 0 && matchingBrands.length === 0 && matchingCategories.length === 0) {
      const corrected = this.findBestTypoMatch(rawQuery, brands, categories);
      if (corrected && corrected.toLowerCase() !== rawQuery.toLowerCase()) {
        didYouMean = corrected;
        const typoBrand = brands.filter((b) => b.name.toLowerCase() === corrected.toLowerCase());
        products = await this.productsRepository.findQuickSuggestions(
          corrected,
          typoBrand.map((b) => b.name),
        );
      }
    }

    return {
      brands: matchingBrands,
      categories: matchingCategories,
      products,
      didYouMean,
    };
  }

  async getFeaturedProducts(skip = 0, take = 10) {
    const result = await this.productsRepository.findPublicProducts({
      skip,
      take,
      where: {
        status: ProductStatus.PUBLISHED,
        isFeatured: true,
      },
    });
    return this.paginate(result, skip, take);
  }

  async getTrendingProducts(skip = 0, take = 10) {
    const result = await this.productsRepository.findPublicProducts({
      skip,
      take,
      where: {
        status: ProductStatus.PUBLISHED,
      },
      orderBy: {
        averageRating: 'desc' as const,
      },
    });
    return this.paginate(result, skip, take);
  }

  async getProductsByCategory(categorySlug: string, skip = 0, take = 10, gender?: string) {
    const clean = categorySlug.trim().toLowerCase();
    const baseSlug = clean.replace(/^(men|women)-/, '');
    const upperGender = gender?.trim().toUpperCase();
    const validGender: Gender | undefined =
      upperGender === Gender.MEN || upperGender === Gender.WOMEN || upperGender === Gender.UNISEX
        ? (upperGender as Gender)
        : undefined;

    const categoryIds = await this.productsRepository.findMatchingCategoryIds(
      categorySlug,
      validGender,
    );

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.PUBLISHED,
      ...(categoryIds.length > 0
        ? { categoryId: { in: categoryIds } }
        : {
            OR: [
              { categoryId: categorySlug },
              { category: { slug: { equals: clean, mode: 'insensitive' } } },
              { category: { name: { equals: clean, mode: 'insensitive' } } },
              { category: { slug: { contains: baseSlug, mode: 'insensitive' } } },
              { category: { name: { contains: baseSlug, mode: 'insensitive' } } },
            ],
          }),
      ...(validGender
        ? {
            gender: {
              in: validGender === Gender.UNISEX ? [Gender.UNISEX] : [validGender, Gender.UNISEX],
            },
          }
        : {}),
    };

    const result = await this.productsRepository.findPublicProducts({
      skip,
      take,
      where,
      orderBy: [{ createdAt: 'desc' as const }, { id: 'asc' as const }] as any,
    });
    return this.paginate(result, skip, take);
  }

  async getProductBySlug(slug: string) {
    const product = await this.productsRepository.findBySlug(slug);
    if (!product) {
      throw new NotFoundException('Product not found');
    }

    const currentProduct = product as any;
    const modelGroup: string | null = currentProduct.modelGroup || null;

    let rawVariants: {
      id: string;
      name: string;
      slug: string;
      mainImage: string;
      colors: string[];
      totalStock: number;
      sellingPrice: any;
    }[] = [];

    // 1. Primary path: Explicit modelGroup with B-Tree index scan (sub-millisecond, low storage & CPU)
    if (modelGroup?.trim()) {
      rawVariants = await (this.prisma.db.product.findMany as any)({
        where: {
          modelGroup: modelGroup.trim(),
          status: 'PUBLISHED',
        },
        select: {
          id: true,
          name: true,
          slug: true,
          mainImage: true,
          colors: true,
          totalStock: true,
          sellingPrice: true,
        },
        orderBy: { createdAt: 'asc' },
      });
    } else {
      // 2. Scalable fallback for previously created products without modelGroup yet
      const baseName = this.extractBaseModelName(product.name);
      if (baseName && baseName.length >= 4) {
        rawVariants = await this.prisma.db.product.findMany({
          where: {
            status: 'PUBLISHED',
            categoryId: product.categoryId,
            name: {
              startsWith: baseName,
              mode: 'insensitive',
            },
          },
          select: {
            id: true,
            name: true,
            slug: true,
            mainImage: true,
            colors: true,
            totalStock: true,
            sellingPrice: true,
          },
          take: 12,
          orderBy: { createdAt: 'asc' },
        });
      }
    }

    const colorVariants = rawVariants.map((v) => ({
      id: v.id,
      name: v.name,
      slug: v.slug,
      mainImage: v.mainImage,
      colors: v.colors,
      totalStock: v.totalStock,
      sellingPrice: Number(v.sellingPrice) || 0,
      isCurrent: v.id === product.id,
    }));

    return {
      ...product,
      colorVariants,
    };
  }

  private extractBaseModelName(name: string): string | null {
    if (!name) {
      return null;
    }
    const cleaned = name.split(/\s*[-–—/]\s*|\s*\(|\s*'/)[0]?.trim();
    return cleaned && cleaned.length >= 4 ? cleaned : null;
  }

  async trackProductClick(idOrSlug: string, userId: string) {
    try {
      let productId = idOrSlug;
      const prod = await this.prisma.db.product.findFirst({
        where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
        select: { id: true },
      });
      if (prod) {
        productId = prod.id;
      }

      await this.prisma.db.productClickLog.upsert({
        where: {
          productId_userId: { productId, userId },
        },
        create: {
          productId,
          userId,
          clickCount: 1,
          lastClickedAt: new Date(),
        },
        update: {
          clickCount: { increment: 1 },
          lastClickedAt: new Date(),
        },
      });
      return { tracked: true };
    } catch {
      return { tracked: false };
    }
  }

  async subscribeRestockNotification(idOrSlug: string, userId: string) {
    let productId = idOrSlug;
    const prod = await this.prisma.db.product.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      select: { id: true },
    });
    if (prod) {
      productId = prod.id;
    }

    await this.prisma.db.productNotification.upsert({
      where: {
        productId_userId: { productId, userId },
      },
      create: {
        productId,
        userId,
      },
      update: {
        createdAt: new Date(),
      },
    });
    return { success: true };
  }

  async getRestockNotificationStatus(idOrSlug: string, userId: string) {
    let productId = idOrSlug;
    const prod = await this.prisma.db.product.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
      select: { id: true },
    });
    if (prod) {
      productId = prod.id;
    }

    const found = await this.prisma.db.productNotification.findUnique({
      where: {
        productId_userId: { productId, userId },
      },
    });
    return { isNotified: Boolean(found) };
  }
}
