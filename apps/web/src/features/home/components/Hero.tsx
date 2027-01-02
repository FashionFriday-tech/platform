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
  // Lock mobile hero height to prevent mobile browser toolbar hide/show jumps.
  // Only re-measure when the viewport width actually changes (e.g. rotation / resize).
  const sectionElRef = useRef<HTMLElement | null>(null);
  const lastWidthRef = useRef<number>(0);
  const chromeOffsetRef = useRef<number | null>(null);
  const [lockedMobileHeight, setLockedMobileHeight] = useState<number | null>(null);

  const setSectionRef = (node: HTMLElement | null) => {
    sectionElRef.current = node;
    containerRef(node);
  };

  useEffect(() => {
    const syncHeight = () => {
      const width = window.innerWidth;
      if (width >= 1024) {
        lastWidthRef.current = width;
        setLockedMobileHeight(null);
        return;
      }

      // On mobile/tablet, ignore pure vertical resizes (browser address/tab bar toggling)
      if (lastWidthRef.current === width && lastWidthRef.current !== 0) {
        return;
      }

      lastWidthRef.current = width;

      // Capture exact CSS offset (82px + env(safe-area-inset-top)) once on initial mount
      if (chromeOffsetRef.current === null && sectionElRef.current) {
        const renderedHeight = sectionElRef.current.getBoundingClientRect().height;
        chromeOffsetRef.current = Math.max(0, window.innerHeight - renderedHeight);
        setLockedMobileHeight(Math.round(renderedHeight));
        return;
      }

      const offset = chromeOffsetRef.current ?? 82;
      setLockedMobileHeight(Math.max(320, Math.round(window.innerHeight - offset)));
    };

    syncHeight();
    window.addEventListener('resize', syncHeight);
    window.addEventListener('orientationchange', syncHeight);
    return () => {
      window.removeEventListener('resize', syncHeight);
      window.removeEventListener('orientationchange', syncHeight);
    };
  }, []);

  const mobileCardStyle = {
    height: '100%',
    maxHeight: '550px',
    width: 'auto',
    maxWidth: '84vw',
    aspectRatio: '3 / 5',
  };

  return (
    <section
      ref={setSectionRef}
      style={
        !isDesktop && lockedMobileHeight !== null
          ? { height: `${lockedMobileHeight}px`, maxHeight: `${lockedMobileHeight}px` }
          : undefined
      }
      className="relative flex h-[calc(100svh-82px-env(safe-area-inset-top,0px))] max-h-[calc(100svh-82px-env(safe-area-inset-top,0px))] w-full flex-col items-center justify-between px-0 pb-12 transition-[height,max-height] duration-300 ease-out lg:mt-20 lg:block lg:h-auto lg:max-h-none lg:min-h-0 lg:px-0 lg:pt-6 lg:pb-0"
    >
      <h1 className="sr-only">Curated Sneakers, Streetwear &amp; Watches</h1>
      {/* 1. Mobile Search Input: Only shown on small devices */}
      <div className="flex w-full shrink-0 items-center justify-center px-3 py-3 sm:py-4 lg:hidden">
        <SearchBox interactive onSubmit={handleSearchSubmit} />
      </div>

      {/* Mobile/Tablet View (Single Card or Circular Carousel with Strict 3:5 Aspect Ratio) */}
      {cards.length === 1 && (
        <div className="relative flex w-full flex-1 shrink-0 items-center justify-center select-none lg:hidden">
          <div style={mobileCardStyle} className="rounded-border relative overflow-hidden">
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
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center will-change-transform"
              style={{
                transform: `translate3d(${dragX}px, 0, 0)`,
                transition: isDragging
                  ? 'none'
                  : 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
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

                // Continuous progress so cards smoothly grow/shrink during drag & auto-slide
                const dragProgress = Math.max(-1, Math.min(1, dragX / 260));
                const relativePos = offset + dragProgress;
                const absPos = Math.abs(relativePos);

                const scale = Math.max(0.76, 1 - Math.min(absPos, 2) * 0.12);
                const opacity =
                  absPos <= 1
                    ? 1 - absPos * 0.2
                    : Math.max(0, 0.8 - (absPos - 1) * 0.8);

                const smoothEase = '0.65s cubic-bezier(0.22, 1, 0.36, 1)';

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
                      transform: `translate3d(${offset * 103}%, 0, 0)`,
                      transition: `transform ${smoothEase}`,
                    }}
                    className={`pointer-events-auto absolute will-change-transform ${
                      isPeek ? 'cursor-pointer' : ''
                    }`}
                  >
                    {/* Dedicated inner scale/opacity layer for butter-smooth GPU interpolation */}
                    <div
                      style={{
                        transform: `scale(${scale})`,
                        opacity,
                        backfaceVisibility: 'hidden',
                        WebkitBackfaceVisibility: 'hidden',
                        transition: isDragging
                          ? 'none'
                          : `transform ${smoothEase}, opacity ${smoothEase}`,
                      }}
                      className="rounded-border relative h-full w-full overflow-hidden will-change-[transform,opacity]"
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
                          priority={cardIndex === 0}
                          loading="eager"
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
            className="h-[75vh] transition-[height] duration-300 ease-out"
          >
            {cards.map((card, idx) => (
              <Link
                key={`${card.id}-${idx}`}
                href={card.linkUrl || '/products'}
                className="group rounded-border relative aspect-[3/5] h-[75vh] shrink-0 overflow-hidden bg-black/5 transition-[height] duration-300 ease-out dark:bg-white/5"
              >
                <Image
                  src={card.src}
                  alt={card.title || 'Hero image'}
                  fill
                  sizes="(max-width: 1024px) 85vw, 40vw"
                  className="object-cover transition-transform duration-1000 group-hover:scale-105"
                  priority={idx === 0}
                  loading={idx === 0 ? 'eager' : 'lazy'}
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
