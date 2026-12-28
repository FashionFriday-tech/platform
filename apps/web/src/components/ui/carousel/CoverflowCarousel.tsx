'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link'; // Import Link

import { AnimatePresence, motion, useInView } from 'motion/react';

// --- TYPES ---
export interface Product {
  id: number;
  title: string;
  slug: string;
  href?: string;
  image: string;
}

const transitionSpec = {
  type: 'spring' as const,
  stiffness: 75,
  damping: 20,
  mass: 1.2,
};

export default function CoverflowCarousel({ products }: { products: Product[] }) {
  const [activeIndex, setActiveIndex] = useState(Math.floor(products.length / 2));
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef);

  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const swipeStartXRef = React.useRef<number | null>(null);
  const swipeStartYRef = React.useRef<number | null>(null);
  const didSwipeRef = React.useRef(false);

  const startTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    if (!isInView || products.length <= 1) {
      return;
    }
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % products.length);
    }, 3000);
  };

  const resetTimer = () => {
    startTimer();
  };

  const goNext = () => {
    if (products.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % products.length);
    resetTimer();
  };

  const goPrev = () => {
    if (products.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + products.length) % products.length);
    resetTimer();
  };

  const handleSwipeStart = (clientX: number, clientY: number) => {
    swipeStartXRef.current = clientX;
    swipeStartYRef.current = clientY;
    didSwipeRef.current = false;
  };

  const handleSwipeEnd = (clientX: number, clientY: number) => {
    if (swipeStartXRef.current === null || swipeStartYRef.current === null) {
      return;
    }
    const diffX = clientX - swipeStartXRef.current;
    const diffY = clientY - swipeStartYRef.current;
    swipeStartXRef.current = null;
    swipeStartYRef.current = null;

    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
      didSwipeRef.current = true;
      if (diffX < 0) {
        goNext();
      } else {
        goPrev();
      }
      setTimeout(() => {
        didSwipeRef.current = false;
      }, 150);
    }
  };

  React.useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [products.length, isInView]);

  const getVariant = (index: number) => {
    const total = products.length;
    let offset = index - activeIndex;
    if (offset > total / 2) {
      offset -= total;
    }
    if (offset < -total / 2) {
      offset += total;
    }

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
    if (Math.abs(offset) === 1) {
      const dir = Math.sign(offset);
      return {
        x: `${dir * 60}%`,
        scale: 0.82,
        rotateY: `${dir * -40}deg`,
        zIndex: 40,
        opacity: 0.8,
        filter: 'brightness(0.8) blur(1px)',
      };
    }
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

  return (
    <div ref={containerRef} className="relative flex w-full flex-col items-center justify-center">
      {/* 3D STAGE CONTAINER */}
      <div
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) {
            handleSwipeStart(touch.clientX, touch.clientY);
          }
        }}
        onTouchEnd={(e) => {
          const touch = e.changedTouches[0];
          if (touch) {
            handleSwipeEnd(touch.clientX, touch.clientY);
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse') {
            handleSwipeStart(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          if (e.pointerType === 'mouse') {
            handleSwipeEnd(e.clientX, e.clientY);
          }
        }}
        className="relative flex h-112 w-full max-w-6xl touch-pan-y items-center justify-center select-none perspective-distant"
      >
        <AnimatePresence mode="popLayout">
          {products.map((product, index) => {
            const variant = getVariant(index);
            const isActive = index === activeIndex;

            return (
              <motion.div
                key={product.id}
                animate={variant}
                initial={variant}
                transition={transitionSpec}
                className="rounded-border absolute aspect-3/4 w-70 overflow-hidden shadow-xl md:w-[320px]"
                style={{ transformStyle: 'preserve-3d' }}
                onClick={() => {
                  if (didSwipeRef.current) {
                    return;
                  }
                  if (!isActive) {
                    setActiveIndex(index);
                    resetTimer();
                  }
                }}
              >
                {isActive ? (
                  <Link
                    href={product.href || `/product/${product.slug}`}
                    draggable={false}
                    onClick={(e) => {
                      if (didSwipeRef.current) {
                        e.preventDefault();
                      }
                    }}
                    className="block h-full w-full cursor-pointer"
                  >
                    <CardContent product={product} />
                  </Link>
                ) : (
                  <div className="h-full w-full cursor-pointer">
                    <CardContent product={product} />
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}

// Sub-component for cleaner code
function CardContent({ product }: { product: Product }) {
  return (
    <div className="relative h-full w-full">
      <Image
        src={product.image}
        alt={product.title}
        fill
        sizes="(max-width: 768px) 245px, 340px"
        className="object-cover"
      />
      {/* Optional Title Overlay on Hover */}
      <div className="absolute inset-0 flex items-end bg-black/20 p-6 opacity-0 transition-opacity hover:opacity-100">
        <p className="text-xs font-bold tracking-widest text-white uppercase">{product.title}</p>
      </div>
    </div>
  );
}
