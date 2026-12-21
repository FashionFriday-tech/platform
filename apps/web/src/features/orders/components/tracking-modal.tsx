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
  const [activeSource, setActiveSource] = useState<'official' | 'universal'>('official');
  const [isIframeLoading, setIsIframeLoading] = useState(true);
  const trackingNumber = order.trackingNumber || '';
  const courier = order.courierPartner || 'Courier';
  const activeUrl = activeSource === 'official' ? officialTrackUrl : universalTrackUrl;

  // Automatically copy tracking ID to clipboard on modal open
  useEffect(() => {
    if (isOpen) {
      setActiveSource('official');
      setIsIframeLoading(true);
    }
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

  useEffect(() => {
    setIsIframeLoading(true);
  }, [activeSource]);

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

  const handleOpenExternal = () => {
    handleCopy();
    window.open(activeUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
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
            className="bg-background border-border relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border p-4 shadow-2xl sm:p-6"
          >
            {/* Header */}
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="bg-brand/10 text-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl">
                  <TruckIcon size={20} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-foreground text-base font-black tracking-tight sm:text-lg">
                    Track Your Shipment
                  </h3>
                  <p className="text-foreground-subtle text-xs font-semibold">
                    Order #{order.orderNumber || order.id} • {courier}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="hover:bg-background-muted text-foreground-subtle hover:text-foreground shrink-0 rounded-full p-2 transition-colors"
                aria-label="Close modal"
              >
                <CloseIcon size={20} />
              </button>
            </div>

            {/* Tracking ID & Controls */}
            <div className="bg-background-muted/80 border-border mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="bg-background border-border relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border">
                  <Image
                    src={
                      item.image ||
                      'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-letter-logo.webp'
                    }
                    alt={item.name || ''}
                    fill
                    className="object-cover"
                    sizes="40px"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-foreground truncate font-mono text-sm font-bold tracking-wider">
                      {trackingNumber || 'Pending Assignment'}
                    </span>
                    {copied && (
                      <span className="text-[10px] font-bold text-emerald-500">Copied</span>
                    )}
                  </div>
                  <div className="text-foreground-subtle flex items-center gap-1 text-[11px]">
                    <MapPinIcon size={11} />
                    <span className="truncate">
                      {item.name} • {order.shippingAddress?.city || 'India'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="bg-background hover:bg-background-muted border-border flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors active:scale-95"
                >
                  {copied ? (
                    <>
                      <CheckIcon size={14} className="text-emerald-500" />
                      <span className="text-emerald-500">Copied</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon size={14} className="text-foreground-muted" />
                      <span>Copy ID</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleOpenExternal}
                  className="bg-brand text-brand-foreground flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-opacity hover:opacity-90 active:scale-95"
                >
                  <span>Open in New Tab</span>
                  <ExternalLinkIcon size={13} />
                </button>
              </div>
            </div>

            {/* Source Switcher */}
            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveSource('official');
                }}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeSource === 'official'
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background text-foreground-muted hover:text-foreground'
                }`}
              >
                {courier} Portal
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSource('universal');
                }}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeSource === 'universal'
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-background text-foreground-muted hover:text-foreground'
                }`}
              >
                AfterShip Tracking
                <ChevronRightIcon size={12} className="ml-0.5 inline" />
              </button>
            </div>

            {/* Embedded Tracking Iframe */}
            <div className="border-border bg-background-muted/40 relative h-[55vh] min-h-[340px] w-full overflow-hidden rounded-2xl border">
              {isIframeLoading && (
                <div className="bg-background/80 absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 p-4 text-center">
                  <div className="border-border border-t-foreground h-6 w-6 animate-spin rounded-full border-2" />
                  <p className="text-foreground-muted text-xs font-medium">
                    Loading {activeSource === 'official' ? courier : 'AfterShip'} tracking page...
                  </p>
                </div>
              )}
              <iframe
                key={activeUrl}
                src={activeUrl}
                title={`Track Order ${trackingNumber} on ${activeSource === 'official' ? courier : 'AfterShip'}`}
                onLoad={() => {
                  setIsIframeLoading(false);
                }}
                className="h-full w-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            {/* Fallback notice */}
            <p className="text-foreground-subtle mt-2.5 text-center text-[11px]">
              If the courier blocks embedded viewing or shows a blank box, click{' '}
              <button
                type="button"
                onClick={handleOpenExternal}
                className="text-foreground cursor-pointer font-bold underline underline-offset-2"
              >
                Open in New Tab
              </button>{' '}
              (your tracking ID is already copied).
            </p>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
