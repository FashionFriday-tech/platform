'use client';

import React, { useEffect, useRef, useState } from 'react';

import { useSnowStore } from '@/store/snow-store';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  driftPhase: number;
  driftAmp: number;
  opacity: number;
  kind: 'dot' | 'crystal';
  rotation: number;
  rotationSpeed: number;
}

/**
 * Draws a crisp 6-branch crystalline snowflake matching classic frost geometry.
 */
function drawCrystalFlake(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotation: number,
  opacity: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(255, 255, 255, ${opacity.toFixed(2)})`;
  ctx.lineWidth = Math.max(0.75, size * 0.12);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);

    // Main arm
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size);
    ctx.stroke();

    // Outer chevron branches
    const b1 = size * 0.68;
    const len1 = size * 0.3;
    ctx.beginPath();
    ctx.moveTo(0, -b1);
    ctx.lineTo(-len1 * 0.72, -(b1 + len1 * 0.55));
    ctx.moveTo(0, -b1);
    ctx.lineTo(len1 * 0.72, -(b1 + len1 * 0.55));
    ctx.stroke();

    // Inner chevron branches
    const b2 = size * 0.4;
    const len2 = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(0, -b2);
    ctx.lineTo(-len2 * 0.75, -(b2 + len2 * 0.5));
    ctx.moveTo(0, -b2);
    ctx.lineTo(len2 * 0.75, -(b2 + len2 * 0.5));
    ctx.stroke();
  }

  // Tiny center hex glow
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.8, size * 0.14), 0, Math.PI * 2);
  ctx.fillStyle = `rgba(235, 248, 255, ${Math.min(1, opacity + 0.15).toFixed(2)})`;
  ctx.fill();

  ctx.restore();
}

export function ChristmasSnow() {
  const enabled = useSnowStore((state) => state.enabled);
  const [mounted, setMounted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !enabled) {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let animationFrameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const count = width < 768 ? 42 : 72;

    const createFlake = (randomY: boolean): Snowflake => {
      const depth = Math.random(); // 0 = far, 1 = close
      const isCrystal = Math.random() < 0.2;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -16 - Math.random() * 40,
        radius: isCrystal ? 4.5 + depth * 4.5 : 1.1 + depth * 2.2,
        speedY: 0.28 + depth * 0.72,
        speedX: (Math.random() - 0.5) * 0.14,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: 0.16 + depth * 0.34,
        opacity: isCrystal ? 0.42 + depth * 0.38 : 0.32 + depth * 0.45,
        kind: isCrystal ? 'crystal' : 'dot',
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.008,
      };
    };

    const flakes: Snowflake[] = Array.from({ length: count }, () => createFlake(true));

    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.6667, 2.5);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.driftPhase += 0.006 * dt;
        f.y += f.speedY * dt;
        f.x += (f.speedX + Math.sin(f.driftPhase) * f.driftAmp) * dt;
        f.rotation += f.rotationSpeed * dt;

        if (f.x > width + 20) {
          f.x = -20;
        } else if (f.x < -20) {
          f.x = width + 20;
        }

        if (f.y > height + 20) {
          flakes[i] = createFlake(false);
          continue;
        }

        if (f.kind === 'crystal') {
          drawCrystalFlake(ctx, f.x, f.y, f.radius, f.rotation, f.opacity);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity.toFixed(2)})`;
          ctx.fill();
        }
      }

      animationFrameId = window.requestAnimationFrame(animate);
    };

    animationFrameId = window.requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [mounted, enabled]);

  if (!mounted || !enabled) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9998] h-screen w-screen"
    />
  );
}
