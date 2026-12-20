'use client';

import React, { useState } from 'react';

import { PackageIcon, SearchIcon } from '@ff/ui';

import { type FrontendOrderStatus, useOrders } from '../hooks/use-orders';
import { type Order } from '../types';
import { OrderCard } from './order-card';
import { TabButton } from './tab-button';

export function OrdersPage() {
  const { activeTab, setActiveTab, flattenedOrders, getCount } = useOrders();
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackingLoading, setTrackingLoading] = useState(false);

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError(null);
    setTrackedOrder(null);

    if (!orderNumber.trim() || phone.replace(/\D/g, '').length < 10) {
      setTrackError('Enter your Order ID and 10-digit phone number.');
      return;
    }

    setTrackingLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
      const res = await fetch(`${apiUrl}/orders/track`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderNumber: orderNumber.trim(), phone: phone.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTrackError(data?.message || 'Order not found. Check your Order ID and phone number.');
        return;
      }
      setTrackedOrder(data as Order);
    } catch {
      setTrackError('Unable to reach tracking service. Please try again.');
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="bg-background text-foreground selection:bg-brand selection:text-brand-foreground min-h-screen pb-16">
      <header className="bg-background/80 border-border sticky top-0 z-40 border-b backdrop-blur-md lg:top-6">
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-4">
          <h1 className="mb-6 text-center text-xl font-black tracking-widest uppercase sm:text-left">
            My Orders
          </h1>

          <div className="bg-background-muted no-scrollbar flex items-center gap-1 overflow-x-auto rounded-3xl p-1.5 shadow-inner">
            {(['shipping', 'delivered', 'canceled'] as const).map((tab) => (
              <TabButton
                key={tab}
                isActive={activeTab === tab}
                label={
                  tab === 'shipping' ? 'Shipping' : tab === 'delivered' ? 'Delivered' : 'Cancelled'
                }
                count={getCount(tab as FrontendOrderStatus)}
                onClick={() => {
                  setActiveTab(tab);
                }}
              />
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 lg:pt-12">
        {/* Guest Order Tracking */}
        <section className="border-border bg-background-elevated mb-8 rounded-3xl border p-4 sm:p-6">
          <div className="mb-3 flex items-center gap-2">
            <SearchIcon size={16} className="text-foreground-muted" />
            <h2 className="text-xs font-black tracking-widest uppercase">
              Track Order Without Signing In
            </h2>
          </div>
          <form onSubmit={handleTrackOrder} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => {
                setOrderNumber(e.target.value);
              }}
              placeholder="Order ID (e.g. ORD-123456)"
              aria-label="Order ID"
              className="border-border bg-background text-foreground placeholder:text-foreground-subtle rounded-xl border px-3.5 py-2.5 text-xs font-medium outline-none focus:border-zinc-500"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
              }}
              placeholder="10-digit Phone Number"
              aria-label="Phone Number"
              className="border-border bg-background text-foreground placeholder:text-foreground-subtle rounded-xl border px-3.5 py-2.5 text-xs font-medium outline-none focus:border-zinc-500"
            />
            <button
              type="submit"
              disabled={trackingLoading}
              className="bg-foreground text-background cursor-pointer rounded-xl px-5 py-2.5 text-xs font-black tracking-wider uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {trackingLoading ? 'Tracking...' : 'Track Order'}
            </button>
          </form>

          {trackError && (
            <p className="mt-3 text-xs font-medium text-red-500" role="alert">
              {trackError}
            </p>
          )}

          {trackedOrder && (
            <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {(trackedOrder.items || []).map((item) => (
                <OrderCard
                  key={`tracked-${trackedOrder.id}-${item.id}`}
                  order={trackedOrder}
                  item={item}
                />
              ))}
            </div>
          )}
        </section>

        {flattenedOrders.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {flattenedOrders.map((shipment) => (
              <OrderCard
                key={shipment.uniqueShipmentId}
                order={shipment}
                item={shipment.displayItem}
              />
            ))}
          </div>
        ) : (
          <div className="bg-background-elevated border-border rounded-4xl border border-dashed py-20 text-center opacity-60">
            <PackageIcon className="text-foreground-subtle mx-auto mb-4" size={40} />
            <p className="font-bold">
              No{' '}
              {activeTab === 'delivered'
                ? 'delivered'
                : activeTab === 'shipping'
                  ? 'active shipping'
                  : 'cancelled'}{' '}
              shipments
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
