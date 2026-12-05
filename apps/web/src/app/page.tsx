import type { Metadata } from 'next';

import Footer from '@/components/layout/Footer';
import HomeFeedbackSection from '@/components/ui/sections/HomeFeedback';
import {
  CategoriesSection,
  CollectionsSection,
  Hero,
  InfluencerCarousel,
  PWAInstallSection,
  ShopByBrand,
  TrendingSection,
  WhyChooseUs,
} from '@/features/home';
import {
  getHomeBrands,
  getHomeCampaigns,
  getHomeCollections,
  getHomeReviews,
} from '@/features/home/services/queries';
import { SITE_NAME, SITE_URL } from '@/lib/seo';

// Production standard: 1h ISR cache, invalidated instantly on-demand when campaigns/collections update
export const revalidate = 86400;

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
        (!c.placement || c.placement === 'hero' || c.placement === 'HERO'),
    )
    .map((c) => c.mediaUrl!);

  return heroImages.length > 0 ? heroImages.slice(0, 4) : [`${SITE_URL}/bg-hero.png`];
}

export async function generateMetadata(): Promise<Metadata> {
  const campaigns = await getHomeCampaigns().catch(() => []);
  const heroImages = getHeroImageUrls(campaigns as CampaignItem[]);
  const title = 'Fashion Friday | Streetwear, Sneakers & Watches India';
  const description =
    'India’s cult-favorite streetwear & sneaker destination. Discover hyped kicks, oversized fits, statement watches & luxury clogs curated for trendsetters.';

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
        (!c.placement || c.placement === 'hero' || c.placement === 'HERO'),
    )
    .map((c) => c.mediaUrl as string);

  return heroImages.length > 0 ? heroImages.slice(0, 4) : [`${SITE_URL}/bg-hero.png`];
}

export async function generateMetadata(): Promise<Metadata> {
  const campaigns = await getHomeCampaigns().catch(() => []);
  const heroImages = getHeroImageUrls(campaigns as CampaignItem[]);
  const title = 'Fashion Friday | Streetwear, Sneakers & Watches India';
  const description =
    'India’s cult-favorite streetwear & sneaker destination. Discover hyped kicks, oversized fits, statement watches & luxury clogs curated for trendsetters.';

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

  const heroImages = getHeroImageUrls(campaigns as CampaignItem[]);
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
      <Hero initialCampaigns={campaigns} initialBrands={brands} />
      <CategoriesSection initialCampaigns={campaigns} />
      <CollectionsSection initialCollections={collections} />
      <TrendingSection initialCampaigns={campaigns} />
      <ShopByBrand initialBrands={brands} />
      <InfluencerCarousel initialCampaigns={campaigns} />
      <WhyChooseUs initialReviews={reviews} />
      <PWAInstallSection />
      <HomeFeedbackSection />
      <Footer />
    </main>
  );
}
