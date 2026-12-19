import type { MetadataRoute } from 'next';

import { getBrands } from '@/features/brand';
import { getAllCollections } from '@/features/collections/services/queries';
import { BUYING_GUIDES } from '@/features/guides';
import { SITE_URL } from '@/lib/seo';

export const revalidate = 86400;

interface SitemapProductItem {
  slug?: string;
  mainImage?: string;
  updatedAt?: string;
  createdAt?: string;
}

const STATIC_POLICY_LAST_MOD = new Date('2026-12-09T00:00:00.000Z');

function resolveImageUrl(image?: string): string | null {
  if (!image || typeof image !== 'string') {
    return null;
  }
  const trimmed = image.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${SITE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

async function getAllProductSlugs(): Promise<SitemapProductItem[]> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
  const items: SitemapProductItem[] = [];
  const take = 100;
  let skip = 0;

  try {
    // Paginate up to 2,000 products safely for the sitemap
    for (let page = 0; page < 20; page++) {
      const res = await fetch(`${API_URL}/products?skip=${skip}&take=${take}`, {
        next: { revalidate: 86400, tags: ['products'] },
      });
      if (!res.ok) {
        break;
      }
      const json = await res.json();
      const batch: SitemapProductItem[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
          ? json
          : [];
      if (batch.length === 0) {
        break;
      }
      items.push(...batch);
      if (batch.length < take) {
        break;
      }
      skip += take;
    }
  } catch (err) {
    console.error('Failed to fetch product slugs for sitemap:', err);
  }

  return items;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: {
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }[] = [
    { path: '', changeFrequency: 'daily', priority: 1.0 },
    { path: '/products', changeFrequency: 'daily', priority: 0.95 },
    { path: '/new-arrivals', changeFrequency: 'daily', priority: 0.9 },
    { path: '/snkrs', changeFrequency: 'daily', priority: 0.9 },
    { path: '/sale', changeFrequency: 'daily', priority: 0.9 },
    { path: '/collections', changeFrequency: 'daily', priority: 0.85 },
    { path: '/categories', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/brands', changeFrequency: 'weekly', priority: 0.85 },
    { path: '/category/men', changeFrequency: 'daily', priority: 0.85 },
    { path: '/category/women', changeFrequency: 'daily', priority: 0.85 },
    { path: '/category/kids', changeFrequency: 'weekly', priority: 0.75 },
    { path: '/categories/sneakers', changeFrequency: 'daily', priority: 0.85 },
    { path: '/categories/clothing', changeFrequency: 'daily', priority: 0.85 },
    { path: '/categories/watches', changeFrequency: 'daily', priority: 0.85 },
    { path: '/categories/slippers', changeFrequency: 'daily', priority: 0.8 },
    { path: '/categories/accessories', changeFrequency: 'daily', priority: 0.8 },
    ...['men', 'women'].flatMap((gender) =>
      ['sneakers', 'clothing', 'watches', 'slippers', 'accessories'].map((category) => ({
        path: `/category/${gender}/${category}`,
        changeFrequency: 'daily' as const,
        priority: 0.85,
      })),
    ),
    { path: '/help', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/help/about', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/help/faq', changeFrequency: 'weekly', priority: 0.75 },
    { path: '/help/shipping', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/help/returns', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/help/payments', changeFrequency: 'monthly', priority: 0.65 },
    { path: '/help/size-guide', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/help/quality-guide', changeFrequency: 'monthly', priority: 0.65 },
    { path: '/guides', changeFrequency: 'weekly', priority: 0.75 },
    ...BUYING_GUIDES.map((guide) => ({
      path: `/guides/${guide.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    { path: '/help/contact', changeFrequency: 'monthly', priority: 0.6 },
    { path: '/help/privacy-policy', changeFrequency: 'yearly', priority: 0.4 },
    { path: '/help/terms-conditions', changeFrequency: 'yearly', priority: 0.4 },
  ];

  const [products, collections, brands] = await Promise.all([
    getAllProductSlugs(),
    getAllCollections().catch(() => []),
    getBrands().catch(() => []),
  ]);

  const homepageImages = products
    .map((p) => resolveImageUrl(p.mainImage))
    .filter((url): url is string => Boolean(url))
    .slice(0, 8);

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: route.path.startsWith('/help') ? STATIC_POLICY_LAST_MOD : now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
    ...((route.path === '' || route.path === '/new-arrivals') && homepageImages.length > 0
      ? { images: homepageImages }
      : {}),
  }));

  const seenUrls = new Set(entries.map((e) => e.url));

  for (const col of collections) {
    if (!col?.slug || (col.productCount ?? 0) <= 0) {
      continue;
    }
    const url = `${SITE_URL}/collections/${encodeURIComponent(col.slug.toLowerCase())}`;
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      entries.push({
        url,
        lastModified: now,
        changeFrequency: 'daily',
        priority: 0.85,
      });
    }
  }

  for (const brand of brands) {
    if (!brand?.slug) {
      continue;
    }
    const url = `${SITE_URL}/brands/${encodeURIComponent(brand.slug.toLowerCase())}`;
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      entries.push({
        url,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  }

  for (const prod of products) {
    if (!prod?.slug) {
      continue;
    }
    const url = `${SITE_URL}/product/${encodeURIComponent(prod.slug)}`;
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      const lastMod = prod.updatedAt || prod.createdAt;
      const imageUrl = resolveImageUrl(prod.mainImage);
      entries.push({
        url,
        lastModified: lastMod ? new Date(lastMod) : now,
        changeFrequency: 'daily',
        priority: 0.9,
        ...(imageUrl ? { images: [imageUrl] } : {}),
      });
    }
  }

  return entries;
}
