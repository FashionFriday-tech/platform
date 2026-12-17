import type { Metadata } from 'next';

export const SITE_URL = 'https://www.fashionfriday.in';
export const SITE_NAME = 'Fashion Friday';
export const DEFAULT_OG_IMAGE = '/images/logos/ff-app-icon.png';

interface BuildPageMetadataOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  keywords?: string[];
  noIndex?: boolean;
  type?: 'website' | 'article';
}

/**
 * Builds consistent Next.js Metadata with unified canonical URLs, OpenGraph, and Twitter tags.
 * Pass `title` without the `| Fashion Friday` suffix — the root layout template appends it.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  keywords,
  noIndex = false,
  type = 'website',
}: BuildPageMetadataOptions): Metadata {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath === '/' ? '' : normalizedPath}`;
  let cleanTitle = title.trim();
  const suffixPattern = /\s*[|–—:-]\s*Fashion Friday$/i;
  while (suffixPattern.test(cleanTitle)) {
    cleanTitle = cleanTitle.replace(suffixPattern, '').trim();
  }
  const isSiteNameOnly = /^Fashion Friday$/i.test(cleanTitle);
  const ogTitle = isSiteNameOnly || !cleanTitle ? SITE_NAME : `${cleanTitle} | ${SITE_NAME}`;

  return {
    title: isSiteNameOnly || !cleanTitle ? { absolute: SITE_NAME } : cleanTitle,
    description,
    ...(keywords && keywords.length > 0 ? { keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(noIndex
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
    openGraph: {
      type,
      locale: 'en_IN',
      url: canonicalUrl,
      siteName: SITE_NAME,
      title: ogTitle,
      description,
      images: [
        {
          url: image || DEFAULT_OG_IMAGE,
          alt: ogTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      images: [image || DEFAULT_OG_IMAGE],
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path.startsWith('/') ? item.path : `/${item.path}`}`,
    })),
  };
}

export function buildCollectionJsonLd({
  name,
  description,
  path,
  images,
  items,
}: {
  name: string;
  description: string;
  path: string;
  images?: string[];
  items?: { name: string; url: string; image?: string }[];
}) {
  const url = `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const validImages = (images || []).filter(Boolean);

  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${url}#collection`,
    name,
    description,
    url,
    isPartOf: {
      '@id': `${SITE_URL}/#website`,
    },
    ...(validImages.length > 0 ? { image: validImages } : {}),
    ...(items && items.length > 0
      ? {
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: items.length,
            itemListElement: items.map((item, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: item.url,
              name: item.name,
              ...(item.image ? { image: item.image } : {}),
            })),
          },
        }
      : {}),
  };
}

export function buildFaqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}
