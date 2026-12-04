import { type HTMLAttributes, useId } from 'react';
import Image from 'next/image';

const PHONE_WIDTH = 433;
const PHONE_HEIGHT = 927;
const SCREEN_X = 6;
const SCREEN_Y = 6;
const SCREEN_WIDTH = 421;
const SCREEN_HEIGHT = 915;
const SCREEN_RADIUS = 58;

// Calculated percentages
const LEFT_PCT = (SCREEN_X / PHONE_WIDTH) * 100;
const TOP_PCT = (SCREEN_Y / PHONE_HEIGHT) * 100;
const WIDTH_PCT = (SCREEN_WIDTH / PHONE_WIDTH) * 100;
const HEIGHT_PCT = (SCREEN_HEIGHT / PHONE_HEIGHT) * 100;
const RADIUS_H = (SCREEN_RADIUS / SCREEN_WIDTH) * 100;
const RADIUS_V = (SCREEN_RADIUS / SCREEN_HEIGHT) * 100;

export interface IphoneProps extends HTMLAttributes<HTMLDivElement> {
  src?: string;
  videoSrc?: string;
}

export function Iphone({ src, videoSrc, className, style, ...props }: IphoneProps) {
  const uid = useId().replace(/:/g, '');
  const maskId = `screenPunch-${uid}`;
  const clipId = `screenClip-${uid}`;
  const leftEdgeGradId = `quadLeft-${uid}`;
  const rightEdgeGradId = `quadRight-${uid}`;
  const topEdgeGradId = `quadTop-${uid}`;
  const bottomEdgeGradId = `quadBottom-${uid}`;

  const hasVideo = !!videoSrc;
  const hasMedia = hasVideo || !!src;

  return (
    <div
      className={`relative inline-block align-middle leading-none ${className ?? ''}`}
      style={{
        aspectRatio: `${PHONE_WIDTH}/${PHONE_HEIGHT}`,
        ...style,
      }}
      {...props}
    >
      {hasVideo && (
        <div
          className="pointer-events-none absolute z-0 overflow-hidden bg-black"
          style={{
            left: `${LEFT_PCT}%`,
            top: `${TOP_PCT}%`,
            width: `${WIDTH_PCT}%`,
            height: `${HEIGHT_PCT}%`,
            borderRadius: `${RADIUS_H}% / ${RADIUS_V}%`,
          }}
        >
          <video
            className="block size-full object-cover"
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
          />
        </div>
      )}

      {!hasVideo && src && (
        <div
          className="pointer-events-none absolute z-0 overflow-hidden bg-black"
          style={{
            left: `${LEFT_PCT}%`,
            top: `${TOP_PCT}%`,
            width: `${WIDTH_PCT}%`,
            height: `${HEIGHT_PCT}%`,
            borderRadius: `${RADIUS_H}% / ${RADIUS_V}%`,
          }}
        >
          <Image
            src={src}
            alt="Fashion Friday App"
            fill
            sizes="(max-width: 640px) 320px, (max-width: 1024px) 380px, 440px"
            className="object-cover object-top"
          />
        </div>
      )}

      <svg
        viewBox={`0 0 ${PHONE_WIDTH} ${PHONE_HEIGHT}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none absolute inset-0 size-full"
        style={{ transform: 'translateZ(0)' }}
      >
        {/* Quad-curved glass edge shading & specular highlights over screen */}
        {hasMedia && (
          <g clipPath={`url(#${clipId})`}>
            <rect
              x={SCREEN_X}
              y={SCREEN_Y}
              width="22"
              height={SCREEN_HEIGHT}
              fill={`url(#${leftEdgeGradId})`}
            />
            <rect
              x={SCREEN_X + SCREEN_WIDTH - 22}
              y={SCREEN_Y}
              width="22"
              height={SCREEN_HEIGHT}
              fill={`url(#${rightEdgeGradId})`}
            />
            <rect
              x={SCREEN_X}
              y={SCREEN_Y}
              width={SCREEN_WIDTH}
              height="24"
              fill={`url(#${topEdgeGradId})`}
            />
            <rect
              x={SCREEN_X}
              y={SCREEN_Y + SCREEN_HEIGHT - 24}
              width={SCREEN_WIDTH}
              height="24"
              fill={`url(#${bottomEdgeGradId})`}
            />
          </g>
        )}

        {/* Ultra-thin titanium outer frame + side buttons */}
        <g mask={hasMedia ? `url(#${maskId})` : undefined}>
          <rect
            x="2"
            y="0"
            width={PHONE_WIDTH - 4}
            height={PHONE_HEIGHT}
            rx={SCREEN_RADIUS + 4}
            ry={SCREEN_RADIUS + 4}
            className="fill-[#1c1c1e] dark:fill-[#7c7c82]"
          />
          {/* Left side buttons */}
          <rect
            x="0"
            y="168"
            width="2.5"
            height="32"
            rx="1"
            className="fill-[#2c2c2e] dark:fill-[#8e8e93]"
          />
          <rect
            x="0.5"
            y="224"
            width="2"
            height="62"
            rx="1"
            className="fill-[#2c2c2e] dark:fill-[#8e8e93]"
          />
          <rect
            x="0.5"
            y="302"
            width="2"
            height="62"
            rx="1"
            className="fill-[#2c2c2e] dark:fill-[#8e8e93]"
          />
          {/* Right power button */}
          <rect
            x={PHONE_WIDTH - 2.5}
            y="258"
            width="2.5"
            height="92"
            rx="1"
            className="fill-[#2c2c2e] dark:fill-[#8e8e93]"
          />
          {/* Inner ultra-thin black bezel */}
          <rect
            x="4"
            y="3"
            width={PHONE_WIDTH - 8}
            height={PHONE_HEIGHT - 6}
            rx={SCREEN_RADIUS + 2}
            ry={SCREEN_RADIUS + 2}
            className="fill-black"
          />
        </g>

        {/* Crisp inner glass rim */}
        <rect
          x={SCREEN_X}
          y={SCREEN_Y}
          width={SCREEN_WIDTH}
          height={SCREEN_HEIGHT}
          rx={SCREEN_RADIUS}
          ry={SCREEN_RADIUS}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />

        {/* Compact iPhone 20 pill cutout */}
        <rect x="178" y="16" width="77" height="20" rx="10" className="fill-black" />
        <circle cx="241" cy="26" r="5" className="fill-[#141416]" />
        <circle cx="241" cy="26" r="2.2" className="fill-[#2c3347]" />

        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse">
            <rect x="0" y="0" width={PHONE_WIDTH} height={PHONE_HEIGHT} fill="white" />
            <rect
              x={SCREEN_X}
              y={SCREEN_Y}
              width={SCREEN_WIDTH}
              height={SCREEN_HEIGHT}
              rx={SCREEN_RADIUS}
              ry={SCREEN_RADIUS}
              fill="black"
            />
          </mask>
          <clipPath id={clipId}>
            <rect
              x={SCREEN_X}
              y={SCREEN_Y}
              width={SCREEN_WIDTH}
              height={SCREEN_HEIGHT}
              rx={SCREEN_RADIUS}
              ry={SCREEN_RADIUS}
            />
          </clipPath>
          <linearGradient id={leftEdgeGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(0,0,0,0.45)" />
            <stop offset="28%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <linearGradient id={rightEdgeGradId} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="rgba(0,0,0,0.45)" />
            <stop offset="28%" stopColor="rgba(255,255,255,0.22)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <linearGradient id={topEdgeGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.24)" />
            <stop offset="40%" stopColor="rgba(255,255,255,0.06)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
          <linearGradient id={bottomEdgeGradId} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="rgba(0,0,0,0.35)" />
            <stop offset="40%" stopColor="rgba(255,255,255,0.12)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
