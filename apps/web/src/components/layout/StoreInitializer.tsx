'use client';

import { useEffect, useRef } from 'react';

import { autoSyncCustomerPushSubscription } from '@/features/notifications/services/push-sync';
import { useAuthStore } from '@/store/auth-store';
import { useCartStore } from '@/store/cart-store';
import { useSettingsStore } from '@/store/settings-store';
import { useWishlistStore } from '@/store/wishlist-store';

export function StoreInitializer() {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const syncSettings = useSettingsStore((state) => state.syncSettings);
  const syncWishlist = useWishlistStore((state) => state.syncWithServer);
  const syncCart = useCartStore((state) => state.syncWithServer);

  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (hasInitializedRef.current) {
      return;
    }

    const runInit = () => {
      if (hasInitializedRef.current) {
        return;
      }
      hasInitializedRef.current = true;
      void refreshUser();
      syncSettings();
      void autoSyncCustomerPushSubscription(useAuthStore.getState().user?.id);
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(runInit, { timeout: 1500 });
      return () => {
        window.cancelIdleCallback(idleId);
      };
    }

    const timer = setTimeout(runInit, 800);
    return () => {
      clearTimeout(timer);
    };
  }, [refreshUser, syncSettings]);

  useEffect(() => {
    if (user?.id) {
      void syncWishlist(true);
      void syncCart(true);
      void autoSyncCustomerPushSubscription(user.id);
    }
  }, [user?.id, syncWishlist, syncCart]);

  return null;
}
