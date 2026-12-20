'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { type Product } from '@ff/schemas';

import { filterProducts } from '@/data/filter-engine';
import { useSettingsStore } from '@/store/settings-store';

import {
  clearReturningFlag,
  getCatalogueKey,
  getCatalogueState,
  isReturningToCatalogue,
  markNavigatingToProduct,
  restoreScrollPosition,
  saveCatalogueState,
} from '../services/catalogue-cache';

interface UseCatalogueProps {
  initialProducts: Product[];
  initialFilters?: Record<string, string[]>;
  categorySlug?: string;
  gender?: string;
  brandName?: string;
  collectionSlug?: string;
  isNewArrivals?: boolean;
}

const FILTER_QUERY_KEYS = [
  'category',
  'brand',
  'quality',
  'color',
  'size',
  'price',
  'gender',
  'stock',
] as const;

function parseFiltersFromUrl(): {
  filters: Record<string, string[]>;
  sort: string | null;
} {
  if (typeof window === 'undefined') {
    return { filters: {}, sort: null };
  }
  const params = new URLSearchParams(window.location.search);
  const filters: Record<string, string[]> = {};
  for (const key of FILTER_QUERY_KEYS) {
    const raw = params.get(key);
    if (raw) {
      const vals = raw
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      if (vals.length > 0) {
        filters[key] = vals;
      }
    }
  }
  const sort = params.get('sort');
  return { filters, sort };
}

export const useCatalogue = ({
  initialProducts,
  initialFilters = {},
  categorySlug,
  gender,
  brandName,
  collectionSlug,
  isNewArrivals,
}: UseCatalogueProps) => {
  const initialCached = useMemo(() => {
    if (typeof window === 'undefined') {
      return null;
    }
    const key = getCatalogueKey();
    if (isReturningToCatalogue(key)) {
      const cached = getCatalogueState(key);
      if (cached?.products && cached.products.length > 0) {
        return cached;
      }
    }
    return null;
  }, []);

  const initialThreshold = collectionSlug ? 100 : 24;

  const [allProducts, setAllProducts] = useState<Product[]>(
    () => initialCached?.products ?? initialProducts,
  );
  const allProductsRef = useRef<Product[]>(allProducts);

  useEffect(() => {
    allProductsRef.current = allProducts;
  }, [allProducts]);

  const urlInit = useMemo(() => parseFiltersFromUrl(), []);

  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>(() => {
    if (initialCached?.activeFilters && Object.keys(initialCached.activeFilters).length > 0) {
      return initialCached.activeFilters;
    }
    if (Object.keys(urlInit.filters).length > 0) {
      return urlInit.filters;
    }
    return initialFilters;
  });
  const [sortBy, setSortByState] = useState<string>(
    () => initialCached?.sortBy || urlInit.sort || 'newest',
  );
  const hasInteractedWithFiltersRef = useRef(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(() =>
    initialCached ? initialCached.hasMore : initialProducts.length >= initialThreshold,
  );

  const isRestoredRef = useRef(Boolean(initialCached));
  const prevCategoryKeyRef = useRef(
    `${categorySlug || ''}-${gender || ''}-${brandName || ''}-${collectionSlug || ''}-${isNewArrivals ? '1' : '0'}`,
  );

  // Restore previous catalogue state & scroll location if returning from a product detail page
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const key = getCatalogueKey();
    if (isReturningToCatalogue(key)) {
      const cached = initialCached || getCatalogueState(key);
      if (cached?.products && cached.products.length > 0) {
        isRestoredRef.current = true;
        if (!initialCached) {
          setAllProducts(cached.products);
          if (cached.activeFilters && Object.keys(cached.activeFilters).length > 0) {
            setActiveFilters(cached.activeFilters);
          }
          if (cached.sortBy) {
            setSortByState(cached.sortBy);
          }
          setHasMore(cached.hasMore);
        }

        const cleanup = restoreScrollPosition(cached.scrollY, cached.lastClickedProductId, () => {
          clearReturningFlag();
        });

        return cleanup;
      }
    }
  }, [initialCached]);

  // Sync when initialProducts or category/brand/collection props change
  useEffect(() => {
    const currentKey = `${categorySlug || ''}-${gender || ''}-${brandName || ''}-${collectionSlug || ''}-${isNewArrivals ? '1' : '0'}`;
    const categoryChanged = prevCategoryKeyRef.current !== currentKey;
    prevCategoryKeyRef.current = currentKey;

    if (categoryChanged) {
      isRestoredRef.current = false;
      setAllProducts(initialProducts);
      setHasMore(initialProducts.length >= initialThreshold);
      return;
    }

    if (!isRestoredRef.current) {
      setAllProducts(initialProducts);
      setHasMore(initialProducts.length >= initialThreshold);
    }
  }, [
    initialProducts,
    initialThreshold,
    collectionSlug,
    categorySlug,
    gender,
    brandName,
    isNewArrivals,
  ]);

  // Keep saved catalogue state & URL query parameters synced as products, filters, or sort change
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const key = getCatalogueKey();
    saveCatalogueState({
      key,
      products: allProducts,
      activeFilters,
      sortBy,
      hasMore,
    });

    const params = new URLSearchParams(window.location.search);
    for (const filterKey of FILTER_QUERY_KEYS) {
      params.delete(filterKey);
    }
    for (const [filterKey, values] of Object.entries(activeFilters)) {
      if (values && values.length > 0) {
        params.set(filterKey, values.join(','));
      }
    }
    if (sortBy && sortBy !== 'newest') {
      params.set('sort', sortBy);
    } else {
      params.delete('sort');
    }
    const queryStr = params.toString();
    const nextUrl = `${window.location.pathname}${queryStr ? `?${queryStr}` : ''}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [allProducts, activeFilters, sortBy, hasMore]);

  // Scroll back to top of grid when user changes filters or sort
  const scrollToTopOnFilter = useCallback(() => {
    if (typeof window !== 'undefined' && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const setActiveFiltersWithScroll = useCallback(
    (
      updater:
        | Record<string, string[]>
        | ((prev: Record<string, string[]>) => Record<string, string[]>),
    ) => {
      hasInteractedWithFiltersRef.current = true;
      setActiveFilters(updater);
      scrollToTopOnFilter();
    },
    [scrollToTopOnFilter],
  );

  const setSortBy = useCallback(
    (value: string) => {
      hasInteractedWithFiltersRef.current = true;
      setSortByState(value);
      scrollToTopOnFilter();
    },
    [scrollToTopOnFilter],
  );

  // Passive throttled scroll listener to keep scrollY up to date
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const key = getCatalogueKey();

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const handleScroll = () => {
      if (!timeoutId) {
        timeoutId = setTimeout(() => {
          timeoutId = null;
          saveCatalogueState({
            key,
            products: allProducts,
            activeFilters,
            sortBy,
            hasMore,
            scrollY: window.scrollY,
          });
        }, 150);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      window.removeEventListener('scroll', handleScroll);
    };
  }, [allProducts, activeFilters, sortBy, hasMore]);

  const handleProductClick = useCallback(
    (productId: string) => {
      if (typeof window === 'undefined') {
        return;
      }
      const key = getCatalogueKey();
      saveCatalogueState({
        key,
        products: allProducts,
        activeFilters,
        sortBy,
        hasMore,
        scrollY: window.scrollY,
        lastClickedProductId: productId,
      });
      markNavigatingToProduct(key, productId, window.scrollY);
    },
    [allProducts, activeFilters, sortBy, hasMore],
  );

  // Load more products dynamically
  const loadMore = useCallback(async () => {
    if (isLoadingMore || !hasMore) {
      return;
    }
    setIsLoadingMore(true);

    try {
      const skip = allProducts.length;
      const take = 24;
      const params = new URLSearchParams({
        skip: String(skip),
        take: String(take),
      });

      if (brandName) {
        params.set('brand', brandName);
      }
      if (collectionSlug) {
        params.set('collection', collectionSlug);
      }
      if (!isNewArrivals && !collectionSlug && categorySlug && categorySlug !== 'all') {
        params.set('category', categorySlug);
      }
      if (gender) {
        params.set('gender', gender);
      }

      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) {
        setHasMore(false);
        return;
      }

      const json = await res.json();
      let newItems: Product[] = json.data || [];

      if (gender) {
        const targetGender = gender.toLowerCase();
        newItems = newItems.filter((p: Product) => {
          const pGender = p.gender?.toLowerCase() || 'unisex';
          return pGender === targetGender || pGender === 'unisex';
        });
      }

      // Defense-in-depth: if collectionSlug is present, strictly filter to ensure products belong to this collection
      if (collectionSlug) {
        const clean = (s?: string | null) => (s ? s.toLowerCase().replace(/[^a-z0-9]/g, '') : '');
        const target = clean(collectionSlug);
        newItems = newItems.filter((p: Product) => {
          const colList = p.marketing?.collections || [];
          return colList.some((c) => {
            if (!c) {
              return false;
            }
            return clean(c) === target || c.toLowerCase() === collectionSlug.toLowerCase();
          });
        });
      }

      const existingIds = new Set(allProductsRef.current.map((p) => p.id));
      const uniqueNew = newItems.filter((p) => !existingIds.has(p.id));

      if (uniqueNew.length === 0) {
        setHasMore(false);
      } else {
        setAllProducts((prev) => {
          const prevIds = new Set(prev.map((p) => p.id));
          const toAdd = uniqueNew.filter((p) => !prevIds.has(p.id));
          return toAdd.length > 0 ? [...prev, ...toAdd] : prev;
        });

        if (json.meta && typeof json.meta.hasMore === 'boolean') {
          setHasMore(json.meta.hasMore);
        } else if (newItems.length < take) {
          setHasMore(false);
        }
      }
    } catch (err) {
      console.error('Failed to load more products:', err);
      setHasMore(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [
    isLoadingMore,
    hasMore,
    allProducts.length,
    brandName,
    collectionSlug,
    categorySlug,
    gender,
    isNewArrivals,
  ]);

  // --- AUTO-SCROLL ENGINE ---
  const settings = useSettingsStore((state) => state.settings);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const scrollRef = useRef<number | null>(null);

  // Use a ref for the speed so the animation loop always has the latest value
  const speedRef = useRef(settings.autoScrollLevel);

  useEffect(() => {
    speedRef.current = settings.autoScrollLevel;
  }, [settings.autoScrollLevel]);

  // STOPS THE SCROLL: Immediately cancels the frame and resets state
  const stopAutoScroll = useCallback(() => {
    if (scrollRef.current !== null) {
      cancelAnimationFrame(scrollRef.current);
      scrollRef.current = null;
    }
    setIsAutoScrolling(false);
  }, []);

  // START/TOGGLE LOGIC
  const toggleAutoScroll = useCallback(() => {
    if (isAutoScrolling) {
      stopAutoScroll();
      return;
    }

    setIsAutoScrolling(true);

    const scrollStep = () => {
      // If the state was set to false, do not schedule next frame
      if (scrollRef.current === null) {
        return;
      }

      window.scrollBy({ top: speedRef.current, behavior: 'auto' });

      const isAtBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 10;

      if (isAtBottom) {
        stopAutoScroll();
      } else {
        scrollRef.current = requestAnimationFrame(scrollStep);
      }
    };

    // Initialize the first frame
    scrollRef.current = requestAnimationFrame(scrollStep);
  }, [isAutoScrolling, stopAutoScroll]);

  // FIX: Detect any user interaction to kill the scroll immediately
  useEffect(() => {
    const handleInteraction = () => {
      // Check if a frame is currently scheduled
      if (scrollRef.current !== null) {
        stopAutoScroll();
      }
    };

    // Capture phase listeners (true) ensure we catch the event before other logic
    window.addEventListener('wheel', handleInteraction, { passive: true, capture: true });
    window.addEventListener('touchstart', handleInteraction, { passive: true, capture: true });
    window.addEventListener('mousedown', handleInteraction, { passive: true, capture: true });
    window.addEventListener('keydown', handleInteraction, { passive: true, capture: true });

    return () => {
      window.removeEventListener('wheel', handleInteraction, true);
      window.removeEventListener('touchstart', handleInteraction, true);
      window.removeEventListener('mousedown', handleInteraction, true);
      window.removeEventListener('keydown', handleInteraction, true);
      if (scrollRef.current) {
        cancelAnimationFrame(scrollRef.current);
      }
    };
  }, [stopAutoScroll]);

  // --- FILTER & SORT LOGIC ---
  const filteredAndSortedProducts = useMemo(() => {
    const result = filterProducts(allProducts, activeFilters);
    const sorted = [...result];

    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => (a.price?.sellingPrice ?? 0) - (b.price?.sellingPrice ?? 0));
        break;
      case 'price-desc':
        sorted.sort((a, b) => (b.price?.sellingPrice ?? 0) - (a.price?.sellingPrice ?? 0));
        break;
      case 'newest':
        sorted.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return dateB - dateA;
        });
        break;
      case 'rating':
        sorted.sort((a, b) => (b.rating?.averageRating ?? 0) - (a.rating?.averageRating ?? 0));
        break;
      case 'discount':
        sorted.sort((a, b) => {
          const discA =
            a.price?.ogPrice && a.price.ogPrice > a.price.sellingPrice
              ? (a.price.ogPrice - a.price.sellingPrice) / a.price.ogPrice
              : 0;
          const discB =
            b.price?.ogPrice && b.price.ogPrice > b.price.sellingPrice
              ? (b.price.ogPrice - b.price.sellingPrice) / b.price.ogPrice
              : 0;
          return discB - discA;
        });
        break;
      case 'popularity':
        sorted.sort((a, b) => (b.liveMatrix?.liveSold ?? 0) - (a.liveMatrix?.liveSold ?? 0));
        break;
      case 'featured':
        sorted.sort(
          (a, b) => (b.marketing?.isFeatured ? 1 : 0) - (a.marketing?.isFeatured ? 1 : 0),
        );
        break;
      default:
        // Keep initial curated order
        break;
    }
    return sorted;
  }, [allProducts, activeFilters, sortBy]);

  const handleFilterChange = useCallback(
    (key: string, value: string, isSingleSelect = false) => {
      hasInteractedWithFiltersRef.current = true;
      setActiveFilters((prev) => {
        const currentValues = Object.prototype.hasOwnProperty.call(prev, key) ? prev[key] : [];
        if (isSingleSelect) {
          // Toggle if same value is clicked again
          if (currentValues[0] === value) {
            const { [key]: _, ...rest } = prev;
            return rest;
          }
          return { ...prev, [key]: [value] };
        }
        const newValues = currentValues.includes(value)
          ? currentValues.filter((v) => v !== value)
          : [...currentValues, value];

        if (newValues.length === 0) {
          const { [key]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [key]: newValues };
      });
      scrollToTopOnFilter();
    },
    [scrollToTopOnFilter],
  );

  const clearFilters = useCallback(() => {
    hasInteractedWithFiltersRef.current = true;
    setActiveFilters({});
    scrollToTopOnFilter();
  }, [scrollToTopOnFilter]);

  const removeFilterValue = useCallback(
    (key: string, value: string) => {
      hasInteractedWithFiltersRef.current = true;
      setActiveFilters((prev) => {
        const currentValues = prev[key] || [];
        const newValues = currentValues.filter((v) => v !== value);
        if (newValues.length === 0) {
          const { [key]: _, ...rest } = prev;
          return rest;
        }
        return { ...prev, [key]: newValues };
      });
      scrollToTopOnFilter();
    },
    [scrollToTopOnFilter],
  );

  return {
    products: filteredAndSortedProducts,
    activeFilters,
    setActiveFilters: setActiveFiltersWithScroll,
    handleFilterChange,
    clearFilters,
    removeFilterValue,
    sortBy,
    setSortBy,
    totalResults: filteredAndSortedProducts.length,
    isAutoScrolling,
    toggleAutoScroll,
    hasMore,
    isLoadingMore,
    loadMore,
    handleProductClick,
  };
};
