'use client';

import { useEffect, useRef } from 'react';

import { useSnowStore } from '@/store/snow-store';

const AUDIO_SRC = '/audio/christmas.mp3?v=2';
const TARGET_VOLUME = 0.1;

/**
 * Plays the background Christmas music in a seamless infinite loop,
 * tied directly to the Snow On/Off toggle.
 *
 * Uses a Web Audio GainNode so volume reduction actually works on iOS Safari,
 * where HTMLMediaElement.volume is read-only and always locked to 1.0.
 */
export function ChristmasAudio() {
  const enabled = useSnowStore((state) => state.enabled);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceConnectedRef = useRef(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    audio.loop = true;

    const ensureGainNode = () => {
      if (typeof window === 'undefined') {
        return null;
      }
      if (!ctxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          return null;
        }
        ctxRef.current = new AudioCtx();
      }

      const ctx = ctxRef.current;
      if (!sourceConnectedRef.current) {
        try {
          const source = ctx.createMediaElementSource(audio);
          const gain = ctx.createGain();
          gain.gain.setValueAtTime(TARGET_VOLUME, ctx.currentTime);
          source.connect(gain);
          gain.connect(ctx.destination);
          gainRef.current = gain;
          sourceConnectedRef.current = true;
          // Keep element volume at 1.0 and let GainNode control volume on all platforms (including iOS)
          audio.volume = 1;
        } catch {
          // Fallback if element was already connected
          audio.volume = TARGET_VOLUME;
        }
      } else if (gainRef.current) {
        gainRef.current.gain.setValueAtTime(TARGET_VOLUME, ctx.currentTime);
      }

      return ctx;
    };

    const tryPlay = async (): Promise<boolean> => {
      try {
        audio.muted = false;
        const ctx = ensureGainNode();
        if (ctx) {
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          if (gainRef.current) {
            gainRef.current.gain.setValueAtTime(TARGET_VOLUME, ctx.currentTime);
          }
        } else {
          audio.volume = TARGET_VOLUME;
        }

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
