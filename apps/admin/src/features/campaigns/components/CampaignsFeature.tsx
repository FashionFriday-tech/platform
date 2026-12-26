'use client';

import React, { useState } from 'react';

import { PlusIcon } from '@ff/ui';

import { ConfirmModal } from '../../../components/ui/ConfirmModal';
import { useCampaigns } from '../hooks/useCampaigns';
import { type BannerPlacement, PLACEMENT_ASPECT_RATIOS, PLACEMENT_LABELS } from '../types';
import { BannerEditorModal } from './BannerEditorModal';
import { CampaignBannerCard } from './CampaignBannerCard';

export function CampaignsFeature() {
  const {
    banners,
    isModalOpen,
    setIsModalOpen,
    editingBanner,
    targetPlacement,
    handleOpenCreate,
    handleOpenEdit,
    handleSaveBanner,
    handleDeleteCampaign,
    handleReorderBanners,
  } = useCampaigns();

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [draggedBanner, setDraggedBanner] = useState<{
    id: string;
    placement: BannerPlacement;
  } | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const moveBannerByOffset = (
    placement: BannerPlacement,
    sectionIds: string[],
    fromIndex: number,
    offset: -1 | 1,
  ) => {
    const toIndex = fromIndex + offset;
    if (toIndex < 0 || toIndex >= sectionIds.length) {
      return;
    }
    const nextIds = [...sectionIds];
    const [moved] = nextIds.splice(fromIndex, 1);
    if (!moved) {
      return;
    }
    nextIds.splice(toIndex, 0, moved);
    void handleReorderBanners(placement, nextIds);
  };

  const handleDropOnCard = (
    placement: BannerPlacement,
    sectionIds: string[],
    targetId: string,
  ) => {
    if (!draggedBanner || draggedBanner.placement !== placement || draggedBanner.id === targetId) {
      setDraggedBanner(null);
      setDragOverId(null);
      return;
    }
    const fromIndex = sectionIds.indexOf(draggedBanner.id);
    const toIndex = sectionIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) {
      setDraggedBanner(null);
      setDragOverId(null);
      return;
    }
    const nextIds = [...sectionIds];
    const [moved] = nextIds.splice(fromIndex, 1);
    if (moved) {
      nextIds.splice(toIndex, 0, moved);
      void handleReorderBanners(placement, nextIds);
    }
    setDraggedBanner(null);
    setDragOverId(null);
  };

  const renderSection = (placement: BannerPlacement) => {
    const sectionBanners = banners.filter((b) => b.placement === placement);
    const sectionIds = sectionBanners.map((b) => b.id);
    const aspectRatioClass = PLACEMENT_ASPECT_RATIOS[placement] ?? 'aspect-video';

    let cardWidthClass = 'w-[300px]';
    if (placement === 'products-list') {
      cardWidthClass = 'w-[360px] md:w-[460px]';
    } else if (placement === 'home-carousel' || placement === 'trending-products') {
      cardWidthClass = 'w-[220px] md:w-[260px]';
    } else if (placement === 'home-categories') {
      cardWidthClass = 'w-[260px] md:w-[300px]';
    } else if (placement === 'content-partners') {
      cardWidthClass = 'w-[200px] md:w-[240px]';
    } else if (placement === 'marquee-red' || placement === 'marquee-blue') {
      cardWidthClass = 'w-[360px] md:w-[480px]';
    }

    return (
      <section key={placement} className="mb-10 w-full overflow-hidden">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-black dark:text-white">
            {PLACEMENT_LABELS[placement]}
          </h2>
          {sectionBanners.length > 1 && (
            <span className="text-xs font-medium text-black/45 dark:text-white/45">
              Drag or use arrows to reorder
            </span>
          )}
        </div>
        <div className="scrollbar-hide flex snap-x gap-6 overflow-x-auto pb-4">
          {sectionBanners.map((banner, index) => (
            <div
              key={banner.id}
              draggable={sectionBanners.length > 1}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', banner.id);
                setDraggedBanner({ id: banner.id, placement });
              }}
              onDragOver={(e) => {
                if (draggedBanner?.placement === placement && draggedBanner.id !== banner.id) {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  setDragOverId(banner.id);
                }
              }}
              onDragLeave={() => {
                if (dragOverId === banner.id) {
                  setDragOverId(null);
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnCard(placement, sectionIds, banner.id);
              }}
              onDragEnd={() => {
                setDraggedBanner(null);
                setDragOverId(null);
              }}
              className={`${cardWidthClass} shrink-0 snap-start`}
            >
              <CampaignBannerCard
                banner={banner}
                index={index}
                totalCount={sectionBanners.length}
                isDragging={draggedBanner?.id === banner.id}
                isDragOver={dragOverId === banner.id}
                onEdit={handleOpenEdit}
                onMoveLeft={() => {
                  moveBannerByOffset(placement, sectionIds, index, -1);
                }}
                onMoveRight={() => {
                  moveBannerByOffset(placement, sectionIds, index, 1);
                }}
              />
            </div>
          ))}

          {/* Dedicated Add Box for this placement (Hidden for fixed 2-card category cards) */}
          {placement !== 'home-categories' && (
            <div
              onClick={() => {
                handleOpenCreate(placement);
              }}
              className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-dashed border-black/20 transition-all hover:border-black/50 hover:bg-black/5 dark:border-white/20 dark:hover:border-white/50 dark:hover:bg-white/5 ${cardWidthClass} shrink-0 snap-start`}
            >
              <div
                className={`flex w-full items-center justify-center ${aspectRatioClass} bg-black/2 dark:bg-white/2`}
              >
                <div className="flex flex-col items-center gap-2 text-black/40 transition-colors group-hover:text-black dark:text-white/40 dark:group-hover:text-white">
                  <PlusIcon className="h-8 w-8" />
                  <span className="text-sm font-semibold">Add {PLACEMENT_LABELS[placement]}</span>
                </div>
              </div>
              <div className="flex flex-col gap-2 border-t border-dashed border-black/10 p-4 dark:border-white/10">
                <div className="h-4 w-3/4 rounded bg-black/10 dark:bg-white/10" />
                <div className="h-3 w-1/2 rounded bg-black/5 dark:bg-white/5" />
              </div>
            </div>
          )}
        </div>
      </section>
    );
  };

  const placementOrder: BannerPlacement[] = [
    'marquee-red',
    'marquee-blue',
    'home-carousel',
    'home-categories',
    'products-list',
    'trending-products',
    'content-partners',
  ];

  return (
    <div className="flex flex-1 flex-col overflow-hidden p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-black dark:text-white">Campaigns & Banners</h1>
          <p className="mt-1 text-sm text-black/60 dark:text-white/60">
            Manage your storefront hero banners, carousels, and in-list promos.
          </p>
        </div>
      </div>

      <div className="scrollbar-hide flex-1 overflow-y-auto pr-2">
        <div className="flex flex-col">{placementOrder.map(renderSection)}</div>
      </div>

      <BannerEditorModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
        }}
        onSave={handleSaveBanner}
        onDelete={(id) => {
          setIsModalOpen(false);
          setDeleteConfirmId(id);
        }}
        initialData={editingBanner}
        fixedPlacement={targetPlacement}
      />

      <ConfirmModal
        isOpen={deleteConfirmId !== null}
        title="Delete Banner"
        message="Are you sure you want to delete this banner? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={() => {
          if (deleteConfirmId) {
            void handleDeleteCampaign(deleteConfirmId);
          }
        }}
        onClose={() => {
          setDeleteConfirmId(null);
        }}
      />
    </div>
  );
}
