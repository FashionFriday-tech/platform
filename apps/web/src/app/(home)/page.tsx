import type { Metadata } from 'next';
import dynamic from 'next/dynamic';

import Footer from '@/components/layout/Footer';
import { CategoriesSection, DeferredHomeSections, Hero } from '@/features/home';

const CollectionsSection = dynamic(() => import('@/features/home/components/collections-section'));
const RecentlyViewedSection = dynamic(
  () => import('@/features/home/components/RecentlyViewedSection'),
);
const TrendingSection = dynamic(() => import('@/features/home/components/TrendingSection'));
const ShopByBrand = dynamic(() => import('@/features/home/components/ShopByBrands'));
import {
  getHomeBrands,
  getHomeCampaigns,
  getHomeCollections,
  getHomeReviews,
} from '@/features/home/services/queries';
import { DEFAULT_OG_IMAGE, SITE_NAME, SITE_URL } from '@/lib/seo';

// Production standard: 1h ISR cache, invalidated instantly on-demand when campaigns/collections update
export const revalidate = 604800;

interface CampaignItem {
  mediaUrl?: string;
  mediaType?: string;
  placement?: string;
  isActive?: boolean;
  title?: string;
}

function getHeroImageUrls(campaigns: CampaignItem[]): string[] {
  const heroImages = campaigns
    .filter(
      (c) =>
        c?.isActive !== false &&
        typeof c?.mediaUrl === 'string' &&
        c.mediaUrl.trim() !== '' &&
        c.mediaType !== 'video' &&
        (!c.placement ||
          c.placement === 'hero' ||
          c.placement === 'HERO' ||
          c.placement === 'home-carousel'),
    )
    .map((c) => c.mediaUrl!);

  return heroImages.length > 0 ? heroImages.slice(0, 4) : [`${SITE_URL}${DEFAULT_OG_IMAGE}`];
}

export async function generateMetadata(): Promise<Metadata> {
  const campaigns = await getHomeCampaigns().catch(() => []);
  const heroImages = getHeroImageUrls(campaigns as CampaignItem[]);
  const title = 'Fashion Friday | Streetwear, Sneakers & Watches India';
  const description =
    'Shop India’s hottest streetwear, hype sneakers, oversized fits, statement watches & clogs at Fashion Friday. Cop the drop.';

  return {
    title: {
      absolute: title,
    },
    description,
    alternates: {
      canonical: SITE_URL,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: SITE_URL,
      siteName: SITE_NAME,
      title,
      description,
      images: heroImages.map((url) => ({
        url,
        alt: 'Fashion Friday — Streetwear, Sneakers & Watches India',
      })),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [heroImages[0]],
    },
  };
}

export default async function HomePage() {
  // Fetch all homepage data in parallel
  const [campaigns, collections, brands, reviews] = await Promise.all([
    getHomeCampaigns(),
    getHomeCollections(),
    getHomeBrands(),
    getHomeReviews(),
  ]);

  const activeCampaigns = campaigns
    .filter((c) => c?.isActive)
    .map((c) => ({
      id: c.id,
      title: c.title,
      mediaUrl: c.mediaUrl,
      mediaType: c.mediaType,
      linkUrl: c.linkUrl,
      placement: c.placement,
      isActive: c.isActive,
    }));

  const heroCampaigns = activeCampaigns.filter((c) => c.placement === 'home-carousel');
  const categoryCampaigns = activeCampaigns.filter((c) => c.placement === 'home-categories');
  const trendingCampaigns = activeCampaigns.filter((c) => c.placement === 'trending-products');
  const influencerCampaigns = activeCampaigns.filter((c) => c.placement === 'content-partners');

  const activeBrands = brands.filter((b) => b.isActive !== false);
  const heroBrands = activeBrands.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    logo: b.logo,
    color: '',
    categories: [] as typeof b.categories,
    isActive: b.isActive,
  }));
  const shopByBrandItems = activeBrands.map((b) => ({
    id: b.id,
    name: b.name,
    slug: b.slug,
    logo: b.logo,
    poster: b.poster,
    bgImage: b.bgImage,
    color: b.color,
    categories: [] as typeof b.categories,
    isActive: b.isActive,
  }));

  const slimCollections = collections.map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    image: c.image,
    productCount: c.productCount,
  }));

  const slimReviews = reviews.map((r) => ({
    id: r.id,
    imageUrl: r.imageUrl,
  }));

  const heroImages = getHeroImageUrls(campaigns);
  const webPageJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${SITE_URL}/#webpage`,
    url: SITE_URL,
    name: 'Fashion Friday | Streetwear, Sneakers & Watches India',
    isPartOf: { '@id': `${SITE_URL}/#website` },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: heroImages[0],
    },
    image: heroImages,
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />
      <h1 className="sr-only">
        Fashion Friday — Buy Streetwear, Trending Sneakers, Watches &amp; Oversized Apparel Online
        in India
      </h1>
      <Hero initialCampaigns={heroCampaigns} initialBrands={heroBrands} />
      <CategoriesSection initialCampaigns={categoryCampaigns} />
      <RecentlyViewedSection />
      <CollectionsSection initialCollections={slimCollections} />
      <TrendingSection initialCampaigns={trendingCampaigns} />
      <ShopByBrand initialBrands={shopByBrandItems} />
      <DeferredHomeSections
        influencerCampaigns={influencerCampaigns}
        initialReviews={slimReviews}
      />
      <Footer />
    </main>
  );
}
