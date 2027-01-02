'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

import { ArrowUpRightIcon } from '@ff/ui';

import type { Product } from '@/components/ui/carousel/CoverflowCarousel';
import { fetcher } from '@/lib/api-client';

const CoverflowCarousel = dynamic(() => import('@/components/ui/carousel/CoverflowCarousel'));

interface CampaignBanner {
  id: string;
  title: string;
  mediaUrl: string;
  mediaType: string;
  linkUrl: string;
  placement: string;
  isActive: boolean;
}

export default function TrendingSection({
  initialCampaigns,
}: {
  initialCampaigns?: CampaignBanner[];
}) {
  const getMappedBanners = (data: CampaignBanner[]) => {
    const trendingBanners = data.filter((b) => b.placement === 'trending-products' && b.isActive);
    return trendingBanners.map((b, idx) => {
      const slug = b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const rawLink = (b.linkUrl || '').trim();
      let href = `/product/${slug}`;

      if (rawLink) {
        if (rawLink.startsWith('/')) {
          href = rawLink;
        } else if (/^https?:\/\//i.test(rawLink)) {
          try {
            const parsed = new URL(rawLink);
            href = parsed.hostname.endsWith('fashionfriday.in')
              ? `${parsed.pathname}${parsed.search}${parsed.hash}`
              : rawLink;
          } catch {
            href = `/${rawLink.replace(/^\/+/, '')}`;
          }
        } else {
          href = `/${rawLink.replace(/^\/+/, '')}`;
        }
      }

      return {
        id: idx + 1,
        title: b.title,
        slug,
        href,
        image: b.mediaUrl,
      };
    });
  };

  const [products, setProducts] = useState<Product[]>(
    initialCampaigns ? getMappedBanners(initialCampaigns) : [],
  );
  const [isLoading, setIsLoading] = useState(!initialCampaigns);

  useEffect(() => {
    if (initialCampaigns) {
      return;
    }
    const loadTrendingBanners = async () => {
      try {
        const data = await fetcher<CampaignBanner[]>('/campaigns');
        if (data && Array.isArray(data)) {
          const trendingBanners = getMappedBanners(data);
          if (trendingBanners.length > 0) {
            setProducts(trendingBanners);
          }
        }
      } catch (err: unknown) {
        console.error('Failed to load trending section from API:', err);
      } finally {
        setIsLoading(false);
      }
    };
    void loadTrendingBanners();
  }, [initialCampaigns]);

  if (isLoading || products.length === 0) {
    return null;
  }

  return (
    <section className="w-full overflow-hidden py-10 sm:py-20">
      <div className="container mx-auto mb-6 px-4 text-center sm:mb-10">
        <h2 className="section-header">Trending Now</h2>
      </div>

      <CoverflowCarousel products={products} />

      {/* View All Trending Products Button */}
      <div className="mt-8 flex w-full justify-center px-4 sm:mt-10 md:mt-12">
        <div className="group relative inline-flex">
          <span
            aria-hidden="true"
            className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
          />
          <Link
            href="/products"
            className="rounded-border relative z-10 inline-flex -skew-x-[12deg] items-stretch overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-white dark:hover:border-zinc-100"
          >
            <span className="font-goldman flex skew-x-[12deg] items-center px-6 py-3 text-xs font-normal tracking-widest text-white uppercase transition-colors sm:px-7 sm:py-3.5 sm:text-sm dark:text-black">
              View All Trending
            </span>
            <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-4 text-black transition-all group-hover:bg-zinc-200 sm:px-5 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800">
              <span className="skew-x-[12deg]">
                <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
