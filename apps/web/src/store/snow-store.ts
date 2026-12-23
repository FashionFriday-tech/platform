'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SnowState {
  enabled: boolean;
  toggle: () => void;
  setEnabled: (enabled: boolean) => void;
}

export const useSnowStore = create<SnowState>()(
  persist(
    (set) => ({
      enabled: true,
      toggle: () => {
        set((state) => ({ enabled: !state.enabled }));
      },
      setEnabled: (enabled: boolean) => {
        set({ enabled });
      },
    }),
    {
      name: 'ff_snow_enabled',
    },
  ),
);
