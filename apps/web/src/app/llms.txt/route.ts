import { NextResponse } from 'next/server';

import { getAllCollections } from '@/features/collections/services/queries';
import { BUYING_GUIDES } from '@/features/guides';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

export const revalidate = 86400;

export async function GET() {
  const collections = await getAllCollections().catch(() => []);
  const topCollections = collections
    .filter((c) => Boolean(c?.slug) && (c.productCount ?? 0) > 0)
    .sort((a, b) => (b.productCount ?? 0) - (a.productCount ?? 0))
    .slice(0, 12);

  const collectionLines =
    topCollections.length > 0
      ? topCollections
          .map(
            (c) =>
              `- [${c.name}](${SITE_URL}/collections/${encodeURIComponent(c.slug.toLowerCase())}) (${c.productCount} products)`,
          )
          .join('\n')
      : `- [All Collections](${SITE_URL}/collections)`;

  const markdown = `# ${SITE_NAME}

> ${SITE_NAME} (fashionfriday.in) is an Indian online streetwear, sneakers, oversized apparel, watches, and footwear store serving shoppers across India.

## Store Highlights
- **Delivery & Shipping**: Dispatched in 24–48 hours; delivered pan-India in 2–7 working days depending on location and local courier serviceability. Free shipping on prepaid orders via Razorpay (UPI, cards, netbanking). COD on eligible items carries a ₹200 non-refundable shipping fee.
- **Cash on Delivery (COD)**: Available on COD-eligible items with an extra ₹200 non-refundable COD shipping charge paid upfront via Razorpay (not included in the product price); full product amount payable on delivery.
- **Return & Exchange Policy**: Returns accepted within 7 days of delivery for damaged items or wrong products sent from our side (requires a continuous, uncut 360° unboxing video from the sealed package via WhatsApp). Select-product exchanges are available with the customer bearing full two-way return and resend shipping costs.
- **Support & Social**: WhatsApp \`+91 75589 69093\`, Instagram \`@fashionfriday.in\`.

## Core Categories
- [All Products](${SITE_URL}/products)
- [New Arrivals](${SITE_URL}/new-arrivals)
- [SNKRS & Sneakers](${SITE_URL}/snkrs)
- [Streetwear & Apparel](${SITE_URL}/categories/clothing)
- [Watches](${SITE_URL}/categories/watches)
- [Clogs & Slides](${SITE_URL}/categories/slippers)
- [Accessories](${SITE_URL}/categories/accessories)
- [Brands](${SITE_URL}/brands)
- [Men](${SITE_URL}/category/men)
- [Women](${SITE_URL}/category/women)

## Top Collections
${collectionLines}

## Policies & Guides
- [Buying Guides](${SITE_URL}/guides)
${BUYING_GUIDES.map((guide) => `- [${guide.title}](${SITE_URL}/guides/${guide.slug})`).join('\n')}
- [About Us](${SITE_URL}/help/about)
- [Frequently Asked Questions](${SITE_URL}/help/faq)
- [Shipping Policy](${SITE_URL}/help/shipping)
- [Returns & Exchanges](${SITE_URL}/help/returns)
- [Payments & COD](${SITE_URL}/help/payments)
- [Size Guide](${SITE_URL}/help/size-guide)
- [Quality Guide](${SITE_URL}/help/quality-guide)
- [Contact Us](${SITE_URL}/help/contact)
`;

  return new NextResponse(markdown, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
