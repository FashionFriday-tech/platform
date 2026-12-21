'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';

import {
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  ExternalLinkIcon,
  MapPinIcon,
  TruckIcon,
} from '@ff/ui';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';

import { type Order, type OrderItem } from '../types';

interface TrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
  item: OrderItem;
  officialTrackUrl: string;
  universalTrackUrl: string;
}

export function TrackingModal({
  isOpen,
  onClose,
  order,
  item,
  officialTrackUrl,
  universalTrackUrl,
}: TrackingModalProps) {
  const [copied, setCopied] = useState(false);
  const trackingNumber = order.trackingNumber || '';
  const courier = order.courierPartner || 'Courier';

  // Lock background page scroll (works on desktop Lenis, iPad/iOS Safari, and Android)
  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') {
      return;
    }

    const scrollY = window.scrollY;
    const lenis = (window as unknown as { lenis?: { stop?: () => void; start?: () => void } })
      .lenis;
    lenis?.stop?.();

    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyWidth = document.body.style.width;
    const prevHtmlOverflow = document.documentElement.style.overflow;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = '100%';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
      lenis?.start?.();
    };
  }, [isOpen]);

  // Automatically copy tracking ID to clipboard on modal open
  useEffect(() => {
    if (isOpen && trackingNumber) {
      void navigator.clipboard
        .writeText(trackingNumber)
        .then(() => {
          setCopied(true);
          toast.success('Tracking ID Copied!', {
            description: `AWB ${trackingNumber} is ready to paste.`,
          });
        })
        .catch(() => {
          // Fallback if clipboard permission is denied
        });
    } else {
      setCopied(false);
    }
  }, [isOpen, trackingNumber]);

  const handleCopy = () => {
    if (!trackingNumber) {
      return;
    }
    void navigator.clipboard.writeText(trackingNumber).then(() => {
      setCopied(true);
      toast.success('Copied to clipboard!', {
        description: `AWB ${trackingNumber} copied.`,
      });
      setTimeout(() => {
        setCopied(false);
      }, 2500);
    });
  };

  const handleOpenOfficial = () => {
    handleCopy();
    window.open(officialTrackUrl, '_blank', 'noopener,noreferrer');
  };

  const handleOpenUniversal = () => {
    handleCopy();
    window.open(universalTrackUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex touch-none items-center justify-center overscroll-contain p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="bg-background/80 fixed inset-0 backdrop-blur-md"
          />

          {/* Dialog Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="bg-background border-border relative z-10 max-h-[90vh] w-full max-w-lg touch-auto overflow-y-auto overscroll-contain border p-6 shadow-2xl sm:p-8"
          >
            {/* Header */}
            <div className="mb-6 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-brand/10 text-brand flex h-11 w-11 items-center justify-center">
                  <TruckIcon size={22} />
                </div>
                <div>
                  <h3 className="text-foreground text-lg font-black tracking-tight uppercase">
                    Track Your Shipment
                  </h3>
                  <p className="text-foreground-subtle text-xs font-semibold">
                    Order #{order.orderNumber || order.id}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="border-border hover:bg-background-muted text-foreground-subtle hover:text-foreground flex h-9 w-9 -skew-x-[12deg] cursor-pointer items-center justify-center border transition-colors"
                aria-label="Close modal"
              >
                <span className="skew-x-[12deg]">
                  <CloseIcon size={18} />
                </span>
              </button>
            </div>

            {/* Tracking ID & Auto-Copy Box */}
            <div className="bg-background-muted/80 border-border mb-5 border p-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-brand text-[11px] font-black tracking-widest uppercase">
                  {courier}
                </span>
                {copied && (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-500">
                    <CheckIcon size={14} /> Auto-Copied!
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-foreground font-mono text-base font-bold tracking-wider sm:text-lg">
                  {trackingNumber || 'Pending Assignment'}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="bg-background hover:bg-background-muted border-border flex -skew-x-[12deg] cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-colors active:scale-95"
                >
                  <span className="flex skew-x-[12deg] items-center gap-1.5">
                    {copied ? (
                      <>
                        <CheckIcon size={14} className="text-emerald-500" />
                        <span className="text-emerald-500">Copied</span>
                      </>
                    ) : (
                      <>
                        <CopyIcon size={14} className="text-foreground-muted" />
                        <span>Copy</span>
                      </>
                    )}
                  </span>
                </button>
              </div>
            </div>

            {/* Helpful Notice */}
            <div className="bg-brand/5 border-brand/20 text-foreground-muted mb-5 border p-3 text-xs leading-relaxed">
              <p>
                <strong>Tracking ID copied!</strong> Courier portals block embedded popups for
                security, so tap below to view live tracking on the carrier site.
              </p>
            </div>

            {/* Product Summary */}
            <div className="border-border/60 mb-6 flex items-center gap-3 border p-3">
              <div className="bg-background-muted relative h-16 w-14 shrink-0 overflow-hidden">
                <Image
                  src={
                    item.image ||
                    'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-letter-logo.webp'
                  }
                  alt={item.name || ''}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-foreground truncate text-xs font-bold">{item.name}</p>
                <p className="text-foreground-subtle text-[11px]">
                  Size {item.size} • Qty {item.quantity}
                </p>
                <div className="text-foreground-subtle mt-1 flex items-center gap-1 text-[11px]">
                  <MapPinIcon size={12} />
                  <span>Destination: {order.shippingAddress?.city || 'India'}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleOpenOfficial}
                className="bg-foreground text-background flex w-full -skew-x-[12deg] cursor-pointer items-center justify-center gap-2 py-3 text-xs font-black tracking-widest uppercase shadow-lg transition-opacity hover:opacity-90 active:scale-[0.98]"
              >
                <span className="flex skew-x-[12deg] items-center gap-2">
                  <span>Open {courier} Tracking Portal</span>
                  <ExternalLinkIcon size={15} />
                </span>
              </button>

              <button
                type="button"
                onClick={handleOpenUniversal}
                className="bg-background-muted hover:bg-background-muted/80 border-border text-foreground flex w-full -skew-x-[12deg] cursor-pointer items-center justify-center gap-2 border py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
              >
                <span className="flex skew-x-[12deg] items-center gap-1.5">
                  <span>Direct Pre-filled Tracking (AfterShip)</span>
                  <ChevronRightIcon size={14} />
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
