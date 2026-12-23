'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';

import { fetcher } from '@/lib/api-client';

interface Slide {
  id: string;
  src: string;
  alt: string;
}

interface CampaignBanner {
  id: string;
  title: string;
  mediaUrl: string;
  placement: string;
  isActive: boolean;
}

const FALLBACK_SLIDES: Slide[] = [
  {
    id: 'fallback-1',
    src: '/images/bg-hero.png',
    alt: 'Fashion Friday Streetwear Collection',
  },
  {
    id: 'fallback-2',
    src: '/images/refferal/hero.png',
    alt: 'Fashion Friday Rewards & Referrals',
  },
];

const ImageCarousel = () => {
  const [slides, setSlides] = useState<Slide[]>(FALLBACK_SLIDES);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    const loadBanners = async () => {
      try {
        const data = await fetcher<CampaignBanner[]>('/campaigns');
        if (!active || !Array.isArray(data)) {
          return;
        }
        const banners = data
          .filter((b) => b.placement === 'home-carousel' && b.isActive && Boolean(b.mediaUrl))
          .map((b) => ({
            id: b.id,
            src: b.mediaUrl,
            alt: b.title || 'Fashion Friday Banner',
          }));
        if (banners.length > 0) {
          setSlides(banners);
          setCurrentSlide(0);
        }
      } catch {
        // Keep local fallback slides if campaigns API is unreachable
      }
    };
    void loadBanners();
    return () => {
      active = false;
    };
  }, []);

  const visibleSlides = slides.filter((s) => !failedIds[s.id]);
  const activeSlides = visibleSlides.length > 0 ? visibleSlides : FALLBACK_SLIDES.slice(0, 1);
  const safeIndex = currentSlide % activeSlides.length;

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % activeSlides.length);
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-4xl bg-black">
      <style>{`
        @keyframes fillBar {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        .progress-bar-fill {
          height: 100%;
          background-color: white;
          width: 0%;
          border-radius: 9999px;
          animation: fillBar 5s linear forwards;
        }
      `}</style>

      {/* Images */}
      {activeSlides.map((slide, index) => (
        <Image
          key={slide.id}
          src={slide.src}
          alt={slide.alt}
          fill
          priority={index === 0}
          onError={() => {
            setFailedIds((prev) => (prev[slide.id] ? prev : { ...prev, [slide.id]: true }));
          }}
          className={`absolute inset-0 object-cover object-center transition-opacity duration-1000 ease-in-out ${
            index === safeIndex ? 'opacity-100' : 'opacity-0'
          }`}
          sizes="50vw"
        />
      ))}

      {/* Navigation Dots */}
      {activeSlides.length > 1 && (
        <div className="absolute right-0 bottom-8 left-0 z-20 flex items-center justify-center gap-3">
          {activeSlides.map((slide, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${index + 1}`}
                onClick={() => {
                  setCurrentSlide(index);
                }}
                className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-500 ease-out ${
                  isActive ? 'w-12 bg-white/30' : 'w-1.5 bg-white/50 hover:bg-white/80'
                }`}
              >
                {isActive && (
                  <div
                    key={`${slide.id}-${safeIndex}`}
                    className="progress-bar-fill"
                    onAnimationEnd={handleNextSlide}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ImageCarousel;
