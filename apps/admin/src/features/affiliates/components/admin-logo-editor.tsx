'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

import { CheckIcon, RefreshCcwIcon, SparklesIcon, UploadIcon } from '@ff/ui';
import { toast } from 'sonner';

import { affiliatesApi } from '../services/affiliates-api';

interface AdminLogoEditorProps {
  displayName: string;
  slug: string;
  uploadedUrl: string;
  onUploaded: (url: string) => void;
}

const CANVAS_W = 540;
const CANVAS_H = 180; // 3:1 header logo ratio
const SNAP_THRESHOLD = 10;

/**
 * Edge-connected flood-fill background remover.
 * Runs directly on the SOURCE image so corners contain the real background color.
 * Includes soft edge feathering to avoid jagged halos.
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

export function AdminLogoEditor({
  displayName,
  slug,
  uploadedUrl,
  onUploaded,
}: AdminLogoEditorProps) {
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
  const [loadingExisting, setLoadingExisting] = useState(false);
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
  const [previewDataUrl, setPreviewDataUrl] = useState('');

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
    try {
      setPreviewDataUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore tainted canvas preview errors
    }
  }, [offsetX, offsetY, removeBg, tolerance, zoom]);

  useEffect(() => {
    if (hasImage) {
      renderCanvas();
    }
  }, [hasImage, renderCanvas]);

  const loadImageIntoEditor = (img: HTMLImageElement) => {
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
        loadImageIntoEditor(img);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleEditCurrentLogo = () => {
    if (!uploadedUrl) {
      return;
    }
    setLoadingExisting(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadImageIntoEditor(img);
      setLoadingExisting(false);
    };
    img.onerror = () => {
      setLoadingExisting(false);
      toast.error('Could not load existing logo for editing. Please upload the file directly.');
    };
    img.src = `${uploadedUrl}${uploadedUrl.includes('?') ? '&' : '?'}t=${Date.now()}`;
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
      toast.error('Select or load a logo image first.');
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
      const data = await affiliatesApi.uploadLogo(blob, slug || 'partner');
      onUploaded(data.url);
      toast.success('Logo optimized & uploaded! Click "Save Changes" to apply.');
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to upload logo.');
    } finally {
      setUploading(false);
    }
  };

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
    <div className="space-y-3 rounded-xl border border-black/10 bg-black/[0.02] p-4 dark:border-white/10 dark:bg-white/[0.02]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-black tracking-wider text-black/60 uppercase dark:text-white/60">
            Logo Studio • 3:1 Header Ratio
          </p>
          <p className="text-[11px] text-black/50 dark:text-white/50">
            Upload, crop, center-snap, remove background &amp; optimize to Cloudflare R2.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {uploadedUrl && (
            <button
              type="button"
              disabled={loadingExisting}
              onClick={handleEditCurrentLogo}
              className="cursor-pointer rounded-lg border border-black/15 px-3 py-1.5 text-[10px] font-black tracking-wider text-black uppercase transition-colors hover:bg-black/5 disabled:opacity-50 dark:border-white/15 dark:text-white dark:hover:bg-white/10"
            >
              {loadingExisting ? 'Loading...' : 'Edit Current Logo'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              fileInputRef.current?.click();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-black px-3 py-1.5 text-[10px] font-black tracking-wider text-white uppercase transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
          >
            <UploadIcon size={12} />
            {hasImage ? 'Replace Image' : 'Upload New'}
          </button>
        </div>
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
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-black/15 py-6 text-black/70 transition-colors hover:border-emerald-500/60 dark:border-white/15 dark:text-white/70"
        >
          <span className="rounded-lg bg-black/5 p-2.5 dark:bg-white/10">
            <UploadIcon size={18} />
          </span>
          <span className="text-xs font-bold">
            {uploadedUrl ? 'Upload Replacement Logo' : 'Upload Partner Logo Image'}
          </span>
          <span className="text-[10px] opacity-60">
            PNG, WebP, or JPG (max 5MB) • Crop, Center Snap &amp; Remove BG
          </span>
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-black/10 p-3 dark:border-white/10">
          <div className="flex items-center justify-between text-[9px] font-black tracking-widest text-black/60 uppercase dark:text-white/60">
            <span>{isDragging && (snappedX || snappedY) ? 'Centered!' : 'Drag to reposition'}</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDarkPreview((d) => !d);
                }}
                className="cursor-pointer underline"
              >
                {darkPreview ? 'Light BG' : 'Dark BG'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setHasImage(false);
                }}
                className="cursor-pointer underline"
              >
                Close Editor
              </button>
            </div>
          </div>

          <div
            className="relative touch-none overflow-hidden rounded-lg border border-dashed border-emerald-500/50 select-none"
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
            {isDragging && snappedX && (
              <div className="pointer-events-none absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2 bg-[#d4a238] shadow-[0_0_8px_rgba(212,162,56,0.9)]" />
            )}
            {isDragging && snappedY && (
              <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[1.5px] -translate-y-1/2 bg-[#d4a238] shadow-[0_0_8px_rgba(212,162,56,0.9)]" />
            )}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <span className="w-14 text-[9px] font-black tracking-wider text-black/60 uppercase dark:text-white/60">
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
              <span className="w-9 text-right font-mono text-[10px] text-black/60 dark:text-white/60">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setRemoveBg((prev) => !prev);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[10px] font-black tracking-wider uppercase transition-all ${
                  removeBg
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'border-black/15 text-black hover:bg-black/5 dark:border-white/15 dark:text-white dark:hover:bg-white/10'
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
                className="cursor-pointer rounded-lg border border-black/15 px-3 py-1.5 text-[10px] font-bold text-black/80 uppercase hover:bg-black/5 dark:border-white/15 dark:text-white/80 dark:hover:bg-white/10"
              >
                Center
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-black/15 px-3 py-1.5 text-[10px] font-bold text-black/70 uppercase hover:bg-black/5 dark:border-white/15 dark:text-white/70 dark:hover:bg-white/10"
              >
                <RefreshCcwIcon size={11} /> Reset
              </button>
            </div>

            {removeBg && (
              <div className="flex items-center gap-3">
                <span className="w-14 text-[9px] font-black tracking-wider text-black/60 uppercase dark:text-white/60">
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
                <span className="w-9 text-right font-mono text-[10px] text-black/60 dark:text-white/60">
                  {tolerance}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleUploadToR2()}
            disabled={uploading}
            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-emerald-500 text-[10px] font-black tracking-[0.18em] text-zinc-950 uppercase transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {uploading ? (
              'Optimizing & Uploading...'
            ) : (
              <span className="flex items-center gap-2">
                <CheckIcon size={14} /> Optimize &amp; Use This Logo
              </span>
            )}
          </button>
        </div>
      )}

      {/* Live Header Preview Strip */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[9px] font-black tracking-widest text-black/50 uppercase dark:text-white/50">
          <span>Header Preview</span>
          <button
            type="button"
            onClick={() => {
              setDarkPreview((d) => !d);
            }}
            className="cursor-pointer underline"
          >
            {darkPreview ? 'Dark' : 'Light'}
          </button>
        </div>
        <div
          className={`flex h-12 w-full items-center justify-center rounded-xl border px-4 ${
            darkPreview
              ? 'border-white/15 bg-zinc-950 text-white'
              : 'border-black/10 bg-white text-black'
          }`}
        >
          {previewDataUrl || uploadedUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewDataUrl || uploadedUrl}
              alt={displayName || 'Partner logo'}
              className="h-8 max-w-[160px] object-contain"
            />
          ) : (
            <span className="text-xs font-black tracking-[0.18em] uppercase italic">
              {displayName || 'YOUR LOGO'}
            </span>
          )}
        </div>
      </div>

      {uploadedUrl && (
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
          <CheckIcon size={12} /> Saved URL ready — click &quot;Save Changes&quot; above to persist
        </p>
      )}
    </div>
  );
}
