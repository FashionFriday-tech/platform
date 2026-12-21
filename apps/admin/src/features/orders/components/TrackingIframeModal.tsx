'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

import { CloseIcon, CopyIcon, ExternalLinkIcon, TruckIcon } from '@ff/ui';

interface TrackingIframeModalProps {
  isOpen: boolean;
  onClose: () => void;
  trackingUrl: string;
  trackingId?: string;
  courier?: string;
  orderNumber?: string;
}

export function TrackingIframeModal({
  isOpen,
  onClose,
  trackingUrl,
  trackingId,
  courier,
  orderNumber,
}: TrackingIframeModalProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsLoading(true);
      setCopied(false);
    }
  }, [isOpen, trackingUrl]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') {
    return null;
  }

  const handleCopy = () => {
    if (!trackingId) {
      return;
    }
    void navigator.clipboard.writeText(trackingId).then(() => {
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
        }}
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl dark:border-white/10 dark:bg-[#111111]"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 px-4 py-3 sm:px-6 dark:border-white/10">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <TruckIcon className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-sm font-bold text-black sm:text-base dark:text-white">
                Live Shipment Tracking{orderNumber ? ` • #${orderNumber}` : ''}
              </h3>
              <p className="truncate text-xs text-black/50 dark:text-white/50">
                {courier || 'Courier'}
                {trackingId ? ` • AWB: ${trackingId}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {trackingId && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-black/10 bg-black/5 px-3 py-1.5 text-xs font-semibold text-black transition-colors hover:bg-black/10 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
              >
                <CopyIcon className="h-3.5 w-3.5" />
                <span>{copied ? 'Copied!' : 'Copy ID'}</span>
              </button>
            )}
            <a
              href={trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500"
            >
              <span>Open in Tab</span>
              <ExternalLinkIcon className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close tracking modal"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-black/10 text-black/60 transition-colors hover:bg-black/5 hover:text-black dark:border-white/10 dark:text-white/60 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Iframe Container */}
        <div className="relative h-[68vh] min-h-[380px] w-full bg-zinc-50 dark:bg-zinc-900">
          {isLoading && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white/85 text-center dark:bg-[#111111]/85">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-black/15 border-t-blue-600 dark:border-white/15 dark:border-t-blue-400" />
              <p className="text-xs font-medium text-black/60 dark:text-white/60">
                Loading tracking website...
              </p>
            </div>
          )}
          <iframe
            key={trackingUrl}
            src={trackingUrl}
            title={`Track ${trackingId || orderNumber || 'Shipment'}`}
            onLoad={() => {
              setIsLoading(false);
            }}
            className="h-full w-full border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/10 px-4 py-2.5 text-[11px] text-black/50 sm:px-6 dark:border-white/10 dark:text-white/50">
          <span>
            If the tracking site blocks embedded view or appears blank, use{' '}
            <strong className="text-black dark:text-white">Open in Tab</strong>.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-black px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
