'use client';

import { useEffect, useRef } from 'react';

import { useSnowStore } from '@/store/snow-store';

const AUDIO_SRC = '/audio/christmas.mp3?v=2';
const TARGET_VOLUME = 0.1;

/**
 * Plays the background Christmas music in a seamless infinite loop,
 * tied directly to the Snow On/Off toggle.
 */
export function ChristmasAudio() {
  const enabled = useSnowStore((state) => state.enabled);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    audio.loop = true;
    audio.volume = TARGET_VOLUME;

    const tryPlay = async (): Promise<boolean> => {
      try {
        audio.muted = false;
        audio.volume = TARGET_VOLUME;
        await audio.play();
        return true;
      } catch (err) {
        console.warn('[ChristmasAudio] Play blocked or failed:', err);
        return false;
      }
    };

    if (!enabled) {
      audio.pause();
      return;
    }

    void tryPlay();

    const removeUnlockListeners = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
    };

    const unlock = () => {
      if (!useSnowStore.getState().enabled) {
        return;
      }
      void tryPlay().then((ok) => {
        if (ok) {
          removeUnlockListeners();
        }
      });
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    const handleVisibility = () => {
      if (document.hidden) {
        audio.pause();
      } else if (useSnowStore.getState().enabled) {
        void tryPlay();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      removeUnlockListeners();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled]);

  return (
    <audio
      ref={audioRef}
      src={enabled ? AUDIO_SRC : undefined}
      loop
      preload="none"
      playsInline
      aria-hidden="true"
      className="hidden"
    />
  );
}
