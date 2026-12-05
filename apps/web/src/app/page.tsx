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

// Production standard: 1h ISR cache, invalidated instantly on-demand when campaigns/collections update
export const revalidate = 86400;

export default async function HomePage() {
  // Fetch all homepage data in parallel
  const [campaigns, collections, brands, reviews] = await Promise.all([
    getHomeCampaigns(),
    getHomeCollections(),
    getHomeBrands(),
    getHomeReviews(),
  ]);

  return (
    <main>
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
