'use client';

import { useEffect, useRef } from 'react';

import {
  type ActiveAffiliatePartner,
  getActiveAffiliateSlug,
  saveActiveAffiliate,
} from '@/features/affiliates/utils/affiliate-storage';
import { autoSyncCustomerPushSubscription } from '@/features/notifications/services/push-sync';
import { fetcher } from '@/lib/api-client';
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
  const clearPromo = useCartStore((state) => state.clearPromo);

  const hasInitializedRef = useRef(false);

  // Capture ?ref=<partner-slug> on any page (e.g. direct shared product links)
  // so the product loads immediately with full OG/Twitter meta tags AND activates 15-day attribution.
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const refSlug = params.get('ref')?.trim().toLowerCase();
    if (!refSlug || !/^[a-z0-9-]+$/.test(refSlug)) {
      return;
    }

    let cancelled = false;
    fetcher<{ valid: boolean; partner: Omit<ActiveAffiliatePartner, 'savedAt'> | null }>(
      `/affiliates/resolve/${encodeURIComponent(refSlug)}`,
    )
      .then((res) => {
        if (cancelled || !res?.valid || !res.partner) {
          return;
        }
        const prevSlug = getActiveAffiliateSlug();
        saveActiveAffiliate(res.partner);
        if (prevSlug !== res.partner.slug) {
          clearPromo();
        }
      })
      .catch(() => {
        // Ignore invalid/unreachable ref slugs
      });

    return () => {
      cancelled = true;
    };
  }, [clearPromo]);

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
