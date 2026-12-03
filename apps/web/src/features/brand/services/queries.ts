import { type Brand } from '@ff/schemas';

import { fetcher } from '@/lib/api-client';

/**
 * Fetch all brands from the backend service database.
 */
export async function getBrands(): Promise<Brand[]> {
  try {
    const data = await fetcher<Brand[]>('/brands', {
      next: { revalidate: 86400, tags: ['brands'] },
    });
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('Failed to fetch brands from backend:', error);
    return [];
  }
}

/**
 * Fetch a single brand by slug from the database.
 */
export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  if (!slug || typeof slug !== 'string') {
    return null;
  }

  const cleanSlug = decodeURIComponent(slug).toLowerCase().trim();

  try {
    const data = await fetcher<Brand>(`/brands/${encodeURIComponent(cleanSlug)}`);
    if (data?.name) {
      return data;
    }
  } catch (error) {
    console.warn(`Failed to fetch brand [${cleanSlug}] from backend:`, error);
  }

  return null;
}
