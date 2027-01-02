'use client';

// Force rebuild comment

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { PlayIcon } from '@ff/ui';
import { motion } from 'motion/react';

import { fetcher } from '@/lib/api-client';

/* ---------------- TYPES ---------------- */
interface Product {
  id: number;
  title: string;
  tag: string;
  image: string;
  link: string;
}

/* ---------------- DATA ---------------- */
// Purely dynamic - no static fallback

/* ---------------- HELPER ---------------- */
// Handles negative modulo correctly (e.g. -1 % 6 = 5)
const mod = (n: number, m: number) => ((n % m) + m) % m;

export default function TrendingCoverflowPage({ initialCampaigns }: { initialCampaigns?: any[] }) {
  const router = useRouter();

  const getMappedBanners = (data: any[]) => {
    const filtered = data.filter((b) => b.placement === 'content-partners' && b.isActive);
    return filtered.map((b, index) => ({
      id: index + 1,
      title: b.title,
      tag: '',
      image: b.mediaUrl,
      link: b.linkUrl,
    }));
  };

  const [products, setProducts] = useState<Product[]>(
    initialCampaigns ? getMappedBanners(initialCampaigns) : [],
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [isInView, setIsInView] = useState(true);
  const observerRef = useRef<IntersectionObserver | null>(null);

  const sectionRef = useCallback((node: HTMLElement | null) => {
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

  const startTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    if (!isInView) {
      return;
    }
    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => prev + 1);
    }, 3000);
  };

  const resetTimer = () => {
    startTimer();
  };

  useEffect(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    if (products.length > 0 && isInView) {
      startTimer();
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [products.length, isInView]);

  useEffect(() => {
    if (initialCampaigns) {
      return;
    }
    const loadContentPartners = async () => {
      try {
        const data = await fetcher<any[]>('/campaigns');
        if (Array.isArray(data) && data.length > 0) {
          const mapped = getMappedBanners(data);
          if (mapped.length > 0) {
            setProducts(mapped);
          }
        }
      } catch (err: unknown) {
        console.error('Failed to load dynamic content partners:', err);
      }
    };
    void loadContentPartners();
  }, [initialCampaigns]);

  const handleCardClick = (virtualIndex: number) => {
    setCurrentIndex(virtualIndex);
    resetTimer();
  };

  // Determines the style based on how far the card is from the center (offset)
  const getVariant = (offset: number) => {
    // Active (Center)
    if (offset === 0) {
      return {
        x: '0%',
        scale: 1,
        rotateY: 0,
        zIndex: 50,
        opacity: 1,
        filter: 'brightness(1) blur(0px)',
      };
    }

    // Neighbors (+1 or -1)
    if (Math.abs(offset) === 1) {
      const dir = Math.sign(offset);
      return {
        x: `${dir * 70}%`,
        scale: 0.78,
        rotateY: `${dir * -45}deg`,
        zIndex: 40,
        opacity: 0.85,
        filter: 'brightness(0.55) blur(1.5px)',
      };
    }

    // Far Neighbors (+2 or -2)
    if (Math.abs(offset) === 2) {
      const dir = Math.sign(offset);
      return {
        x: `${dir * 110}%`,
        scale: 0.65,
        rotateY: `${dir * -55}deg`,
        zIndex: 30,
        opacity: 0.6,
        filter: 'brightness(0.35) blur(3px)',
      };
    }

    // Hidden / Offscreen (+3 or -3)
    const dir = Math.sign(offset);
    return {
      x: `${dir * 160}%`,
      scale: 0.5,
      rotateY: `${dir * -65}deg`,
      zIndex: 10,
      opacity: 0,
      filter: 'brightness(0.2) blur(6px)',
    };
  };

  // The 5 indices centered around the current index
  const visibleRange = [-2, -1, 0, 1, 2];

  if (products.length === 0) {
    return null;
  }

  const handlePartnerClick = (rawLink: string) => {
    const trimmed = (rawLink || '').trim();
    if (!trimmed) {
      return;
    }
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      window.open(trimmed, '_blank', 'noopener,noreferrer');
      return;
    }
    if (trimmed.startsWith('/')) {
      router.push(trimmed);
      return;
    }
    // External domain entered without protocol (e.g. "instagram.com/fashionfriday.in")
    window.open(`https://${trimmed}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <section ref={sectionRef} className="bg w-full overflow-hidden py-12 sm:py-24">
      <div className="container mx-auto mb-6 flex flex-col items-center justify-center gap-4 px-6 sm:mb-16 md:flex-row md:items-end">
        <h2 className="section-header">
          Content
          <br />
          Partners
        </h2>
      </div>

      <div className="relative flex h-96 w-full items-center justify-center sm:my-10 sm:h-125">
        <div
          className="relative flex h-full w-full max-w-7xl items-center justify-center"
          style={{ perspective: '1000px' }}
        >
          {/* We map the OFFSETS, not the products directly */}
          {visibleRange.map((offset) => {
            const virtualIndex = currentIndex + offset;
            // Map the virtual index (infinite) to the actual data index (0 to 5)
            const productIndex = mod(virtualIndex, products.length);
            const product = products[productIndex];
            const variant = getVariant(offset);
            const isActive = offset === 0;

            return (
              <motion.div
                // KEY CHANGE: Using virtualIndex as key ensures Framer treats
                // the card moving from right to left as the SAME card,
                // preventing the "fly back" glitch.
                key={virtualIndex}
                animate={variant}
                initial={variant}
                transition={{ type: 'spring', stiffness: 75, damping: 20, mass: 1.2 }}
                onClick={
                  !isActive
                    ? () => {
                        handleCardClick(virtualIndex);
                      }
                    : undefined
                }
                role={!isActive ? 'button' : undefined}
                tabIndex={!isActive ? 0 : undefined}
                aria-label={!isActive ? `Focus ${product.title}` : undefined}
                onKeyDown={
                  !isActive
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardClick(virtualIndex);
                        }
                      }
                    : undefined
                }
                className="group rounded-border absolute aspect-3/5 w-[220px] cursor-pointer overflow-hidden bg-zinc-900 shadow-2xl md:w-[280px]"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <div className="relative h-full w-full">
                  <Image
                    src={product.image}
                    alt={product.title}
                    fill
                    sizes="(max-width: 768px) 280px, 360px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                    priority={isActive}
                  />

                  {/* Play Button */}
                  {isActive && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePartnerClick(product.link);
                        }}
                        aria-label={`Watch ${product.title} video`}
                        className="flex h-16 w-16 scale-110 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-transparent text-white opacity-100 shadow-lg backdrop-blur-xs transition-all duration-500 ease-out group-hover:bg-white group-hover:text-black hover:scale-125"
                      >
                        <PlayIcon className="ml-1 h-6 w-6 fill-current" />
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
