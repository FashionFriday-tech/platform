'use client';

import React, { useEffect, useState } from 'react';

interface AnimatedLogoProps {
  className?: string;
}

const LANGUAGES = [
  { text: 'Fashion Friday', className: '', dir: undefined, isPrimary: true },
  { text: '时尚星期五', className: 'tracking-[0.1em]', dir: undefined, isPrimary: false },
  { text: 'फैशन फ्राइडे', className: 'font-hindi tracking-[0.05em]', dir: undefined, isPrimary: false },
  { text: 'فاشن فرايدي', className: 'font-arabic tracking-[0.05em]', dir: 'rtl' as const, isPrimary: false },
];

export function AnimatedLogo({ className = '' }: AnimatedLogoProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % LANGUAGES.length);
    }, 3200);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  return (
    <span
      className={`relative inline-grid h-8 items-center justify-items-center overflow-hidden text-center align-middle select-none ${className}`}
      style={{ perspective: '600px' }}
    >
      {LANGUAGES.map((lang, idx) => {
        const isActive = idx === activeIndex;
        const isPrev = idx === (activeIndex - 1 + LANGUAGES.length) % LANGUAGES.length;
        return (
          <span
            key={lang.text}
            aria-hidden={lang.isPrimary ? undefined : true}
            data-nosnippet={lang.isPrimary ? undefined : ''}
            dir={lang.dir}
            className={`col-start-1 row-start-1 inline-flex items-center justify-center whitespace-nowrap transition-all duration-500 ease-in-out ${lang.className}`}
            style={{
              transform: isActive
                ? 'rotateX(0deg)'
                : isPrev
                  ? 'rotateX(90deg)'
                  : 'rotateX(-90deg)',
              opacity: isActive ? 1 : 0,
              backfaceVisibility: 'hidden',
            }}
          >
            {lang.text}
          </span>
        );
      })}
    </span>
  );
}
