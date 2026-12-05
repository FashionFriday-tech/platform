import { NextResponse } from 'next/server';

import { SITE_NAME, SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

interface FeedProduct {
  id: string;
  slug: string;
  name: string;
  description?: string;
  mainImage?: string;
  sellingPrice?: number | string;
  price?: { sellingPrice?: number | string };
  totalStock?: number;
  inventory?: { totalStock?: number };
  brand?: string | string[];
  categoryId?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveImageUrl(image?: string): string {
  if (!image) {
    return `${SITE_URL}/images/logos/ff-app-icon.png`;
  }
  if (image.startsWith('http://') || image.startsWith('https://')) {
    return image;
  }
  return `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`;
}

export async function GET() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
  const products: FeedProduct[] = [];
  const take = 100;
  let skip = 0;

  try {
    for (let page = 0; page < 20; page++) {
      const res = await fetch(`${API_URL}/products?skip=${skip}&take=${take}`, {
        next: { revalidate: 3600, tags: ['products'] },
      });
      if (!res.ok) {
        break;
      }
      const json = await res.json();
      const batch: FeedProduct[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
          ? json
          : [];
      if (batch.length === 0) {
        break;
      }
      products.push(...batch);
      if (batch.length < take) {
        break;
      }
      skip += take;
    }
  } catch (err) {
    console.error('Failed to build Google Shopping feed:', err);
  }

  const itemsXml = products
    .filter((p) => p?.slug && p?.name)
    .map((p) => {
      const rawPrice = p.price?.sellingPrice ?? p.sellingPrice ?? 0;
      const numericPrice = typeof rawPrice === 'number' ? rawPrice : Number.parseFloat(rawPrice);
      const formattedPrice = Number.isFinite(numericPrice) ? numericPrice.toFixed(2) : '0.00';
      const stock = p.inventory?.totalStock ?? p.totalStock ?? 0;
      const availability = stock > 0 ? 'in_stock' : 'out_of_stock';
      const brand = Array.isArray(p.brand) ? p.brand[0] : p.brand || SITE_NAME;
      const link = `${SITE_URL}/product/${encodeURIComponent(p.slug)}`;
      const imageLink = resolveImageUrl(p.mainImage);
      const description =
        p.description ||
        `Shop ${p.name} at ${SITE_NAME}. Pan-India Cash on Delivery (COD) and 7-day returns.`;

      return [
        '    <item>',
        `      <g:id>${escapeXml(p.id || p.slug)}</g:id>`,
        `      <g:title>${escapeXml(p.name)}</g:title>`,
        `      <g:description>${escapeXml(description)}</g:description>`,
        `      <g:link>${escapeXml(link)}</g:link>`,
        `      <g:image_link>${escapeXml(imageLink)}</g:image_link>`,
        `      <g:condition>new</g:condition>`,
        `      <g:availability>${availability}</g:availability>`,
        `      <g:price>${formattedPrice} INR</g:price>`,
        `      <g:brand>${escapeXml(brand)}</g:brand>`,
        ...(p.categoryId
          ? [`      <g:product_type>${escapeXml(p.categoryId)}</g:product_type>`]
          : []),
        '      <g:shipping>',
        '        <g:country>IN</g:country>',
        '        <g:service>Standard Pan-India Delivery</g:service>',
        '        <g:price>0.00 INR</g:price>',
        '      </g:shipping>',
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${escapeXml(SITE_NAME)}</title>
    <link>${SITE_URL}</link>
    <description>Fashion Friday India product catalog feed for Google Merchant Center</description>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
