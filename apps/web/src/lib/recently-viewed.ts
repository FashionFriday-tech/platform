export interface RecentlyViewedItem {
  id: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  ogPrice?: number;
  rating?: number;
  brandName?: string;
  brandLogo?: string | null;
}

const STORAGE_KEY = 'ff_recently_viewed_v1';
const MAX_ITEMS = 10;

export function getRecentlyViewedProducts(): RecentlyViewedItem[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter(
        (item): item is RecentlyViewedItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.slug === 'string' &&
          typeof item.name === 'string' &&
          typeof item.image === 'string' &&
          typeof item.price === 'number',
      )
      .slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function addRecentlyViewedProduct(item: RecentlyViewedItem): void {
  if (typeof window === 'undefined' || !item?.id || !item?.slug) {
    return;
  }
  try {
    const existing = getRecentlyViewedProducts();
    const filtered = existing.filter((p) => p.id !== item.id && p.slug !== item.slug);
    const next = [item, ...filtered].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota/privacy errors
  }
}
