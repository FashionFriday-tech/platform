import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  deleteAccountAction,
  getMeAction,
  logoutAction,
  updateProfileAction,
} from '@/features/auth/services/auth.actions';
import { api } from '@/lib/api-client';

import { useCartStore } from './cart-store';
import { useWishlistStore } from './wishlist-store';

export interface User {
  id: string;
  phone: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
  loyaltyPoints?: number;
  accountStatus?: string;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  createdAt?: string;
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (userData: User) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (
    data: Partial<{ name: string; email: string; phone: string; avatarUrl: string }>,
  ) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      loading: true,

      refreshUser: async () => {
        try {
          const hasLocalToken =
            typeof window !== 'undefined' &&
            Boolean(localStorage.getItem('accessToken') || localStorage.getItem('refreshToken'));

          if (hasLocalToken) {
            const data = await api.get<User>('/auth/me');
            if (data) {
              set({ user: data });
            }
            return;
          }

          const data = await getMeAction();
          if (data) {
            set({ user: data });
          } else {
            set({ user: null });
          }
        } catch (error) {
          if (typeof window !== 'undefined') {
            const hasLocalToken = Boolean(
              localStorage.getItem('accessToken') || localStorage.getItem('refreshToken'),
            );
            if (!hasLocalToken) {
              set({ user: null });
            }
          }
          if (process.env.NODE_ENV === 'development') {
            console.warn('Failed to fetch user:', error);
          }
        } finally {
          set({ loading: false });
        }
      },

      login: (userData: User) => {
        set({ user: userData, loading: false });
      },

      logout: async () => {
        try {
          await logoutAction();
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
          }
          set({ user: null });
          await useCartStore.getState().clearCart();
          useWishlistStore.getState().clearWishlist();
        }
      },

      updateProfile: async (data) => {
        try {
          const updatedUser = await updateProfileAction(data);
          if (updatedUser) {
            set({ user: updatedUser });
          }
        } catch (error) {
          console.error('Failed to update profile:', error);
          throw error;
        }
      },

      deleteAccount: async () => {
        try {
          await deleteAccountAction();
          set({ user: null });
        } catch (error) {
          console.error('API account deletion failed:', error);
          throw error;
        }
      },
    }),
    {
      name: 'ff-auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user }),
    },
  ),
);
