'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

import { CheckIcon, RefreshCcwIcon, SparklesIcon, UploadIcon } from '@ff/ui';
import { toast } from 'sonner';

import { DemoHeaderPreview } from './demo-header-preview';

interface AffiliateLogoEditorProps {
  displayName: string;
  slug: string;
  uploadedUrl: string;
  onUploaded: (url: string) => void;
}

const CANVAS_W = 540;
const CANVAS_H = 180; // 3:1 header logo ratio
const SNAP_THRESHOLD = 10; // Magnetic center snap distance in canvas px

/**
 * Edge-connected flood-fill background remover.
 * Runs directly on the SOURCE image (not the padded canvas) so corners
 * actually contain the real image background color. Includes soft edge feathering.
 */
function buildBgRemovedCanvas(img: HTMLImageElement, tolerance: number): HTMLCanvasElement {
  const maxDim = 900;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) {
    return off;
  }

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const { data } = imageData;

  // Sample border pixels (prefer corners, fallback to all opaque border pixels)
  const samples: [number, number, number][] = [];
  const samplePixel = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] > 20) {
      samples.push([data[idx], data[idx + 1], data[idx + 2]]);
    }
  };

  samplePixel(0, 0);
  samplePixel(w - 1, 0);
  samplePixel(0, h - 1);
  samplePixel(w - 1, h - 1);

  if (samples.length === 0) {
    const stepX = Math.max(1, Math.floor(w / 24));
    for (let x = 0; x < w; x += stepX) {
      samplePixel(x, 0);
      samplePixel(x, h - 1);
    }
  }
  if (samples.length === 0) {
    return off;
  }

  const tr = samples.reduce((s, p) => s + p[0], 0) / samples.length;
  const tg = samples.reduce((s, p) => s + p[1], 0) / samples.length;
  const tb = samples.reduce((s, p) => s + p[2], 0) / samples.length;

  const hardDist = tolerance * Math.sqrt(3);
  const softDist = (tolerance + 16) * Math.sqrt(3);

  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const colorDist = (i: number) => {
    const idx = i * 4;
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const enqueue = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) {
      return;
    }
    const i = y * w + x;
    if (visited[i]) {
      return;
    }
    const idx = i * 4;
    if (data[idx + 3] === 0) {
      visited[i] = 1;
      queue[tail++] = i;
      return;
    }
    const dist = colorDist(i);
    if (dist <= hardDist) {
      visited[i] = 1;
      queue[tail++] = i;
    } else if (dist <= softDist) {
      // Soft feather at the boundary to avoid jagged halos
      const alphaFactor = (dist - hardDist) / (softDist - hardDist);
      data[idx + 3] = Math.round(data[idx + 3] * alphaFactor);
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x, 0);
    enqueue(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    enqueue(0, y);
    enqueue(w - 1, y);
  }

  while (head < tail) {
    const i = queue[head++];
    data[i * 4 + 3] = 0;
    const x = i % w;
    const y = (i - x) / w;
    enqueue(x + 1, y);
    enqueue(x - 1, y);
    enqueue(x, y + 1);
    enqueue(x, y - 1);
  }

  ctx.putImageData(imageData, 0, 0);
  return off;
}

export function AffiliateLogoEditor({
  displayName,
  slug,
  uploadedUrl,
  onUploaded,
}: AffiliateLogoEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);
  const processedSourceRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ dragging: boolean; x: number; y: number; ox: number; oy: number }>({
    dragging: false,
    x: 0,
    y: 0,
    ox: 0,
    oy: 0,
  });

  const [hasImage, setHasImage] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [snappedX, setSnappedX] = useState(true);
  const [snappedY, setSnappedY] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [removeBg, setRemoveBg] = useState(false);
  const [tolerance, setTolerance] = useState(38);
  const [darkPreview, setDarkPreview] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');

  // Rebuild background-removed source image whenever toggle/tolerance changes
  useEffect(() => {
    const img = sourceImgRef.current;
    if (!img || !hasImage) {
      processedSourceRef.current = null;
      return;
    }
    processedSourceRef.current = removeBg ? buildBgRemovedCanvas(img, tolerance) : null;
  }, [hasImage, removeBg, tolerance]);

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = sourceImgRef.current;
    if (!canvas || !img) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const drawSource = processedSourceRef.current || img;
    const srcW = drawSource.width;
    const srcH = drawSource.height;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    const baseScale = Math.min((CANVAS_W * 0.88) / srcW, (CANVAS_H * 0.88) / srcH);
    const drawW = srcW * baseScale * zoom;
    const drawH = srcH * baseScale * zoom;
    const dx = (CANVAS_W - drawW) / 2 + offsetX;
    const dy = (CANVAS_H - drawH) / 2 + offsetY;

    ctx.drawImage(drawSource, dx, dy, drawW, drawH);
    setPreviewDataUrl(canvas.toDataURL('image/png'));
  }, [offsetX, offsetY, removeBg, tolerance, zoom]);

  useEffect(() => {
    if (hasImage) {
      renderCanvas();
    }
  }, [hasImage, renderCanvas]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Please choose a PNG, JPG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo must be under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        sourceImgRef.current = img;
        processedSourceRef.current = null;
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
        setSnappedX(true);
        setSnappedY(true);
        setRemoveBg(false);
        setHasImage(true);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setSnappedX(true);
    setSnappedY(true);
    setRemoveBg(false);
    setTolerance(38);
  };

  const handleUploadToR2 = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasImage) {
      toast.error('Select a logo image first.');
      return;
    }

    setUploading(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/png', 1);
      });
      if (!blob) {
        throw new Error('Could not export edited logo.');
      }

      const formData = new FormData();
      formData.append('file', blob, `${slug || 'partner'}-logo.png`);
      if (slug) {
        formData.append('slug', slug);
      }

      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3002';
      const token =
        typeof window !== 'undefined' ? window.localStorage.getItem('accessToken') : null;
      const res = await fetch(`${API_URL}/affiliates/upload-logo`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: 'include',
        body: formData,
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody?.message || 'Logo upload failed.');
      }

      const data = (await res.json()) as { url: string };
      onUploaded(data.url);
      toast.success('Logo optimized & uploaded to Cloudflare!');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to upload logo.');
    } finally {
      setUploading(false);
    }
  };

  // Pointer Events with capture: prevents page scrolling while dragging on mobile & desktop
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = { dragging: true, x: e.clientX, y: e.clientY, ox: offsetX, oy: offsetY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) {
      return;
    }
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = rect.width > 0 ? CANVAS_W / rect.width : 1;
    const scaleY = rect.height > 0 ? CANVAS_H / rect.height : 1;

    let nextX = dragRef.current.ox + (e.clientX - dragRef.current.x) * scaleX;
    let nextY = dragRef.current.oy + (e.clientY - dragRef.current.y) * scaleY;

    // Canva-style magnetic snap to exact center
    const isSnapX = Math.abs(nextX) <= SNAP_THRESHOLD;
    const isSnapY = Math.abs(nextY) <= SNAP_THRESHOLD;
    if (isSnapX) {
      nextX = 0;
    }
    if (isSnapY) {
      nextY = 0;
    }

    setSnappedX(isSnapX);
    setSnappedY(isSnapY);
    setOffsetX(nextX);
    setOffsetY(nextY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }
    dragRef.current.dragging = false;
    setIsDragging(false);
  };

  return (
    <div className="space-y-3">
      {/* Demo Guide: Best Logo Tips + Good vs Bad example */}
      <div className="border-border bg-foreground/[0.02] rounded-border space-y-2.5 border p-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-black tracking-[0.22em] uppercase opacity-60">
            Demo Guide • Best Header Logo
          </p>
          <span className="text-[8px] font-bold tracking-wider text-emerald-500 uppercase">
            3:1 Ratio • Auto-Optimized
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-border border border-emerald-500/30 bg-zinc-950 p-2 text-center">
            <div className="flex h-8 items-center justify-center">
              <span className="font-black tracking-[0.18em] text-white italic">DRIP HOUSE</span>
            </div>
            <p className="mt-1 text-[8px] font-bold text-emerald-400 uppercase">
              Good: Transparent & Wide
            </p>
          </div>
          <div className="rounded-border border border-red-500/30 bg-zinc-950 p-2 text-center">
            <div className="flex h-8 items-center justify-center">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-white text-[7px] font-black text-black">
                BOX
              </span>
            </div>
            <p className="mt-1 text-[8px] font-bold text-red-400 uppercase">
              Avoid: Square / White Box
            </p>
          </div>
        </div>

        <ul className="space-y-0.5 text-[10px] leading-snug opacity-65">
          <li>• Use a horizontal logo (PNG/WebP/JPG, max 5MB). Auto-optimized to WebP.</li>
          <li>• Drag inside the box — it snaps magnetically to exact center.</li>
          <li>
            • Click <span className="font-bold">Remove Background</span> to clear solid white/dark
            backgrounds cleanly.
          </li>
        </ul>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        className="hidden"
      />

      {!hasImage ? (
        <button
          type="button"
          onClick={() => {
            fileInputRef.current?.click();
          }}
          className="border-border hover:border-emerald-500/60 bg-foreground/[0.02] rounded-border flex w-full flex-col items-center justify-center gap-2 border-2 border-dashed py-6 transition-colors"
        >
          <span className="bg-foreground/5 rounded-border p-2.5">
            <UploadIcon size={18} />
          </span>
          <span className="text-xs font-bold">
            {uploadedUrl ? 'Change Logo Image' : 'Upload Logo Image'}
          </span>
          <span className="text-[10px] opacity-50">
            PNG, WebP, or JPG • Crop, Center Snap & Remove BG
          </span>
        </button>
      ) : (
        <div className="border-border rounded-border space-y-3 border p-3">
          <div className="flex items-center justify-between text-[9px] font-black tracking-widest uppercase opacity-60">
            <span>{isDragging && (snappedX || snappedY) ? 'Centered!' : 'Drag to reposition'}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDarkPreview((d) => !d);
                }}
                className="underline"
              >
                {darkPreview ? 'Light BG' : 'Dark BG'}
              </button>
              <button
                type="button"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className="underline"
              >
                Replace
              </button>
            </div>
          </div>

          {/* Interactive Crop Canvas with touch-none & Canva-style magnetic center guides */}
          <div
            className="rounded-border relative touch-none overflow-hidden border border-dashed border-emerald-500/40 select-none"
            style={{
              backgroundColor: darkPreview ? '#09090b' : '#f4f4f5',
              backgroundImage: darkPreview
                ? 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)'
                : 'radial-gradient(rgba(0,0,0,0.08) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="pointer-events-none block h-auto w-full"
            />

            {/* Canva-style magnetic center snap guide lines */}
            {isDragging && snappedX && (
              <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#d4a238] shadow-[0_0_8px_rgba(212,162,56,0.9)]" />
            )}
            {isDragging && snappedY && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-[#d4a238] shadow-[0_0_8px_rgba(212,162,56,0.9)]" />
            )}
          </div>

          {/* Controls */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="w-12 text-[9px] font-black tracking-wider uppercase opacity-50">
                Zoom
              </span>
              <input
                type="range"
                min="0.5"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(e) => {
                  setZoom(Number(e.target.value));
                }}
                className="flex-1 accent-emerald-500"
              />
              <span className="w-9 text-right font-mono text-[10px] opacity-60">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRemoveBg((prev) => !prev);
                }}
                className={`rounded-border inline-flex items-center gap-1.5 border px-3 py-1.5 text-[10px] font-black tracking-wider uppercase transition-all ${
                  removeBg
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                    : 'border-border hover:bg-foreground/5'
                }`}
              >
                <SparklesIcon size={12} />
                {removeBg ? 'BG Removed' : 'Remove Background'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOffsetX(0);
                  setOffsetY(0);
                  setSnappedX(true);
                  setSnappedY(true);
                }}
                className="border-border hover:bg-foreground/5 rounded-border inline-flex items-center gap-1 border px-3 py-1.5 text-[10px] font-bold uppercase opacity-80"
              >
                Center
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="border-border hover:bg-foreground/5 rounded-border inline-flex items-center gap-1 border px-3 py-1.5 text-[10px] font-bold uppercase opacity-70"
              >
                <RefreshCcwIcon size={11} /> Reset
              </button>
            </div>

            {removeBg && (
              <div className="flex items-center gap-3">
                <span className="w-12 text-[9px] font-black tracking-wider uppercase opacity-50">
                  Cutoff
                </span>
                <input
                  type="range"
                  min="12"
                  max="100"
                  step="2"
                  value={tolerance}
                  onChange={(e) => {
                    setTolerance(Number(e.target.value));
                  }}
                  className="flex-1 accent-emerald-500"
                />
                <span className="w-9 text-right font-mono text-[10px] opacity-60">{tolerance}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleUploadToR2()}
            disabled={uploading}
            className="rounded-border flex h-10 w-full -skew-x-[12deg] items-center justify-center bg-emerald-500 text-[10px] font-black tracking-[0.18em] text-zinc-950 uppercase transition-opacity disabled:opacity-50"
          >
            <span className="flex skew-x-[12deg] items-center gap-2">
              {uploading ? (
                'Optimizing & Uploading...'
              ) : uploadedUrl ? (
                <>
                  <CheckIcon size={14} /> Update Uploaded Logo
                </>
              ) : (
                'Optimize & Use This Logo'
              )}
            </span>
          </button>
        </div>
      )}

      {/* Full Live Header Flip Preview (with real Menu, Search, Wishlist, Cart icons) */}
      <DemoHeaderPreview
        partnerName={displayName || 'YOUR LOGO'}
        logoImageUrl={previewDataUrl || uploadedUrl || undefined}
        dark={darkPreview}
        label="Header Preview"
      />

      {uploadedUrl && (
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-500">
          <CheckIcon size={12} /> Saved to Cloudflare R2 (affiliates/logos/)
        </p>
      )}
    </div>
  );
}
