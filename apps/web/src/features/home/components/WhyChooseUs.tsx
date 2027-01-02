'use client';

import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';

import { ArrowUpRightIcon } from '@ff/ui';
import { motion } from 'motion/react';

import { fetcher } from '@/lib/api-client';

// --- Data ---

const FALLBACK_REVIEWS = [
  '/images/reviews/1.jpg',
  '/images/reviews/2.jpg',
  '/images/reviews/3.jpg',
  '/images/reviews/4.jpg',
  '/images/reviews/5.jpg',
  '/images/reviews/6.jpg',
  '/images/reviews/7.jpg',
  '/images/reviews/8.jpg',
  '/images/reviews/9.jpg',
  '/images/reviews/10.jpg',
];

interface InfiniteColumnProps {
  images: string[];
  duration: number;
  reverse?: boolean;
  active?: boolean;
  duplicateForLoop?: boolean;
  onSelectImage?: (src: string) => void;
}

// --- Components ---

const InfiniteColumn = ({
  images,
  duration,
  reverse = false,
  active = false,
  duplicateForLoop = false,
  onSelectImage,
}: InfiniteColumnProps) => {
  // Duplicate on client mount so SSR HTML stays compact while keeping a seamless -50% CSS loop
  const loopImages = duplicateForLoop ? [...images, ...images] : images;

  return (
    <div
      className={`pause-on-hover flex cursor-pointer flex-col gap-4 ${
        reverse ? 'animate-scroll-down' : 'animate-scroll-up'
      }`}
      style={
        {
          '--duration': `${duration}s`,
          animationPlayState: active ? 'running' : 'paused',
        } as CSSProperties
      }
    >
      {loopImages.map((src, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelectImage?.(src)}
          aria-label={`View customer review ${i + 1}`}
          className="group rounded-border relative aspect-[9/19] w-full cursor-pointer overflow-hidden border border-white/10 bg-white/5 text-left opacity-80 transition-all duration-300 hover:border-white/30 hover:opacity-100 hover:shadow-2xl"
        >
          <img
            src={src}
            alt={`Customer Review ${i + 1}`}
            className="h-full w-full object-cover object-top"
            loading="lazy"
          />
          {/* Hover overlay with action indicator */}
          <div className="pointer-events-none absolute inset-0 flex items-end justify-center bg-gradient-to-t from-black/70 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold tracking-wider text-black uppercase shadow-md backdrop-blur-xs dark:bg-black/95 dark:text-white">
              View Chat
            </span>
          </div>
        </button>
      ))}
    </div>
  );
};

const REVIEWS_CACHE_KEY = 'ff_whatsapp_reviews_cache_v1';
const REVIEWS_CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

let cachedWhatsappReviews: string[] | null = null;
let inFlightWhatsappReviews: Promise<string[]> | null = null;

function readStoredWhatsappReviews(): string[] | null {
  if (cachedWhatsappReviews && cachedWhatsappReviews.length > 0) {
    return cachedWhatsappReviews;
  }
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(REVIEWS_CACHE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as { urls?: string[]; savedAt?: number };
    if (
      Array.isArray(parsed.urls) &&
      parsed.urls.length > 0 &&
      typeof parsed.savedAt === 'number' &&
      Date.now() - parsed.savedAt < REVIEWS_CACHE_TTL_MS
    ) {
      cachedWhatsappReviews = parsed.urls;
      return parsed.urls;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeStoredWhatsappReviews(urls: string[]) {
  if (urls.length === 0) {
    return;
  }
  cachedWhatsappReviews = urls;
  if (typeof window === 'undefined') {
    return;
  }
  try {
    sessionStorage.setItem(REVIEWS_CACHE_KEY, JSON.stringify({ urls, savedAt: Date.now() }));
  } catch {
    // ignore storage errors
  }
}

// --- Main Section ---
export default function SplitFeatureSection({ initialReviews }: { initialReviews?: any[] }) {
  const initialUrls =
    initialReviews && initialReviews.length > 0
      ? initialReviews.slice(0, 20).map((r) => r.imageUrl)
      : null;

  if (initialUrls && initialUrls.length > 0) {
    writeStoredWhatsappReviews(initialUrls);
  }

  const [reviews, setReviews] = useState<string[]>(initialUrls ?? cachedWhatsappReviews ?? []);
  const [isMounted, setIsMounted] = useState(
    Boolean(initialUrls?.length || cachedWhatsappReviews?.length),
  );
  const [isHydrated, setIsHydrated] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [activeReviewIndex, setActiveReviewIndex] = useState<number | null>(null);
  const touchStartX = useRef<number | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const columnsRef = useCallback((node: HTMLDivElement | null) => {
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
    setIsMounted(true);
    setIsHydrated(true);
    if (initialReviews && initialReviews.length > 0) {
      const urls = initialReviews.slice(0, 20).map((r) => r.imageUrl);
      writeStoredWhatsappReviews(urls);
      setReviews(urls);
      return;
    }
    const stored = readStoredWhatsappReviews();
    if (stored && stored.length > 0) {
      setReviews(stored);
      return;
    }
    let active = true;
    const loadReviews = async () => {
      try {
        if (!inFlightWhatsappReviews) {
          inFlightWhatsappReviews = fetcher<any[]>('/whatsapp-reviews?limit=20')
            .then((data) => {
              const urls =
                Array.isArray(data) && data.length > 0
                  ? data.slice(0, 20).map((r) => r.imageUrl)
                  : FALLBACK_REVIEWS.slice(0, 20);
              if (Array.isArray(data) && data.length > 0) {
                writeStoredWhatsappReviews(urls);
              }
              return urls;
            })
            .catch((err: unknown) => {
              console.error('Failed to load dynamic reviews:', err);
              return FALLBACK_REVIEWS.slice(0, 20);
            })
            .finally(() => {
              inFlightWhatsappReviews = null;
            });
        }
        const urls = await inFlightWhatsappReviews;
        if (active) {
          setReviews(urls);
        }
      } catch {
        if (active) {
          setReviews(FALLBACK_REVIEWS.slice(0, 20));
        }
      }
    };
    void loadReviews();
    return () => {
      active = false;
    };
  }, [initialReviews]);

  const handleSelectImage = useCallback(
    (src: string) => {
      const idx = reviews.indexOf(src);
      if (idx !== -1) {
        setActiveReviewIndex(idx);
      }
    },
    [reviews],
  );

  const navigateNext = useCallback(() => {
    setActiveReviewIndex((prev) => {
      if (prev === null) {
        return null;
      }
      return prev < reviews.length - 1 ? prev + 1 : 0;
    });
  }, [reviews.length]);

  const navigatePrev = useCallback(() => {
    setActiveReviewIndex((prev) => {
      if (prev === null) {
        return null;
      }
      return prev > 0 ? prev - 1 : reviews.length - 1;
    });
  }, [reviews.length]);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (activeReviewIndex === null) {
        return;
      }
      if (e.key === 'Escape') {
        setActiveReviewIndex(null);
      } else if (e.key === 'ArrowRight') {
        navigateNext();
      } else if (e.key === 'ArrowLeft') {
        navigatePrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeReviewIndex, navigateNext, navigatePrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) {
      return;
    }
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    const threshold = 50;
    if (Math.abs(diffX) > threshold) {
      if (diffX > 0) {
        navigateNext();
      } else {
        navigatePrev();
      }
    }
    touchStartX.current = null;
  };

  // Split reviews (max 20) evenly into 3 columns
  const getColumnImages = (colIndex: number) => {
    const limitedReviews = reviews.slice(0, 20);
    if (limitedReviews.length === 0) {
      return [];
    }

    // Chunk reviews dynamically
    const chunks: string[][] = [[], [], []];
    for (const [idx, src] of limitedReviews.entries()) {
      chunks[idx % 3].push(src);
    }

    return chunks[colIndex];
  };

  const col1 = getColumnImages(0);
  const col2 = getColumnImages(1);
  const col3 = getColumnImages(2);

  return (
    <section className="relative overflow-hidden font-sans">
      <style>{`
        @keyframes scrollUp {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(0, -50%, 0);
          }
        }
        @keyframes scrollDown {
          0% {
            transform: translate3d(0, -50%, 0);
          }
          100% {
            transform: translate3d(0, 0, 0);
          }
        }

        .animate-scroll-up {
          animation: scrollUp var(--duration) linear infinite;
          will-change: transform;
          transform: translate3d(0, 0, 0);
          backface-visibility: hidden;
        }

        .animate-scroll-down {
          animation: scrollDown var(--duration) linear infinite;
          will-change: transform;
          transform: translate3d(0, 0, 0);
          backface-visibility: hidden;
        }

        .pause-on-hover:hover {
          animation-play-state: paused !important;
        }
      `}</style>
      <div className="container mx-auto px-4 py-10 md:px-6 lg:px-8">
        <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
          {/* LEFT SIDE */}
          <div className="relative z-10 flex flex-col justify-center py-12 lg:sticky lg:top-0 lg:h-screen lg:py-32 lg:pr-12">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full flex-col items-center text-center lg:items-start lg:text-left"
            >
              <span className="mb-4 inline-block -skew-x-[12deg] rounded-sm bg-[#FF0000] px-3 py-1 text-[10px] font-black tracking-[0.25em] text-white uppercase">
                <span className="inline-block skew-x-[12deg]">Quality Checked • Pan-India</span>
              </span>
              <h2 className="font-goldman text-4xl leading-[0.9] font-bold tracking-tight uppercase italic sm:text-5xl lg:text-6xl">
                Defined by <br />
                <span className="text-zinc-600 dark:text-zinc-300">The Trust</span>
              </h2>
              <p className="mt-4 max-w-md text-xs leading-relaxed font-medium text-zinc-700 sm:text-sm dark:text-zinc-300">
                Quality-checked drops from trusted suppliers, backed by thousands of customers with
                fast tracked delivery across India.
              </p>
            </motion.div>
          </div>

          {/* RIGHT SIDE */}
          <div className="relative flex w-full flex-col items-center border-white/5 lg:border-l">
            {isMounted ? (
              <div
                ref={columnsRef}
                className="relative h-150 w-full overflow-hidden lg:h-[calc(100vh-120px)]"
              >
                <div className="from-background via-background/80 pointer-events-none absolute top-0 right-0 left-0 z-20 h-24 bg-gradient-to-b to-transparent" />
                <div className="from-background via-background/80 pointer-events-none absolute right-0 -bottom-6 left-0 z-20 h-24 bg-gradient-to-t to-transparent" />

                <div className="grid h-full w-full grid-cols-3 gap-3 p-4 lg:p-6">
                  <div className="relative h-full overflow-hidden">
                    {col1.length > 0 && (
                      <InfiniteColumn
                        images={col1}
                        duration={65}
                        active={isInView}
                        duplicateForLoop={isHydrated}
                        onSelectImage={handleSelectImage}
                      />
                    )}
                  </div>
                  <div className="relative h-full overflow-hidden pt-24">
                    {col2.length > 0 && (
                      <InfiniteColumn
                        images={col2}
                        duration={85}
                        reverse={true}
                        active={isInView}
                        duplicateForLoop={isHydrated}
                        onSelectImage={handleSelectImage}
                      />
                    )}
                  </div>
                  <div className="relative h-full overflow-hidden pt-12">
                    {col3.length > 0 && (
                      <InfiniteColumn
                        images={col3}
                        duration={72}
                        active={isInView}
                        duplicateForLoop={isHydrated}
                        onSelectImage={handleSelectImage}
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* Skeleton Placeholder layout to prevent jumping/layout shifts during SSR/Hydration */
              <div className="relative h-150 w-full overflow-hidden lg:h-[calc(100vh-120px)]">
                <div className="grid h-full w-full grid-cols-3 gap-3 p-4 lg:p-6">
                  {/* Column 1 Placeholder */}
                  <div className="flex flex-col gap-4">
                    <div className="rounded-border aspect-[9/19] animate-pulse bg-black/5 dark:bg-white/5" />
                    <div className="rounded-border aspect-[9/19] animate-pulse bg-black/5 dark:bg-white/5" />
                  </div>
                  {/* Column 2 Placeholder */}
                  <div className="flex flex-col gap-4 pt-24">
                    <div className="rounded-border aspect-[9/19] animate-pulse bg-black/5 dark:bg-white/5" />
                    <div className="rounded-border aspect-[9/19] animate-pulse bg-black/5 dark:bg-white/5" />
                  </div>
                  {/* Column 3 Placeholder */}
                  <div className="flex flex-col gap-4 pt-12">
                    <div className="rounded-border aspect-[9/19] animate-pulse bg-black/5 dark:bg-white/5" />
                    <div className="rounded-border aspect-[9/19] animate-pulse bg-black/5 dark:bg-white/5" />
                  </div>
                </div>
              </div>
            )}

            {/* See More Reviews Button (Moved to Bottom) */}
            {isMounted && (
              <div className="mt-8 flex w-full justify-center pb-8 lg:pb-12">
                <div className="group relative inline-flex">
                  <span
                    aria-hidden="true"
                    className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
                  />
                  <Link
                    href="/whatsapp-reviews"
                    className="rounded-border relative z-10 inline-flex -skew-x-[12deg] items-stretch overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 hover:shadow-xl active:scale-95 dark:border-zinc-300 dark:bg-white dark:hover:border-zinc-100"
                  >
                    <span className="font-goldman flex skew-x-[12deg] items-center px-6 py-3 text-xs font-normal tracking-widest text-white uppercase transition-colors sm:px-7 sm:py-3.5 sm:text-sm dark:text-black">
                      See More Reviews
                    </span>
                    <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-4 text-black transition-all group-hover:bg-zinc-200 sm:px-5 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800">
                      <span className="skew-x-[12deg]">
                        <ArrowUpRightIcon className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-screen Lightbox Modal for detailed image view */}
      {activeReviewIndex !== null && reviews[activeReviewIndex] && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 select-none"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Close button */}
          <button
            onClick={() => {
              setActiveReviewIndex(null);
            }}
            className="absolute top-6 right-6 z-50 p-2 text-white/60 transition-colors hover:text-white"
            aria-label="Close"
          >
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>

          {/* Desktop Left Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigatePrev();
            }}
            className="absolute left-8 z-50 hidden rounded-full p-4 text-white/60 transition-all hover:bg-white/10 hover:text-white md:flex"
            aria-label="Previous Review"
          >
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          {/* Review Image Wrapper */}
          <div
            className="relative flex max-h-screen max-w-full flex-col items-center justify-center p-4"
            onClick={() => {
              setActiveReviewIndex(null);
            }}
          >
            <img
              src={reviews[activeReviewIndex]}
              alt="WhatsApp Review Fullscreen"
              className="pointer-events-none max-h-[85vh] max-w-[95vw] rounded-lg object-contain shadow-2xl md:max-w-[85vw]"
            />
            <div className="mt-4 flex items-center gap-4">
              <Link
                href="/whatsapp-reviews"
                onClick={(e) => {
                  e.stopPropagation();
                }}
                className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold text-white/80 backdrop-blur-xs transition-colors hover:bg-white/20 hover:text-white"
              >
                View all reviews &rarr;
              </Link>
            </div>
          </div>

          {/* Desktop Right Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigateNext();
            }}
            className="absolute right-8 z-50 hidden rounded-full p-4 text-white/60 transition-all hover:bg-white/10 hover:text-white md:flex"
            aria-label="Next Review"
          >
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
}
