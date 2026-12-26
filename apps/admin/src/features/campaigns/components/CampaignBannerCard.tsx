'use client';

import React from 'react';
import Image from 'next/image';

import { ChevronLeftIcon, ChevronRightIcon } from '@ff/ui';

import { type CampaignBanner, PLACEMENT_ASPECT_RATIOS } from '../types';

interface CampaignBannerCardProps {
  banner: CampaignBanner;
  index: number;
  totalCount: number;
  isDragging?: boolean;
  isDragOver?: boolean;
  onEdit: (banner: CampaignBanner) => void;
  onMoveLeft?: () => void;
  onMoveRight?: () => void;
}

export function CampaignBannerCard({
  banner,
  index,
  totalCount,
  isDragging = false,
  isDragOver = false,
  onEdit,
  onMoveLeft,
  onMoveRight,
}: CampaignBannerCardProps) {
  const aspectRatioClass = PLACEMENT_ASPECT_RATIOS[banner.placement] ?? 'aspect-video';
  const canReorder = totalCount > 1;
  const canMoveLeft = index > 0;
  const canMoveRight = index < totalCount - 1;

  return (
    <div
      onClick={() => {
        onEdit(banner);
      }}
      className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border transition-all duration-300 hover:shadow-lg active:scale-[0.99] ${
        banner.isActive
          ? 'border-black/10 bg-white shadow-sm dark:border-white/10 dark:bg-[#111111]'
          : 'border-black/5 bg-black/5 opacity-70 dark:border-white/5 dark:bg-white/5'
      } ${isDragging ? 'scale-[0.98] opacity-40 ring-2 ring-black/30 dark:ring-white/30' : ''} ${
        isDragOver ? 'ring-2 ring-blue-500 ring-offset-2 dark:ring-offset-[#0a0a0a]' : ''
      }`}
    >
      <div
        className={`relative flex w-full items-center justify-center p-6 ${aspectRatioClass} ${
          banner.placement === 'marquee-red'
            ? 'bg-[#FF0000] text-white'
            : banner.placement === 'marquee-blue'
              ? 'bg-[#0052FF] text-white'
              : 'bg-black/5 dark:bg-white/5'
        }`}
      >
        {canReorder && (
          <div
            title="Drag to reorder"
            className="absolute top-2.5 left-2.5 z-10 flex cursor-grab items-center gap-1 rounded-full bg-black/65 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm active:cursor-grabbing"
          >
            <svg
              viewBox="0 0 10 16"
              fill="currentColor"
              aria-hidden="true"
              className="h-3 w-2 opacity-80"
            >
              <circle cx="2.5" cy="3" r="1.25" />
              <circle cx="7.5" cy="3" r="1.25" />
              <circle cx="2.5" cy="8" r="1.25" />
              <circle cx="7.5" cy="8" r="1.25" />
              <circle cx="2.5" cy="13" r="1.25" />
              <circle cx="7.5" cy="13" r="1.25" />
            </svg>
            <span>#{index + 1}</span>
          </div>
        )}

        {banner.placement === 'marquee-red' || banner.placement === 'marquee-blue' ? (
          <div className="flex w-full items-center gap-2 overflow-hidden px-2 text-center">
            <span className="h-2 w-2 shrink-0 rounded-full bg-white" />
            <span className="line-clamp-2 font-mono text-xs font-black tracking-widest text-white uppercase">
              {banner.title}
            </span>
          </div>
        ) : banner.mediaType === 'image' ? (
          <Image
            src={banner.mediaUrl}
            alt={banner.title}
            fill
            draggable={false}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <video
            src={banner.mediaUrl}
            className="h-full w-full object-cover"
            muted
            loop
            playsInline
          />
        )}
      </div>
      <div className="flex flex-col gap-1 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-bold text-black dark:text-white">
            {banner.title}
          </h3>
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              banner.isActive
                ? 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                : 'bg-zinc-500/10 text-zinc-500 dark:bg-zinc-500/20 dark:text-zinc-400'
            }`}
          >
            {banner.isActive ? 'Active' : 'Draft'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="line-clamp-1 min-w-0 flex-1 text-xs text-black/60 dark:text-white/60">
            Link: <span className="font-mono text-black dark:text-white">{banner.linkUrl}</span>
          </p>
          {canReorder && (
            <div
              className="flex shrink-0 items-center gap-1"
              onClick={(e) => {
                e.stopPropagation();
              }}
            >
              <button
                type="button"
                aria-label="Move banner left"
                title="Move left"
                disabled={!canMoveLeft}
                onClick={onMoveLeft}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-black/10 bg-black/[0.03] text-black transition-colors hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/15"
              >
                <ChevronLeftIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Move banner right"
                title="Move right"
                disabled={!canMoveRight}
                onClick={onMoveRight}
                className="flex h-6 w-6 items-center justify-center rounded-md border border-black/10 bg-black/[0.03] text-black transition-colors hover:bg-black/10 disabled:cursor-not-allowed disabled:opacity-30 dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:hover:bg-white/15"
              >
                <ChevronRightIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
