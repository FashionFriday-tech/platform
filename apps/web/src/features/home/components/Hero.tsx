'use client';

import { type JSX, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import type { Brand } from '@ff/schemas';

import { InteractiveMarqueeTrack } from '@/components/ui/InteractiveMarqueeTrack';
import { SearchBox } from '@/components/ui/search-box';

import { useHeroCarousel } from '../hooks/use-hero-carousel';
import BrandScroll from './BrandScroll';

export default function Hero({
  initialCampaigns,
  initialBrands,
  children,
}: {
  initialCampaigns?: any[];
  initialBrands?: Brand[];
  children?: React.ReactNode;
}): JSX.Element {
  const router = useRouter();
  const {
    cards,
    currentIndex,
    nextCard,
    prevCard,
    containerRef,
    isInView,
    pauseTimer,
    resumeTimer,
  } = useHeroCarousel(initialCampaigns);

  const handleSearchSubmit = (term: string) => {
    const clean = term.trim();
    if (clean) {
      router.push(`/products?q=${encodeURIComponent(clean)}`);
    } else {
      router.push('/products');
    }
  };

  // Touch & Pointer Gesture Tracking
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      setIsDesktop(mq.matches);
    };
    update();
    mq.addEventListener('change', update);
    return () => {
      mq.removeEventListener('change', update);
    };
  }, []);

  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const isHorizontalSwipeRef = useRef<boolean | null>(null);
  const isPointerDownRef = useRef(false);

  const onDragStart = (clientX: number, clientY: number) => {
    touchStartXRef.current = clientX;
    touchStartYRef.current = clientY;
    touchStartTimeRef.current = Date.now();
    isHorizontalSwipeRef.current = null;
    isPointerDownRef.current = true;
    pauseTimer();
  };

  const onDragMove = (clientX: number, clientY: number) => {
    if (
      !isPointerDownRef.current ||
      touchStartXRef.current === null ||
      touchStartYRef.current === null
    ) {
      return;
    }
    const diffX = clientX - touchStartXRef.current;
    const diffY = clientY - touchStartYRef.current;

    // Detect direction on initial motion to avoid hijacking vertical scrolling
    if (isHorizontalSwipeRef.current === null) {
      if (Math.abs(diffX) > 6 || Math.abs(diffY) > 6) {
        isHorizontalSwipeRef.current = Math.abs(diffX) > Math.abs(diffY);
      }
    }

    if (isHorizontalSwipeRef.current) {
      setIsDragging(true);
      setDragX(diffX);
    }
  };

  const onDragEnd = () => {
    if (!isPointerDownRef.current || touchStartXRef.current === null) {
      return;
    }
    isPointerDownRef.current = false;
    const distance = dragX;
    const elapsed = Date.now() - touchStartTimeRef.current;
    const velocity = Math.abs(distance) / Math.max(elapsed, 1);

    const isLeftSwipe = distance < -35 || (distance < -15 && velocity > 0.35);
    const isRightSwipe = distance > 35 || (distance > 15 && velocity > 0.35);

    if (isLeftSwipe) {
      nextCard();
    } else if (isRightSwipe) {
      prevCard();
    }

    setDragX(0);
    setIsDragging(false);
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    isHorizontalSwipeRef.current = null;
    resumeTimer();
  };

  const visibleOffsets = [-2, -1, 0, 1, 2];

  // Dynamic mobile card sizing keeping strict 3:5 aspect ratio:
  const mobileCardStyle = {
    height: '100%',
    maxHeight: '550px',
    width: 'auto',
    maxWidth: '84vw',
    aspectRatio: '3 / 5',
  };

  return (
    <section
      ref={containerRef}
      className="relative flex h-[calc(100dvh-82px-env(safe-area-inset-top,0px))] max-h-[calc(100dvh-82px-env(safe-area-inset-top,0px))] w-full flex-col items-center justify-between px-0 pb-12 lg:mt-20 lg:block lg:h-auto lg:max-h-none lg:min-h-0 lg:px-0 lg:pt-6 lg:pb-0"
    >
      {/* 1. Mobile Search Input: Only shown on small devices */}
      <div className="flex w-full shrink-0 items-center justify-center px-4 py-2 sm:py-3 lg:hidden">
        <SearchBox interactive onSubmit={handleSearchSubmit} />
      </div>

      {/* Above-the-fold Headline, Value Proposition & Primary CTA */}
      <div className="mx-auto flex w-full max-w-7xl shrink-0 flex-col items-center justify-between gap-2.5 px-4 pb-2 text-center lg:flex-row lg:items-end lg:px-8 lg:pb-5 lg:text-left">
        <div className="space-y-1">
          <h1 className="text-foreground text-lg leading-tight font-black tracking-tight uppercase italic sm:text-xl lg:text-3xl">
            Curated Sneakers, Streetwear &amp; Watches
          </h1>
          <p className="text-foreground-muted text-[11px] font-medium sm:text-xs lg:text-sm">
            Quality-checked drops with free prepaid shipping &amp; 2–7 working day delivery across
            India.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2.5">
          <Link
            href="/products"
            className="bg-foreground text-background inline-flex -skew-x-[12deg] items-center justify-center px-5 py-2 text-[11px] font-black tracking-[0.18em] uppercase transition-opacity hover:opacity-90 active:scale-95 lg:px-6 lg:py-2.5 lg:text-xs"
          >
            <span className="inline-block skew-x-[12deg]">Shop Drops</span>
          </Link>
          <Link
            href="/new-arrivals"
            className="border-border text-foreground hover:bg-foreground/5 inline-flex -skew-x-[12deg] items-center justify-center border px-4 py-2 text-[11px] font-black tracking-[0.15em] uppercase transition-colors active:scale-95 lg:px-5 lg:py-2.5 lg:text-xs"
          >
            <span className="inline-block skew-x-[12deg]">New Arrivals</span>
          </Link>
        </div>
      </div>

      {/* Mobile/Tablet View (Single Card or Circular Carousel with Strict 3:5 Aspect Ratio) */}
      {cards.length === 1 && (
        <div className="relative flex w-full flex-1 shrink-0 items-center justify-center select-none lg:hidden">
          <div style={mobileCardStyle} className="relative overflow-hidden">
            <Link href={cards[0].linkUrl || '/products'} className="relative block h-full w-full">
              <Image
                src={cards[0].src}
                alt={cards[0].title || 'Hero banner'}
                fill
                priority
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 1024px) 85vw, 40vw"
                className="object-cover"
              />
              {/* Luxury luminous shine sweep */}
              <div className="pointer-events-none absolute inset-0 z-10">
                <div className="hero-card-shine absolute -top-1/2 -bottom-1/2 -left-1/2 h-[200%] w-[200%]" />
              </div>
            </Link>
          </div>
        </div>
      )}

      {cards.length >= 2 && (
        <div className="relative flex w-full flex-1 shrink-0 touch-pan-y items-center justify-center overflow-hidden select-none lg:hidden">
          <div
            onTouchStart={(e) => {
              onDragStart(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchMove={(e) => {
              onDragMove(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchEnd={onDragEnd}
            onTouchCancel={onDragEnd}
            onMouseDown={(e) => {
              onDragStart(e.clientX, e.clientY);
            }}
            onMouseMove={(e) => {
              onDragMove(e.clientX, e.clientY);
            }}
            onMouseUp={onDragEnd}
            onMouseLeave={onDragEnd}
            className="relative flex h-full w-full items-center justify-center py-1 sm:py-1.5"
          >
            {/* Dynamic sizing spacer ensuring strict 3:5 aspect ratio without vertical overflow */}
            <div style={mobileCardStyle} className="pointer-events-none mx-auto opacity-0" />

            {/* Cards Track with Circular Relative Positioning & Peek Previews */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {visibleOffsets.map((offset) => {
                const virtualIndex = currentIndex + offset;
                const cardIndex =
                  cards.length > 0
                    ? ((virtualIndex % cards.length) + cards.length) % cards.length
                    : 0;
                const card = cards[cardIndex];
                if (!card) {
                  return null;
                }

                const isActive = offset === 0;
                const isPeek = Math.abs(offset) === 1;

                const translateX = `calc(-50% + ${offset * 103}% + ${dragX}px)`;

                return (
                  <div
                    key={virtualIndex}
                    onClick={() => {
                      if (Math.abs(dragX) > 8) {
                        return;
                      }
                      if (offset === -1) {
                        prevCard();
                      } else if (offset === 1) {
                        nextCard();
                      }
                    }}
                    style={{
                      ...mobileCardStyle,
                      zIndex: isActive ? 20 : isPeek ? 10 : 0,
                      transformStyle: 'preserve-3d',
                      transform: `translate3d(${translateX}, -50%, 0) scale(${isActive ? 1 : isPeek ? 0.92 : 0.82})`,
                      opacity: isActive ? 1 : isPeek ? 0.92 : 0,
                      transition: isDragging
                        ? 'none'
                        : 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.6s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className={`pointer-events-auto absolute top-1/2 left-1/2 overflow-hidden will-change-transform ${
                      isPeek ? 'cursor-pointer hover:opacity-100' : ''
                    }`}
                  >
                    {/* Pure Image Card - No Overlays or Text */}
                    <Link
                      href={card.linkUrl || '/products'}
                      onClick={(e) => {
                        if (!isActive || Math.abs(dragX) > 8) {
                          e.preventDefault();
                        }
                      }}
                      className={`relative block h-full w-full overflow-hidden ${
                        !isActive ? 'pointer-events-none' : ''
                      }`}
                    >
                      <Image
                        src={card.src}
                        alt={card.title || 'Hero banner'}
                        fill
                        priority={isActive}
                        loading={isActive || isPeek ? 'eager' : 'lazy'}
                        fetchPriority={isActive ? 'high' : 'auto'}
                        sizes="(max-width: 1024px) 85vw, 40vw"
                        className="object-cover"
                      />
                      {/* Active card luxury shine animation */}
                      {isActive && (
                        <div
                          key={`shine-${currentIndex}`}
                          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
                        >
                          <div className="hero-card-shine absolute -top-1/2 -bottom-1/2 -left-1/2 h-[200%] w-[200%]" />
                        </div>
                      )}
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3. Large screen scrolling carousel with manual drag and circular auto-run (hidden on small devices, block on lg) */}
      {cards.length > 0 && (
        <div className="hidden w-full overflow-hidden lg:block">
          <InteractiveMarqueeTrack
            direction="left"
            speed={35}
            isPaused={!isInView || !isDesktop}
            className="h-[75vh]"
          >
            {cards.map((card, idx) => (
              <Link
                key={`${card.id}-${idx}`}
                href={card.linkUrl || '/products'}
                className="group relative aspect-[3/5] h-[75vh] shrink-0 overflow-hidden bg-black/5 dark:bg-white/5"
              >
                <Image
                  src={card.src}
                  alt={card.title || 'Hero image'}
                  fill
                  sizes="(max-width: 1024px) 85vw, 40vw"
                  className="object-cover transition-transform duration-1000 group-hover:scale-105"
                  priority={idx === 0}
                  loading={idx < 4 ? 'eager' : 'lazy'}
                />
                {/* Desktop hover shine */}
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <div className="hero-card-shine-hover absolute -top-1/2 -bottom-1/2 -left-1/2 h-[200%] w-[200%]" />
                </div>
              </Link>
            ))}
          </InteractiveMarqueeTrack>
        </div>
      )}

      {/* 3. Brand Logo Marquee: compact bottom zone with reduced spacing */}
      {children ? (
        <div className="w-full shrink-0 lg:block lg:flex-none">{children}</div>
      ) : (
        <div className="flex w-full shrink-0 items-center justify-center pt-1 pb-1 lg:mt-6 lg:block lg:flex-none lg:p-0">
          <BrandScroll initialBrands={initialBrands} />
        </div>
      )}

      <style>{`
        @media (min-width: 1024px) {
          @keyframes auto-scroll {
            0% { transform: translateX(0); }
            100% { transform: translateX(calc(-100% / 3)); }
          }
          .carousel-track {
            display: flex;
            width: max-content;
            animation: auto-scroll 65s linear infinite;
          }
          .carousel-track:hover {
            animation-play-state: paused;
          }
        }
        @keyframes hero-card-shine {
          0% {
            transform: translateX(-150%) skewX(-20deg);
            opacity: 0;
          }
          15% {
            opacity: 1;
          }
          45% {
            transform: translateX(150%) skewX(-20deg);
            opacity: 1;
          }
          46%, 100% {
            transform: translateX(150%) skewX(-20deg);
            opacity: 0;
          }
        }
        @keyframes hero-card-shine-hover {
          0% {
            transform: translateX(-150%) skewX(-20deg);
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          100% {
            transform: translateX(150%) skewX(-20deg);
            opacity: 1;
          }
        }
        .hero-card-shine {
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.05) 20%,
            rgba(255, 255, 255, 0.35) 50%,
            rgba(255, 255, 255, 0.05) 75%,
            transparent 100%
          );
          animation: hero-card-shine 4.5s ease-in-out infinite;
        }
        .hero-card-shine-hover {
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.05) 20%,
            rgba(255, 255, 255, 0.35) 50%,
            rgba(255, 255, 255, 0.05) 75%,
            transparent 100%
          );
          animation: hero-card-shine-hover 1.2s ease-out infinite;
        }
      `}</style>
    </section>
  );
}
