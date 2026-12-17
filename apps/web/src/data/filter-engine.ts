import { type Product } from '@ff/schemas';

import { formatColorLabel } from '@/features/cart/utils/format-color';
import { mapDbProductToSchema } from '@/features/product/utils/mapper';

/**
 * 1. COLOR PALETTE METADATA (For luxury visual swatches)
 */
export const COLOR_SWATCH_MAP: Record<string, { bg: string; border?: string; isLight?: boolean }> =
  {
    black: { bg: '#000000' },
    white: { bg: '#FFFFFF', border: '#E5E7EB', isLight: true },
    red: { bg: '#EF4444' },
    blue: { bg: '#3B82F6' },
    green: { bg: '#10B981' },
    grey: { bg: '#6B7280' },
    gray: { bg: '#6B7280' },
    yellow: { bg: '#F59E0B', isLight: true },
    gold: { bg: '#D97706' },
    silver: { bg: '#9CA3AF', isLight: true },
    brown: { bg: '#78350F' },
    orange: { bg: '#F97316' },
    pink: { bg: '#EC4899' },
    purple: { bg: '#8B5CF6' },
    zebra: {
      bg: 'linear-gradient(45deg, #000 25%, #fff 25%, #fff 50%, #000 50%, #000 75%, #fff 75%, #fff 100%)',
    },
    multi: { bg: 'linear-gradient(135deg, #EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6)' },
  };

/**
 * 2. THE FILTER ENGINE
 */
export function filterProducts(products: Product[], activeFilters: Record<string, string[]>) {
  return products.filter((product) => {
    for (const [key, selectedOptions] of Object.entries(activeFilters)) {
      if (!selectedOptions || selectedOptions.length === 0) {
        continue;
      }

      // 1. Price Range Check
      if (key === 'priceRange' && selectedOptions[0]) {
        const [min, max] = selectedOptions[0].split('-').map(Number);
        const price = product.price?.sellingPrice ?? 0;
        if (price < (min || 0) || (max && price > max)) {
          return false;
        }
        continue;
      }

      // 2. Brand Array Check
      if (key === 'brand') {
        const productBrands = product.brand || [];
        const match = productBrands.some((b) =>
          selectedOptions.some((opt) => opt.toLowerCase() === b.toLowerCase()),
        );
        if (!match) {
          return false;
        }
        continue;
      }

      // 4. Quality Check
      if (key === 'quality') {
        const quality = product.attributes?.quality;
        if (!quality) {
          return false;
        }
        const match = selectedOptions.some((opt) => {
          const cleanOpt = opt.toLowerCase().replace(/[-_\s]+/g, '');
          const cleanQ = quality.toLowerCase().replace(/[-_\s]+/g, '');
          return cleanOpt === cleanQ;
        });
        if (!match) {
          return false;
        }
        continue;
      }

      // 5. Colors Check
      if (key === 'colors') {
        const productColors = product.attributes?.colors || [];
        const match = productColors.some((c) =>
          selectedOptions.some((opt) => {
            const optLower = opt.toLowerCase().trim();
            const cLower = c.toLowerCase().trim();
            if (optLower === cLower) {
              return true;
            }
            const optLabel = formatColorLabel(opt).toLowerCase().trim();
            const cLabel = formatColorLabel(c).toLowerCase().trim();
            return Boolean(optLabel && cLabel && optLabel === cLabel);
          }),
        );
        if (!match) {
          return false;
        }
        continue;
      }

      // 6. Sizes Check
      if (key === 'sizes') {
        const productSizes = product.attributes?.sizes || [];
        const match = productSizes.some((s) =>
          selectedOptions.some((opt) => opt.toLowerCase() === s.toLowerCase()),
        );
        if (!match) {
          return false;
        }
        continue;
      }

      // 7. Generic Fallback Check
      const productObj = product as unknown as Record<string, unknown>;
      const attributesObj = (product.attributes || {}) as unknown as Record<string, unknown>;
      const targetValue =
        (Object.prototype.hasOwnProperty.call(productObj, key) ? productObj[key] : undefined) ??
        (Object.prototype.hasOwnProperty.call(attributesObj, key) ? attributesObj[key] : undefined);

      if (targetValue !== undefined && targetValue !== null) {
        if (Array.isArray(targetValue)) {
          const match = targetValue.some((val) =>
            selectedOptions.some((opt) => opt.toLowerCase() === String(val).toLowerCase()),
          );
          if (!match) {
            return false;
          }
        } else {
          const isPrimitive =
            typeof targetValue === 'string' ||
            typeof targetValue === 'number' ||
            typeof targetValue === 'boolean';

          const stringifiedValue = isPrimitive ? String(targetValue) : '';
          const match = selectedOptions.some(
            (opt) => opt.toLowerCase() === stringifiedValue.toLowerCase(),
          );
          if (!match) {
            return false;
          }
        }
      }
    }
    return true;
  });
}

export interface FacetCount {
  value: string;
  label: string;
  count: number;
}

/**
 * Extract available dynamic facets and counts from a list of products
 */
export function extractFacets(products: Product[]) {
  const brandMap = new Map<string, number>();
  const qualityMap = new Map<string, number>();
  const colorFacetMap = new Map<string, { value: string; label: string; count: number }>();
  const sizeMap = new Map<string, number>();

  let minPrice = Infinity;
  let maxPrice = 0;

  for (const product of products) {
    const price = product.price?.sellingPrice ?? 0;
    if (price < minPrice) {
      minPrice = price;
    }
    if (price > maxPrice) {
      maxPrice = price;
    }

    // Brands
    for (const b of product.brand || []) {
      const key = b.trim();
      if (key) {
        brandMap.set(key, (brandMap.get(key) || 0) + 1);
      }
    }

    // Quality
    if (product.attributes?.quality) {
      const q = product.attributes.quality;
      qualityMap.set(q, (qualityMap.get(q) || 0) + 1);
    }

    // Colors - group by human-readable color label and preserve hex for swatch display
    for (const c of product.attributes?.colors || []) {
      const raw = c.trim();
      if (!raw) {
        continue;
      }
      const label = formatColorLabel(raw);
      if (!label) {
        continue;
      }
      const existing = colorFacetMap.get(label);
      if (existing) {
        existing.count += 1;
        if (!existing.value.startsWith('#') && raw.startsWith('#')) {
          existing.value = raw;
        }
      } else {
        colorFacetMap.set(label, {
          value: raw,
          label,
          count: 1,
        });
      }
    }

    // Sizes
    for (const s of product.attributes?.sizes || []) {
      const key = s.trim();
      if (key) {
        sizeMap.set(key, (sizeMap.get(key) || 0) + 1);
      }
    }
  }

  const toFacetList = (map: Map<string, number>): FacetCount[] =>
    Array.from(map.entries())
      .map(([value, count]) => ({ value, label: value, count }))
      .sort((a, b) => b.count - a.count);

  const toQualityFacetList = (map: Map<string, number>): FacetCount[] =>
    Array.from(map.entries())
      .map(([value, count]) => {
        let label = value;
        const norm = value.toUpperCase().replace(/[-_\s]+/g, '_');
        if (norm === 'SEMI_UA') {
          label = 'Semi UA';
        } else if (norm === 'UA') {
          label = 'UA';
        } else if (value.includes('_')) {
          label = value.replace(/_/g, ' ');
        }
        return { value, label, count };
      })
      .sort((a, b) => b.count - a.count);

  return {
    brands: toFacetList(brandMap),
    qualities: toQualityFacetList(qualityMap),
    colors: Array.from(colorFacetMap.values()).sort((a, b) => b.count - a.count),
    sizes: Array.from(sizeMap.entries())
      .map(([value, count]) => ({ value, label: value, count }))
      .sort((a, b) => {
        const numA = Number(a.value);
        const numB = Number(b.value);
        if (!isNaN(numA) && !isNaN(numB)) {
          return numA - numB;
        }
        return a.value.localeCompare(b.value);
      }),
    minPrice: minPrice === Infinity ? 0 : minPrice,
    maxPrice: maxPrice === 0 ? 15000 : maxPrice,
  };
}

/**
 * 3. DATA FETCHING LOGIC
 */

export const getProductBySlug = async (slug: string): Promise<Product | undefined> => {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    const res = await fetch(`${API_URL}/products/${encodeURIComponent(slug)}`, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: false, tags: [`product-${slug}`, 'products'] },
    });
    if (!res.ok) {
      return undefined;
    }
    const p = await res.json();
    if (!p || typeof p !== 'object') {
      return undefined;
    }
    return mapDbProductToSchema(p);
  } catch (err) {
    console.error('getProductBySlug error:', err);
    return undefined;
  }
};

export const getSimilarProducts = async (
  category?: string | null,
  currentProductId?: string,
): Promise<Product[]> => {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    let filtered: Product[] = [];

    if (category && typeof category === 'string' && category.trim()) {
      const cleanCategory = category.trim().toLowerCase();
      const res = await fetch(
        `${API_URL}/products/category/${encodeURIComponent(cleanCategory)}?take=20`,
        {
          signal: AbortSignal.timeout(8000),
          next: { revalidate: false, tags: [`similar-products-${cleanCategory}`, 'products'] },
        },
      );
      if (res.ok) {
        const json = await res.json();
        const data = json.data || [];
        filtered = data
          .map(mapDbProductToSchema)
          .filter((p: Product) => p.id !== currentProductId)
          .slice(0, 10);
      }
    }

    if (filtered.length > 0) {
      return filtered;
    }

    // Fallback: If not enough products in same specific category, fetch featured drops
    const fallbackRes = await fetch(`${API_URL}/products/featured?take=10`, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: false, tags: ['products'] },
    });
    if (fallbackRes.ok) {
      const fallbackJson = await fallbackRes.json();
      return (fallbackJson.data || [])
        .map(mapDbProductToSchema)
        .filter((p: Product) => p.id !== currentProductId)
        .slice(0, 10);
    }

    return [];
  } catch (err) {
    console.error('getSimilarProducts error:', err);
    return [];
  }
};

export const getProductsByCategory = async (
  category?: string | null,
  gender?: string | null,
): Promise<Product[]> => {
  try {
    if (!category || typeof category !== 'string' || !category.trim()) {
      return [];
    }
    const cleanCategory = category.trim().toLowerCase();
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    const genderParam = gender ? `&gender=${encodeURIComponent(gender.toLowerCase())}` : '';
    const res = await fetch(
      `${API_URL}/products/category/${encodeURIComponent(cleanCategory)}?take=100${genderParam}`,
      {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 86400, tags: [`category-products-${cleanCategory}`] },
      },
    );
    if (!res.ok) {
      return [];
    }
    const json = await res.json();
    const data = json.data || [];
    return data.map(mapDbProductToSchema);
  } catch (err) {
    console.error('getProductsByCategory error:', err);
    return [];
  }
};

export const getProductsByBrand = async (
  brand?: string | null,
  skip = 0,
  take = 24,
): Promise<Product[]> => {
  try {
    if (!brand || typeof brand !== 'string' || !brand.trim()) {
      return [];
    }
    const cleanBrand = brand.trim();
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    const res = await fetch(
      `${API_URL}/products?brand=${encodeURIComponent(cleanBrand)}&skip=${skip}&take=${take}`,
      {
        signal: AbortSignal.timeout(8000),
        next: {
          revalidate: 86400,
          tags: ['brand-products', `brand-products-${cleanBrand.toLowerCase()}`],
        },
      },
    );
    if (!res.ok) {
      return [];
    }
    const json = await res.json();
    const data = json.data || [];
    return data.map(mapDbProductToSchema);
  } catch (err) {
    console.error('getProductsByBrand error:', err);
    return [];
  }
};

export const getProductsByCollection = async (
  collectionSlug?: string | null,
  collectionName?: string | null,
): Promise<Product[]> => {
  try {
    if (!collectionSlug || typeof collectionSlug !== 'string' || !collectionSlug.trim()) {
      return [];
    }
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    const decodedSlug = decodeURIComponent(collectionSlug.trim());
    const res = await fetch(
      `${API_URL}/products?collection=${encodeURIComponent(decodedSlug)}&take=100`,
      {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 86400, tags: [`collection-products-${decodedSlug.toLowerCase()}`] },
      },
    );
    if (!res.ok) {
      return [];
    }
    const json = await res.json();
    const data = json.data || [];
    const mapped: Product[] = data.map(mapDbProductToSchema);

    // Defense-in-depth: strictly filter to ensure only products belonging to this collection are returned
    const clean = (s?: string | null) => (s ? s.toLowerCase().replace(/[^a-z0-9]/g, '') : '');
    const targetSlug = clean(decodedSlug);
    const targetName = collectionName ? clean(collectionName) : targetSlug;

    return mapped.filter((p: Product) => {
      const prodCollections = p.marketing?.collections || [];
      return prodCollections.some((c) => {
        if (!c) {
          return false;
        }
        const cleanC = clean(c);
        return (
          cleanC === targetSlug ||
          cleanC === targetName ||
          c.toLowerCase() === decodedSlug.toLowerCase() ||
          c.toLowerCase() === collectionName?.toLowerCase()
        );
      });
    });
  } catch (err) {
    console.error('getProductsByCollection error:', err);
    return [];
  }
};

export const getNewArrivalsProducts = async (take = 24, skip = 0): Promise<Product[]> => {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    // Fetch latest products with 1h cache, updated immediately on-demand when products change
    const res = await fetch(`${API_URL}/products?skip=${skip}&take=${take}`, {
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86400, tags: ['new-arrivals-products', 'products'] },
    });
    if (!res.ok) {
      return [];
    }
    const json = await res.json();
    const data = json.data || [];
    const mapped: Product[] = data.map(mapDbProductToSchema);

    // Strictly ensure sorted from newest added to oldest (top to bottom)
    return mapped.sort((a: Product, b: Product) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
  } catch (err) {
    console.error('getNewArrivalsProducts error:', err);
    return [];
  }
};

export interface SearchResultsPayload {
  products: Product[];
  total: number;
  didYouMean?: string;
  query: string;
  isFallback?: boolean;
}

export const getSearchResults = async (query: string, take = 60): Promise<SearchResultsPayload> => {
  try {
    const clean = (query || '').trim();
    if (!clean) {
      return { products: [], total: 0, query: '' };
    }
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    const res = await fetch(
      `${API_URL}/products/search?q=${encodeURIComponent(clean)}&take=${take}`,
      {
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 86400, tags: [`search-${clean.toLowerCase()}`, 'products'] },
      },
    );
    if (!res.ok) {
      return { products: [], total: 0, query: clean };
    }
    const json = await res.json();
    const data = json.data || [];
    const mapped: Product[] = data.map(mapDbProductToSchema);
    return {
      products: mapped,
      total: json.meta?.total ?? mapped.length,
      didYouMean: json.meta?.didYouMean,
      query: clean,
      isFallback: Boolean(json.meta?.isFallback),
    };
  } catch (err) {
    console.error('getSearchResults error:', err);
    return { products: [], total: 0, query };
  }
};
