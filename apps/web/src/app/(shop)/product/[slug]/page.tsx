import { type Metadata } from 'next';
import { notFound } from 'next/navigation';

import { getBrands } from '@/features/brand';
import ProductPageMaster, { getProductBySlug, getSimilarProducts } from '@/features/product';
import { buildBreadcrumbJsonLd, buildPageMetadata, SITE_URL } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string }>;
}

export const dynamicParams = true;
// Production standard: Cache indefinitely, revalidated on-demand via tag product-[slug] when admin updates
export const revalidate = false;

export async function generateStaticParams() {
  try {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
    // Pre-render the top 50 featured products to keep build times fast
    const res = await fetch(`${API_URL}/products/featured?take=50`);
    if (!res.ok) {
      return [];
    }
    const json = await res.json();
    const products = json.data || [];
    return products.map((p: any) => ({
      slug: p.slug,
    }));
  } catch (err) {
    console.error('Failed to generate static params for products:', err);
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: 'Product Not Found',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title = product.marketing?.seoTitle || product.name;
  const description =
    product.marketing?.seoDescription ||
    product.description ||
    `Shop ${product.name} at Fashion Friday. Free prepaid shipping, pan-India COD & 3–7 day delivery.`;
  const mainImage = product.media?.mainImage || '/images/placeholder.jpg';
  const collections = product.marketing?.collections || [];
  const brand = Array.isArray(product.brand)
    ? product.brand[0]
    : (product.brand ?? 'Fashion Friday');

  return buildPageMetadata({
    title,
    description,
    path: `/product/${slug}`,
    image: mainImage,
    keywords: [product.name, brand, product.categoryId, ...collections].filter(Boolean),
  });
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const [product, brands] = await Promise.all([
    getProductBySlug(slug),
    getBrands().catch(() => []),
  ]);

  if (!product) {
    notFound();
  }

  const similarProducts = await getSimilarProducts(product.categoryId, product.id);

  const brandName = Array.isArray(product.brand)
    ? product.brand[0]
    : product.brand || 'Fashion Friday';

  const canonicalUrl = `${SITE_URL}/product/${slug}`;
  const categoryLabel = product.categoryId
    ? product.categoryId.charAt(0).toUpperCase() + product.categoryId.slice(1)
    : 'Products';

  const averageRating = product.rating?.averageRating ?? 0;
  const totalReviews = product.rating?.totalReviews ?? 0;

  // JSON-LD Schema.org for Google Product Rich Snippets & GEO Entity Extraction
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: [
      product.media.mainImage,
      product.media.promoImage,
      ...(product.media.liveImages || []),
    ].filter((url): url is string => Boolean(url && typeof url === 'string' && url.trim())),
    description: product.description,
    sku: product.id,
    category: categoryLabel,
    brand: {
      '@type': 'Brand',
      name: brandName,
    },
    ...(totalReviews > 0 && averageRating > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(averageRating.toFixed(1)),
            reviewCount: totalReviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
    offers: {
      '@type': 'Offer',
      url: canonicalUrl,
      priceCurrency: 'INR',
      price: product.price.sellingPrice,
      itemCondition: 'https://schema.org/NewCondition',
      availability:
        product.inventory.totalStock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      seller: {
        '@id': `${SITE_URL}/#organization`,
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IN',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 2,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 2,
            maxValue: 5,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
      },
    },
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    ...(product.categoryId
      ? [{ name: categoryLabel, path: `/categories/${product.categoryId.toLowerCase()}` }]
      : []),
    { name: product.name, path: `/product/${slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductPageMaster
        product={product}
        similarProducts={similarProducts}
        initialBrands={brands}
      />
    </>
  );
}
