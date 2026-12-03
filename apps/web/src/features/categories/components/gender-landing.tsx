'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

import { ChevronRightIcon } from '@ff/ui';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';

import { fetcher } from '@/lib/api-client';

import {
  type CategoryHeroImages,
  DEFAULT_CATEGORY_HEROES,
  extractCategoryHeroImages,
} from '../utils/category-images';

const GENDERS = ['men', 'women', 'kids'] as const;
type Gender = (typeof GENDERS)[number];

export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  image: string;
  gender: string;
}

interface GenderLandingProps {
  initialCategories: CategoryRecord[];
  initialCampaigns?: any[];
  heroImages?: CategoryHeroImages;
}

export function GenderLanding({
  initialCategories,
  initialCampaigns,
  heroImages: propHeroImages,
}: GenderLandingProps) {
  const params = useParams();
  const router = useRouter();
  const genderParam = (params.gender as string).toLowerCase();
  const rightListRef = useRef<HTMLDivElement>(null);

  const [heroes, setHeroes] = useState<CategoryHeroImages>(() => {
    return propHeroImages ?? extractCategoryHeroImages(initialCampaigns);
  });

  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        const data = await fetcher<any[]>('/campaigns');
        if (Array.isArray(data) && data.length > 0) {
          const imgs = extractCategoryHeroImages(data);
          setHeroes((prev) => ({
            men: imgs.men ?? prev.men,
            women: imgs.women ?? prev.women,
          }));
        }
      } catch (err) {
        console.error('Failed to load category hero campaigns:', err);
      }
    };
    void loadCampaigns();
  }, []);

  const getIndexFromParam = (param: string | undefined) => {
    const idx = GENDERS.indexOf(param as Gender);
    return idx !== -1 ? idx : 0;
  };

  const genderIndex = getIndexFromParam(genderParam);
  const activeGender = GENDERS[genderIndex];

  // Reset scroll position on active gender switch
  useEffect(() => {
    if (rightListRef.current) {
      rightListRef.current.scrollTop = 0;
    }
  }, [activeGender]);

  const handleGenderChange = (idx: number) => {
    router.replace(`/category/${GENDERS[idx]}`, { scroll: false });
  };

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const swipeThreshold = 50;
    if (info.offset.x > swipeThreshold && genderIndex > 0) {
      handleGenderChange(genderIndex - 1);
    } else if (info.offset.x < -swipeThreshold && genderIndex < GENDERS.length - 1) {
      handleGenderChange(genderIndex + 1);
    }
  };

  // Forward scroll wheel event from the fixed left section to right items list
  const handleLeftWheel = (e: React.WheelEvent) => {
    if (rightListRef.current) {
      rightListRef.current.scrollTop += e.deltaY;
    }
  };

  const genderTarget = activeGender.toUpperCase();
  const categoryListMap = new Map<string, { name: string; slug: string; img: string }>();

  for (const c of initialCategories.filter(
    (c) => c.gender === genderTarget || c.gender === 'UNISEX',
  )) {
    const slug = c.slug.replace(/^(men-|women-|unisex-)/i, '').toLowerCase();
    if (!categoryListMap.has(slug)) {
      categoryListMap.set(slug, {
        name: c.name,
        slug,
        img: c.image,
      });
    }
  }

  const categoryList =
    activeGender === 'kids'
      ? initialCategories
          .filter((c) => c.gender.toUpperCase() === 'KIDS')
          .map((c) => ({
            name: c.name,
            slug: c.slug.replace(/^kids-/i, '').toLowerCase(),
            img: c.image,
          }))
      : Array.from(categoryListMap.values());

  const currentData = {
    label: activeGender.charAt(0).toUpperCase() + activeGender.slice(1),
    hero:
      activeGender === 'kids'
        ? '/images/categories/kids.jpg'
        : heroes[activeGender] || DEFAULT_CATEGORY_HEROES[activeGender],
    list: categoryList,
  };

  return (
    <div className="bg-background min-h-screen overflow-x-hidden select-none lg:mt-20 lg:h-[calc(100vh-5rem)] lg:min-h-0 lg:overflow-hidden">
      {/* --- MOBILE HEADER --- */}
      <header className="bg-background/95 fixed top-14 right-0 left-0 z-50 w-full backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-md items-center justify-around gap-0 px-4 pt-0 pb-3">
          {GENDERS.map((gender, idx) => (
            <button
              key={gender}
              onClick={() => {
                handleGenderChange(idx);
              }}
              className={`relative flex h-9 flex-1 -skew-x-[12deg] items-center justify-center overflow-hidden border text-[10px] font-black tracking-[0.25em] uppercase transition-all duration-200 outline-none active:scale-95 ${
                idx > 0 ? '-ml-px' : ''
              } ${
                activeGender === gender
                  ? 'z-10 border-zinc-900 bg-black text-white shadow-sm dark:border-zinc-100 dark:bg-white dark:text-black'
                  : 'text-foreground/70 hover:text-foreground border-zinc-300/80 bg-zinc-100/50 hover:border-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/40'
              }`}
            >
              <span className="skew-x-[12deg]">{gender}</span>
              {activeGender === gender && (
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                  <div className="category-card-shine absolute -top-1/2 -bottom-1/2 -left-1/2 h-[200%] w-[200%]" />
                </div>
              )}
            </button>
          ))}
        </div>
      </header>

      {/* --- CONTENT WRAPPER --- */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        onDragEnd={handleDragEnd}
        className="relative z-10 h-full w-full touch-pan-y"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeGender}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto flex h-full max-w-screen-2xl flex-col px-0 pt-14 pb-20 lg:h-full lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-8 lg:pt-0 lg:pb-0 xl:gap-14 xl:px-14"
          >
            {/* 1. HERO SECTION (STATIONARY / FIXED IN PLACE ON DESKTOP, 1:1 ASPECT RATIO) */}
            <div
              onWheel={handleLeftWheel}
              className="flex w-full items-center justify-center lg:h-full lg:w-1/2 lg:shrink-0 lg:overflow-hidden"
            >
              <div className="border-border/50 group relative aspect-square w-full overflow-hidden rounded-none border shadow-2xl lg:h-auto lg:w-full lg:max-w-[min(480px,calc(100vh-8.5rem))] xl:max-w-[min(540px,calc(100vh-8.5rem))]">
                <motion.div
                  initial={{ scale: 1.1 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.8 }}
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
                  style={{ backgroundImage: `url(${currentData.hero})` }}
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/20 to-transparent" />

                {/* Luxury shining sweep animation across hero image card */}
                <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                  <div className="category-card-shine absolute -top-1/2 -bottom-1/2 -left-1/2 h-[200%] w-[200%]" />
                </div>

                <div className="absolute bottom-8 left-8 z-20 lg:bottom-12 lg:left-12 xl:bottom-14 xl:left-14">
                  <p className="mb-2 text-[8px] font-black tracking-[0.4em] text-white/50 uppercase lg:text-[10px]">
                    Exclusive Collection
                  </p>
                  <h1 className="text-3xl leading-[0.85] font-black tracking-tighter text-white uppercase italic lg:text-5xl xl:text-6xl">
                    {currentData.label}&apos;s
                    <br />
                    Essentials
                  </h1>
                </div>
              </div>
            </div>

            {/* 2. CATEGORY LIST (ONLY THIS RIGHT-SIDE SECTION SCROLLS ON DESKTOP) */}
            <div
              ref={rightListRef}
              className="no-scrollbar flex w-full flex-col gap-4 px-4 pt-8 lg:h-full lg:w-1/2 lg:overflow-y-auto lg:overscroll-contain lg:px-0 lg:pt-8 lg:pr-2 lg:pb-12"
            >
              <div className="mx-auto w-full max-w-xl space-y-3 lg:space-y-4">
                {currentData.list.length === 0 && activeGender === 'kids' ? (
                  <div className="border-border/50 bg-background-muted/30 -skew-x-[12deg] rounded-none border px-6 py-12 text-center">
                    <div className="skew-x-[12deg]">
                      <span className="inline-block bg-[#FF0000] px-3 py-1 text-[10px] font-black tracking-[0.2em] text-white uppercase">
                        Dropping Soon
                      </span>
                      <h3 className="mt-3 text-2xl font-black tracking-tighter uppercase italic lg:text-3xl">
                        Coming Soon
                      </h3>
                      <p className="mt-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        We&apos;re curating our upcoming Kids&apos; drop. Check back soon.
                      </p>
                    </div>
                  </div>
                ) : (
                  currentData.list.map((cat) => (
                    <Link
                      key={`${activeGender}-${cat.slug}`}
                      href={`/category/${activeGender}/${cat.slug}`}
                      className="group block"
                    >
                      <div className="bg-border/50 group-hover:bg-border/80 p-[1px] shadow-xs transition-all duration-300 [clip-path:polygon(0_0,100%_0,calc(100%-20px)_100%,0_100%)] group-active:scale-[0.98]">
                        <div className="bg-background [clip-path:polygon(0_0,100%_0,calc(100%-20px)_100%,0_100%)]">
                          <div className="group-hover:bg-background-muted/60 bg-background-muted/30 relative overflow-hidden p-2 transition-colors duration-300 lg:p-3">
                            {/* Luminous Shining Light Sweep across box */}
                            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
                              <div className="category-card-shine absolute -top-1/2 -bottom-1/2 -left-1/2 h-[200%] w-[200%]" />
                            </div>

                            <div className="flex items-center gap-4 lg:gap-5">
                              <div className="border-border/60 bg-background relative h-20 w-20 shrink-0 overflow-hidden rounded-none border shadow-sm lg:h-24 lg:w-24">
                                <Image
                                  src={cat.img}
                                  alt={cat.name}
                                  fill
                                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                                  sizes="(min-width: 1024px) 112px, 96px"
                                />
                              </div>

                              <div className="flex-1">
                                <h3 className="text-foreground group-hover:text-brand text-lg font-black tracking-tighter uppercase italic transition-colors lg:text-2xl">
                                  {cat.name}
                                </h3>
                              </div>

                              <div className="pr-5 lg:pr-6">
                                <div className="border-border/60 group-hover:border-foreground group-hover:bg-foreground group-hover:text-background flex h-8 w-8 -skew-x-[12deg] items-center justify-center rounded-none border transition-all duration-300 lg:h-10 lg:w-10">
                                  <span className="skew-x-[12deg]">
                                    <ChevronRightIcon size={14} />
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <style jsx global>{`
        @keyframes category-card-shine {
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
          46%,
          100% {
            transform: translateX(150%) skewX(-20deg);
            opacity: 0;
          }
        }
        .category-card-shine {
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.04) 20%,
            rgba(255, 255, 255, 0.3) 50%,
            rgba(255, 255, 255, 0.04) 75%,
            transparent 100%
          );
          animation: category-card-shine 4.5s ease-in-out infinite;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}
