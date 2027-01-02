'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { ArrowUpRightIcon } from '@ff/ui';

import { InteractiveMarqueeTrack } from '@/components/ui/InteractiveMarqueeTrack';
import { cn } from '@/lib/utils';

interface CollectionItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  productCount: number;
}

function CollectionMarqueeCard({
  item,
  isMobile = false,
}: {
  item: CollectionItem;
  isMobile?: boolean;
}) {
  return (
    <article
      className={cn(
        'group rounded-border relative aspect-[3/4] shrink-0 -skew-x-[6deg] overflow-hidden shadow-sm duration-500 hover:scale-95',
        isMobile
          ? 'h-[260px] w-[195px]'
          : 'h-[260px] w-[195px] sm:h-[270px] sm:w-[202px] md:h-[280px] md:w-[210px]',
      )}
    >
      <Link
        href={`/collections/${item.slug}`}
        className="block h-full w-full"
        title={`Browse ${item.name}`}
      >
        <figure className="relative m-0 h-full w-full overflow-hidden">
          <Image
            src={item.image}
            alt={`Model featuring ${item.name} collection`}
            fill
            sizes={isMobile ? '200px' : '(max-width: 768px) 210px, 240px'}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/10" />
        </figure>
      </Link>
    </article>
  );
}

export default function CollectionsSection({
  initialCollections,
}: {
  initialCollections?: CollectionItem[];
}) {
  const [collections, setCollections] = useState<CollectionItem[]>(initialCollections || []);
  const [isLoading, setIsLoading] = useState(!initialCollections);
  const [isInView, setIsInView] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const containerRef = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    if (node) {
      observerRef.current = new IntersectionObserver(([entry]) => {
        setIsInView(entry.isIntersecting);
      });
      observerRef.current.observe(node);
    }
  }, []);

  useEffect(() => {
    if (initialCollections) {
      return;
    }
    fetch(`${process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:3002'}/collections`)
      .then((res) => res.json())
      .then((data) => {
        setCollections(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        console.error('Failed to fetch collections:', err);
        setIsLoading(false);
      });
  }, [initialCollections]);

  // Split the array for the mobile double-row configuration to prevent duplicates
  const midpoint = Math.ceil(collections.length / 2);
  const firstHalf = collections.slice(0, midpoint);
  const secondHalf = collections.slice(midpoint);

  if (isLoading || collections.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="collections-heading"
      className="relative overflow-hidden pt-6 pb-10 sm:pt-10 sm:pb-14 md:pt-14 md:pb-18"
    >
      <div className="container mx-auto">
        <header className="mb-6 px-4 text-center sm:mb-8 lg:mb-10 lg:px-6">
          <h2 id="collections-heading" className="section-header">
            Shop by
            <br />
            Collections
          </h2>
        </header>

        {/* Marquee tracks: single row on desktop (sm:block), two rows on mobile (sm:hidden) */}
        <div ref={containerRef} className="relative w-full overflow-hidden py-1 sm:py-3">
          {/* LARGE SCREENS ONLY: Single Row (Hidden on mobile under 640px) */}
          <div className="hidden sm:block">
            <InteractiveMarqueeTrack direction="left" speed={30} isPaused={!isInView}>
              {collections.map((item, index) => (
                <CollectionMarqueeCard key={`desktop-${item.id}-${index}`} item={item} />
              ))}
            </InteractiveMarqueeTrack>
          </div>

          {/* SMALL MOBILE DEVICES ONLY: Two Opposing Direction Rows (Hidden on screens >= 640px) */}
          <div className="flex flex-col gap-4 sm:hidden">
            {/* ROW 1: Moves Left */}
            <InteractiveMarqueeTrack direction="left" speed={28} isPaused={!isInView}>
              {firstHalf.map((item, index) => (
                <CollectionMarqueeCard key={`r1-mobile-${item.id}-${index}`} item={item} isMobile />
              ))}
            </InteractiveMarqueeTrack>

            {/* ROW 2: Moves Right */}
            <InteractiveMarqueeTrack direction="right" speed={28} isPaused={!isInView}>
              {secondHalf.map((item, index) => (
                <CollectionMarqueeCard key={`r2-mobile-${item.id}-${index}`} item={item} isMobile />
              ))}
            </InteractiveMarqueeTrack>
          </div>
        </div>

        {/* View All Collections Button */}
        <div className="mt-6 flex w-full justify-center px-4 sm:mt-8 md:mt-10">
          <div className="group relative inline-flex">
            <span
              aria-hidden="true"
              className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
            />
            <Link
              href="/collections"
              className="rounded-border relative z-10 inline-flex -skew-x-[12deg] items-stretch overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-white dark:hover:border-zinc-100"
            >
              <span className="main-font flex skew-x-[12deg] items-center px-6 py-3 text-xs font-normal tracking-widest text-white uppercase transition-colors sm:px-7 sm:py-3.5 sm:text-sm dark:text-black">
                View All Collections
              </span>
              <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-4 text-black transition-all group-hover:bg-zinc-200 sm:px-5 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800">
                <span className="skew-x-[12deg]">
                  <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
