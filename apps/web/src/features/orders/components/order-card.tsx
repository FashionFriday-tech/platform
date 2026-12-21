import React from 'react';
import Image from 'next/image';

import {
  CalendarIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  CopyIcon,
  MapPinIcon,
  PackageIcon,
  RefreshCcwIcon,
  TruckIcon,
} from '@ff/ui';
import { toast } from 'sonner';

import { type Order, type OrderItem } from '../types';
import { RefundTimelineModal } from './refund-timeline-modal';
import { StatusBadge } from './status-badge';
import { TrackingModal } from './tracking-modal';

interface OrderCardProps {
  order: Order;
  item: OrderItem;
}

function getOfficialCourierUrl(courier: string, trackingId: string): string {
  const cleanId = encodeURIComponent(trackingId.trim());
  const cleanCourier = (courier || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  if (cleanCourier.includes('delhivery')) {
    return 'https://www.delhivery.com/tracking';
  }
  if (cleanCourier.includes('bluedart')) {
    return `https://www.bluedart.com/tracking?handler=tnt&action=custTrack&numbers=${cleanId}`;
  }
  if (cleanCourier.includes('dtdc')) {
    return `https://www.dtdc.com/track-your-shipment/m`;
  }
  if (cleanCourier.includes('xpressbees') || cleanCourier.includes('xpress')) {
    return `https://www.xpressbees.com/shipment/tracking?awb=${cleanId}`;
  }
  if (cleanCourier.includes('shadowfax')) {
    return `https://tracker.shadowfax.in/#/track?awb=${cleanId}`;
  }
  if (cleanCourier.includes('ekart')) {
    return `https://ekartlogistics.com/shipmenttrack/${cleanId}`;
  }
  if (cleanCourier.includes('ecomexpress') || cleanCourier.includes('ecom')) {
    return `https://ecomexpress.in/tracking/?awb=${cleanId}`;
  }
  if (
    cleanCourier.includes('indiapost') ||
    cleanCourier.includes('speedpost') ||
    cleanCourier.includes('post')
  ) {
    return `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx`;
  }
  if (cleanCourier.includes('shiprocket')) {
    return `https://shiprocket.co/tracking/${cleanId}`;
  }
  if (cleanCourier.includes('tpc') || cleanCourier.includes('professional')) {
    return `https://www.tpcindia.com/track.aspx`;
  }
  if (cleanCourier.includes('amazon') || cleanCourier.includes('ats')) {
    return `https://track.amazon.in/tracking/${cleanId}`;
  }

  return `https://www.google.com/search?q=${encodeURIComponent((courier || 'Courier') + ' tracking')}`;
}

function getUniversalTrackingUrl(trackingId: string): string {
  const cleanId = encodeURIComponent(trackingId.trim());
  return `https://www.aftership.com/track/${cleanId}`;
}

export function OrderCard({ order, item }: OrderCardProps) {
  const [isTrackingModalOpen, setIsTrackingModalOpen] = React.useState(false);
  const [isRefundModalOpen, setIsRefundModalOpen] = React.useState(false);

  const hasTracking = Boolean(order.trackingNumber);
  const officialTrackUrl = hasTracking
    ? getOfficialCourierUrl(order.courierPartner || '', order.trackingNumber || '')
    : '';
  const universalTrackUrl = hasTracking ? getUniversalTrackingUrl(order.trackingNumber || '') : '';

  const normalizedStatus = (order.status || '').toUpperCase();
  const normalizedPaymentStatus = (order.paymentStatus || '').toUpperCase();
  const isRefunded =
    ['REFUNDED', 'PARTIALLY_REFUNDED', 'REFUND_PENDING'].includes(normalizedPaymentStatus) ||
    Number(order.refundedAmount || 0) > 0;
  const isShipped = normalizedStatus === 'SHIPPED';
  const isDelivered = normalizedStatus === 'DELIVERED';
  const isCancelled = normalizedStatus === 'CANCELLED' || normalizedStatus === 'CANCELED';
  const isProcessing = normalizedStatus === 'PROCESSING';
  const isConfirmed = normalizedStatus === 'CONFIRMED';
  const isPending = normalizedStatus === 'PENDING' || !normalizedStatus;

  const handleOpenTracking = () => {
    if (hasTracking) {
      setIsTrackingModalOpen(true);
    } else {
      toast.info('Shipment In Transit', {
        description: order.courierPartner
          ? `Dispatched via ${order.courierPartner}. Tracking ID will be updated shortly.`
          : 'Your order is on the way! Detailed tracking will update soon.',
      });
    }
  };

  const renderCrossedAction = ({
    label,
    icon,
    onClick,
    containerClass,
    frameClass,
    accentClass,
  }: {
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    containerClass: string;
    frameClass: string;
    accentClass: string;
  }) => (
    <div className="group relative inline-flex shrink-0">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 ${frameClass}`}
      />
      <button
        type="button"
        onClick={onClick}
        className={`relative z-10 inline-flex -skew-x-[12deg] cursor-pointer items-stretch overflow-hidden border shadow-md transition-all active:scale-95 ${containerClass}`}
      >
        <span className="flex skew-x-[12deg] items-center gap-1.5 px-4 py-2 text-xs font-black tracking-widest whitespace-nowrap uppercase">
          {icon}
          <span>{label}</span>
        </span>
        <span
          className={`flex shrink-0 items-center justify-center self-stretch px-2.5 transition-colors ${accentClass}`}
        >
          <span className="skew-x-[12deg]">
            <ChevronRightIcon size={14} />
          </span>
        </span>
      </button>
    </div>
  );

  const renderActionButton = () => {
    // 1. Shipped -> Show "Track" button
    if (isShipped) {
      return renderCrossedAction({
        label: 'Track',
        icon: <TruckIcon size={14} />,
        onClick: handleOpenTracking,
        containerClass:
          'border-zinc-800 bg-black text-white hover:border-zinc-600 dark:border-zinc-300 dark:bg-white dark:text-black',
        frameClass: 'border-black/80 dark:border-white/80',
        accentClass:
          'bg-white text-black group-hover:bg-zinc-200 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800',
      });
    }

    // 2. Delivered -> Show "Delivered" button
    if (isDelivered) {
      return renderCrossedAction({
        label: 'Delivered',
        icon: <CheckCircleIcon size={14} />,
        onClick: () => {
          if (hasTracking) {
            setIsTrackingModalOpen(true);
          } else {
            toast.success('Package Delivered', {
              description:
                'Your order has been delivered successfully to your destination address.',
            });
          }
        },
        containerClass:
          'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 hover:border-emerald-500 dark:text-emerald-400',
        frameClass: 'border-emerald-500/50',
        accentClass: 'bg-emerald-500 text-white group-hover:bg-emerald-600',
      });
    }

    // 3. Processing -> Show "Processing" button
    if (isProcessing) {
      return renderCrossedAction({
        label: 'Processing',
        icon: <ClockIcon size={14} />,
        onClick: () => {
          toast.info('Order Processing', {
            description: 'Your package is being prepared and packed at the warehouse.',
          });
        },
        containerClass:
          'border-purple-500/40 bg-purple-500/10 text-purple-600 hover:border-purple-500 dark:text-purple-400',
        frameClass: 'border-purple-500/50',
        accentClass: 'bg-purple-500 text-white group-hover:bg-purple-600',
      });
    }

    // 4. Confirmed -> Show "Confirmed" button
    if (isConfirmed) {
      return renderCrossedAction({
        label: 'Confirmed',
        icon: <CheckCircleIcon size={14} />,
        onClick: () => {
          toast.info('Order Confirmed', {
            description:
              'Your order has been confirmed with the seller and will be dispatched soon.',
          });
        },
        containerClass:
          'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 hover:border-emerald-500 dark:text-emerald-400',
        frameClass: 'border-emerald-500/50',
        accentClass: 'bg-emerald-500 text-white group-hover:bg-emerald-600',
      });
    }

    // 5. Order Placed (Pending) -> Show "Order Placed" button
    if (isPending) {
      return renderCrossedAction({
        label: 'Order Placed',
        icon: <PackageIcon size={14} />,
        onClick: () => {
          toast.info('Order Placed', {
            description: 'Your order has been received and is being verified.',
          });
        },
        containerClass:
          'border-amber-500/40 bg-amber-500/10 text-amber-600 hover:border-amber-500 dark:text-amber-400',
        frameClass: 'border-amber-500/50',
        accentClass: 'bg-amber-500 text-white group-hover:bg-amber-600',
      });
    }

    // 6. Refunded / Refund in progress -> Show "Refund Timeline" button
    if (isRefunded) {
      return renderCrossedAction({
        label: 'Refund Timeline',
        icon: <RefreshCcwIcon size={13} />,
        onClick: () => {
          setIsRefundModalOpen(true);
        },
        containerClass:
          'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 hover:border-emerald-500 dark:text-emerald-400',
        frameClass: 'border-emerald-500/50',
        accentClass: 'bg-emerald-500 text-white group-hover:bg-emerald-600',
      });
    }

    // 7. Cancelled
    if (isCancelled) {
      return renderCrossedAction({
        label: 'Cancelled',
        icon: <CloseIcon size={14} />,
        onClick: () => {
          toast.error('Order Cancelled', {
            description: 'This order was cancelled.',
          });
        },
        containerClass: 'border-destructive/40 bg-destructive/10 text-destructive',
        frameClass: 'border-destructive/50',
        accentClass: 'bg-destructive text-white',
      });
    }

    // Fallback: Returned / Refunded / Other
    return renderCrossedAction({
      label: order.status || 'Order Placed',
      icon: <PackageIcon size={14} />,
      onClick: () => {
        toast.info('Order Status', {
          description: `Current order status: ${order.status}`,
        });
      },
      containerClass: 'border-border bg-background-muted text-foreground-muted',
      frameClass: 'border-border',
      accentClass: 'bg-foreground text-background',
    });
  };

  return (
    <article className="bg-background-elevated border-border flex h-full flex-col rounded-4xl border p-5 shadow-sm sm:p-7">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-foreground-subtle text-[10px] font-black tracking-[0.2em] uppercase">
            ID: {order.orderNumber || order.id}
          </p>
          <div className="text-foreground-muted flex items-center gap-2">
            <CalendarIcon size={14} />
            <span className="text-xs font-bold">
              {new Date(order.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isRefunded && (
            <button
              type="button"
              onClick={() => {
                setIsRefundModalOpen(true);
              }}
              className="flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
            >
              <RefreshCcwIcon size={11} />
              <span>Refund Details</span>
            </button>
          )}
          <StatusBadge status={order.status.toLowerCase()} label={order.status} />
        </div>
      </div>

      {/* Refund Banner */}
      {isRefunded && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 sm:p-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <RefreshCcwIcon size={15} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-black tracking-tight text-emerald-700 dark:text-emerald-400">
                Refund Initiated • ₹{Number(order.refundedAmount || order.finalAmount).toFixed(2)}
              </p>
              <p className="text-foreground-muted truncate text-[11px] font-medium">
                {order.paymentStatus === 'REFUNDED'
                  ? 'Processed to original source account'
                  : 'In transit with banking network'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsRefundModalOpen(true);
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 active:scale-95 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
          >
            <span>Track Refund</span>
            <ChevronRightIcon size={13} />
          </button>
        </div>
      )}

      {/* Tracking Visualization */}
      <div className="bg-background-muted relative mb-6 overflow-hidden rounded-3xl p-4">
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                isShipped || isDelivered
                  ? 'bg-brand text-brand-foreground border-brand'
                  : 'bg-background border-border text-brand'
              }`}
            >
              <TruckIcon size={16} />
            </div>
            <div className="xs:block hidden">
              <p className="text-foreground-subtle text-[9px] font-bold uppercase">Origin</p>
              <p className="max-w-20 truncate text-xs font-bold">Warehouse</p>
            </div>
          </div>

          <div
            className={`mx-4 h-px flex-1 border-t-2 transition-colors ${
              isDelivered
                ? 'border-solid border-emerald-500/60'
                : isShipped
                  ? 'border-brand border-dashed'
                  : 'border-border border-dashed'
            }`}
          />

          <div className="flex items-center gap-3 text-right">
            <div className="xs:block hidden">
              <p className="text-foreground-subtle text-[9px] font-bold uppercase">Destination</p>
              <p className="max-w-20 truncate text-xs font-bold">
                {order.shippingAddress?.city || 'N/A'}
              </p>
            </div>
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                isDelivered
                  ? 'border-emerald-500 bg-emerald-500 text-white'
                  : 'bg-background border-border text-foreground-muted'
              }`}
            >
              {isDelivered ? <CheckCircleIcon size={16} /> : <MapPinIcon size={16} />}
            </div>
          </div>
        </div>

        {hasTracking && (
          <div className="border-border/50 text-foreground-muted mt-3 flex items-center justify-between border-t pt-2 text-[10px] font-bold">
            <span className="text-brand font-black tracking-wider uppercase">
              {order.courierPartner || 'Courier'}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (order.trackingNumber) {
                  void navigator.clipboard.writeText(order.trackingNumber);
                  toast.success('Tracking ID Copied', {
                    description: `AWB ${order.trackingNumber} copied to clipboard.`,
                  });
                }
              }}
              title="Click to copy tracking number"
              className="hover:text-foreground group flex cursor-pointer items-center gap-1.5 font-mono transition-colors"
            >
              <span>{order.trackingNumber}</span>
              <CopyIcon size={12} className="opacity-60 group-hover:opacity-100" />
            </button>
          </div>
        )}
      </div>

      {/* Single Product Showcase */}
      <div className="mb-6 flex-1">
        <p className="text-foreground-subtle mb-3 ml-1 text-[10px] font-bold uppercase">
          Package Content
        </p>
        <div className="bg-background-muted/50 border-border/40 flex items-center gap-4 rounded-2xl border p-3">
          <div className="bg-background border-border relative h-24 w-20 shrink-0 overflow-hidden rounded-lg border">
            <Image
              src={
                item.image ||
                'https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-letter-logo.webp'
              }
              alt={item.name || ''}
              fill
              className="object-cover"
              sizes="80px"
            />
          </div>
          <div className="min-w-0">
            <h4 className="text-foreground truncate text-sm font-bold">{item.name}</h4>
            <p className="text-foreground-subtle mt-1 text-xs">
              Size {item.size} • Qty {item.quantity}
            </p>
            <p className="text-brand mt-2 text-sm font-black">₹{item.price.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-border mt-auto flex items-center justify-between border-t pt-5">
        <div>
          <p className="text-foreground-subtle text-[10px] font-bold uppercase">Shipment Total</p>
          <p className="text-xl font-black">₹{(item.price * item.quantity).toLocaleString()}</p>
        </div>
        {renderActionButton()}
      </div>

      {/* Tracking Modal */}
      {hasTracking && (
        <TrackingModal
          isOpen={isTrackingModalOpen}
          onClose={() => {
            setIsTrackingModalOpen(false);
          }}
          order={order}
          item={item}
          officialTrackUrl={officialTrackUrl}
          universalTrackUrl={universalTrackUrl}
        />
      )}

      {/* Refund Timeline Modal */}
      {isRefunded && (
        <RefundTimelineModal
          isOpen={isRefundModalOpen}
          onClose={() => {
            setIsRefundModalOpen(false);
          }}
          order={order}
        />
      )}
    </article>
  );
}
