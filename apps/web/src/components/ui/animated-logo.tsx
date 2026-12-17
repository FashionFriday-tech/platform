import React from 'react';

interface AnimatedLogoProps {
  className?: string;
}

export function AnimatedLogo({ className = '' }: AnimatedLogoProps) {
  return (
    <div
      className={`relative inline-grid items-center justify-items-center text-center ${className}`}
      style={{ gridTemplateColumns: '1fr', gridTemplateRows: '1fr' }}
    >
      <span className="animate-zoom" style={{ animationDelay: '0s' }}>
        Fashion Friday
      </span>
      <span
        aria-hidden="true"
        data-nosnippet=""
        className="animate-zoom tracking-[0.1em] before:content-['时尚星期五']"
        style={{ animationDelay: '5s' }}
      />
      <span
        aria-hidden="true"
        data-nosnippet=""
        className="animate-zoom font-hindi tracking-[0.05em] before:content-['फैशन_फ्राइडे']"
        style={{ animationDelay: '10s' }}
      />
      <span
        aria-hidden="true"
        data-nosnippet=""
        className="animate-zoom font-arabic tracking-[0.05em] before:content-['فاشن_فرايدي']"
        style={{ animationDelay: '15s' }}
        dir="rtl"
      />
    </div>
  );
}
