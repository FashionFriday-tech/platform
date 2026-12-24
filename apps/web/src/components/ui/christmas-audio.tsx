'use client';

import { useEffect, useRef } from 'react';

import { useSnowStore } from '@/store/snow-store';

const AUDIO_SRC = '/audio/christmas.mp3?v=2';
const TARGET_VOLUME = 0.1; // True 10% gain on iOS, Android, and Desktop

/**
 * Gapless, low-volume Christmas background music loop powered by Web Audio API:
 * - AudioBufferSourceNode gives TRUE sample-accurate seamless looping (no MP3 loop gap).
 * - GainNode enforces exact 10% volume even on iOS Safari (where audio.volume is locked to 1.0).
 * - Fetches & decodes once when Snow is enabled; downloads 0 bytes when Snow is off.
 */
export function ChristmasAudio() {
  const enabled = useSnowStore((state) => state.enabled);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const isFetchingRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const getAudioContext = (): AudioContext | null => {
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
        const ctx = new AudioCtx();
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(TARGET_VOLUME, ctx.currentTime);
        gain.connect(ctx.destination);
        ctxRef.current = ctx;
        gainRef.current = gain;
      }
      return ctxRef.current;
    };

    const stopSource = () => {
      if (sourceRef.current) {
        try {
          sourceRef.current.stop();
          sourceRef.current.disconnect();
        } catch {
          // Already stopped
        }
        sourceRef.current = null;
      }
    };

    const loadBuffer = async (ctx: AudioContext): Promise<AudioBuffer | null> => {
      if (bufferRef.current) {
        return bufferRef.current;
      }
      if (isFetchingRef.current) {
        return null;
      }
      isFetchingRef.current = true;
      try {
        const res = await fetch(AUDIO_SRC, { cache: 'force-cache' });
        if (!res.ok) {
          return null;
        }
        const arrayBuf = await res.arrayBuffer();
        if (cancelled) {
          return null;
        }
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        bufferRef.current = decoded;
        return decoded;
      } catch (err) {
        console.warn('[ChristmasAudio] Failed to load/decode audio:', err);
        return null;
      } finally {
        isFetchingRef.current = false;
      }
    };

    const startGaplessLoop = async (): Promise<boolean> => {
      const ctx = getAudioContext();
      const gain = gainRef.current;
      if (!ctx || !gain || !useSnowStore.getState().enabled) {
        return false;
      }

      try {
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        if (ctx.state !== 'running') {
          return false;
        }

        const buffer = await loadBuffer(ctx);
        if (!buffer || cancelled || !useSnowStore.getState().enabled) {
          return false;
        }

        // Already playing cleanly
        if (sourceRef.current) {
          gain.gain.setTargetAtTime(TARGET_VOLUME, ctx.currentTime, 0.08);
          return true;
        }

        // Trim tiny silent padding at the very end if present for a tighter seamless loop
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = 0;
        source.loopEnd = Math.max(0.1, buffer.duration - 0.05);

        gain.gain.setValueAtTime(0.0001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(TARGET_VOLUME, ctx.currentTime + 0.25);

        source.connect(gain);
        source.start(0);
        sourceRef.current = source;
        return true;
      } catch (err) {
        console.warn('[ChristmasAudio] Playback failed:', err);
        return false;
      }
    };

    if (!enabled) {
      const ctx = ctxRef.current;
      const gain = gainRef.current;
      if (ctx && gain && sourceRef.current) {
        const now = ctx.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + 0.18);
        window.setTimeout(() => {
          if (!useSnowStore.getState().enabled) {
            stopSource();
          }
        }, 200);
      } else {
        stopSource();
      }
      return () => {
        cancelled = true;
      };
    }

    // Pre-fetch & decode immediately in the background so first tap starts with 0ms delay
    const initialCtx = getAudioContext();
    if (initialCtx) {
      void loadBuffer(initialCtx);
    }

    // Attempt immediate autoplay
    void startGaplessLoop();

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
      void startGaplessLoop().then((ok) => {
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
      const ctx = ctxRef.current;
      if (!ctx) {
        return;
      }
      if (document.hidden) {
        void ctx.suspend().catch(() => {});
      } else if (useSnowStore.getState().enabled) {
        void ctx.resume().catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      removeUnlockListeners();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [enabled]);

  // Never renders an <audio> element — zero risk of iOS Safari ignoring volume
  return null;
}
