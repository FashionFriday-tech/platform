'use client';

import React, { useEffect, useState } from 'react';

import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, StarIcon, VerifiedIcon } from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';

import { fetcher } from '@/lib/api-client';

interface WhatsAppReviewItem {
  id: string;
  imageUrl: string;
}

const FALLBACK_REVIEWS: WhatsAppReviewItem[] = Array.from({ length: 10 }, (_, idx) => ({
  id: `fallback-${idx + 1}`,
  imageUrl: `/images/reviews/${idx + 1}.jpg`,
}));

interface WhatsAppReviewsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function WhatsAppReviewsModal({ isOpen, onClose }: WhatsAppReviewsModalProps) {
  const [reviews, setReviews] = useState<WhatsAppReviewItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!isOpen || hasLoaded) {
      return;
    }

    let cancelled = false;
    const loadReviews = async () => {
      setIsLoading(true);
      try {
        const data = await fetcher<WhatsAppReviewItem[]>('/whatsapp-reviews?limit=20');
        if (!cancelled) {
          if (Array.isArray(data) && data.length > 0) {
            setReviews(data);
          } else {
            setReviews(FALLBACK_REVIEWS);
          }
          setHasLoaded(true);
        }
      } catch {
        if (!cancelled) {
          setReviews(FALLBACK_REVIEWS);
          setHasLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadReviews();
    return () => {
      cancelled = true;
    };
  }, [isOpen, hasLoaded]);

  useEffect(() => {
    if (!isOpen) {
      setActiveIndex(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeIndex !== null) {
          setActiveIndex(null);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight' && activeIndex !== null && reviews.length > 0) {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % reviews.length));
      } else if (e.key === 'ArrowLeft' && activeIndex !== null && reviews.length > 0) {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + reviews.length) % reviews.length,
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, activeIndex, reviews.length, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              e.stopPropagation();
            }}
            className="border-border bg-background relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden border shadow-2xl"
          >
            {/* Header */}
            <div className="border-border bg-background/95 flex items-center justify-between gap-3 border-b px-5 py-4 backdrop-blur-md sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <VerifiedIcon size={18} className="shrink-0 text-emerald-500" />
                  <h3 className="text-foreground truncate text-sm font-black tracking-tight uppercase sm:text-base">
                    Verified WhatsApp Customer Reviews
                  </h3>
                </div>
                <p className="text-foreground-muted mt-0.5 flex items-center gap-1.5 text-[11px] font-medium">
                  <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                    4.9 <StarIcon size={11} className="fill-amber-500 text-amber-500" />
                  </span>
                  <span>•</span>
                  <span>Real customer chats &amp; delivery screenshots</span>
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close customer reviews"
                className="border-border bg-background-muted text-foreground hover:bg-foreground hover:text-background flex h-9 w-9 shrink-0 -skew-x-[12deg] cursor-pointer items-center justify-center border transition-colors"
              >
                <span className="skew-x-[12deg]">
                  <CloseIcon size={16} />
                </span>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {activeIndex !== null && reviews[activeIndex] ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="flex w-full items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveIndex(null);
                      }}
                      className="border-border bg-background-muted text-foreground hover:bg-foreground hover:text-background flex -skew-x-[12deg] cursor-pointer items-center gap-1.5 border px-3.5 py-1.5 text-xs font-bold transition-colors"
                    >
                      <span className="flex skew-x-[12deg] items-center gap-1.5">
                        <ChevronLeftIcon size={14} />
                        Back to All Reviews
                      </span>
                    </button>
                    <span className="text-foreground-muted text-xs font-bold">
                      {activeIndex + 1} / {reviews.length}
                    </span>
                  </div>

                  <div className="relative flex w-full max-w-sm items-center justify-center">
                    <button
                      type="button"
                      aria-label="Previous review"
                      onClick={() => {
                        setActiveIndex((activeIndex - 1 + reviews.length) % reviews.length);
                      }}
                      className="border-border bg-background/90 text-foreground hover:bg-foreground hover:text-background absolute left-2 z-10 flex h-9 w-9 -skew-x-[12deg] cursor-pointer items-center justify-center border shadow-md transition-colors"
                    >
                      <span className="skew-x-[12deg]">
                        <ChevronLeftIcon size={18} />
                      </span>
                    </button>

                    <img
                      src={reviews[activeIndex].imageUrl}
                      alt={`Customer WhatsApp review ${activeIndex + 1}`}
                      className="border-border max-h-[62vh] w-auto border object-contain shadow-lg"
                    />

                    <button
                      type="button"
                      aria-label="Next review"
                      onClick={() => {
                        setActiveIndex((activeIndex + 1) % reviews.length);
                      }}
                      className="border-border bg-background/90 text-foreground hover:bg-foreground hover:text-background absolute right-2 z-10 flex h-9 w-9 -skew-x-[12deg] cursor-pointer items-center justify-center border shadow-md transition-colors"
                    >
                      <span className="skew-x-[12deg]">
                        <ChevronRightIcon size={18} />
                      </span>
                    </button>
                  </div>
                </div>
              ) : isLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="bg-background-muted aspect-[9/19] animate-pulse"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {reviews.map((review, idx) => (
                    <button
                      key={review.id}
                      type="button"
                      onClick={() => {
                        setActiveIndex(idx);
                      }}
                      className="group border-border bg-background-muted relative aspect-[9/19] w-full cursor-pointer overflow-hidden border text-left transition-all hover:border-emerald-500/60 hover:shadow-lg"
                    >
                      <img
                        src={review.imageUrl}
                        alt={`Customer WhatsApp review ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/75 via-black/20 to-transparent p-2.5 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-black uppercase">
                          View Chat
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-border bg-background/95 flex items-center justify-between gap-3 border-t px-5 py-3.5 backdrop-blur-md sm:px-6">
              <p className="text-foreground-muted text-[11px] font-medium">
                Verified customer orders • Pan-India tracked delivery
              </p>
              <button
                type="button"
                onClick={onClose}
                className="bg-foreground text-background -skew-x-[12deg] cursor-pointer px-5 py-2 text-xs font-black tracking-wider uppercase transition-opacity hover:opacity-90 active:scale-95"
              >
                <span className="block skew-x-[12deg]">Close &amp; Continue</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
