'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

import { CheckIcon, RefreshCcwIcon, SparklesIcon, UploadIcon } from '@ff/ui';
import { toast } from 'sonner';

interface AffiliateLogoEditorProps {
  displayName: string;
  slug: string;
  uploadedUrl: string;
  onUploaded: (url: string) => void;
}

const CANVAS_W = 540;
const CANVAS_H = 180; // 3:1 header logo ratio

/**
 * Edge-connected flood-fill background remover.
 * Removes solid backgrounds touching the image border without erasing matching interior colors.
 */
function removeEdgeBackground(imageData: ImageData, tolerance: number): ImageData {
  const { width, height, data } = imageData;
  const visited = new Uint8Array(width * height);
  const stack: number[] = [];

  // Sample average corner color as target background color
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let tr = 0;
  let tg = 0;
  let tb = 0;
  let count = 0;
  for (const idx of corners) {
    if (data[idx + 3] > 20) {
      tr += data[idx];
      tg += data[idx + 1];
      tb += data[idx + 2];
      count++;
    }
  }
  if (count === 0) {
    return imageData;
  }
  tr /= count;
  tg /= count;
  tb /= count;

  const tolSq = tolerance * tolerance * 3;
  const matches = (i: number) => {
    const idx = i * 4;
    if (data[idx + 3] === 0) {
      return true;
    }
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return dr * dr + dg * dg + db * db <= tolSq;
  };

  const pushIfMatch = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) {
      return;
    }
    const i = y * width + x;
    if (visited[i]) {
      return;
    }
    if (matches(i)) {
      visited[i] = 1;
      stack.push(i);
    }
  };

  for (let x = 0; x < width; x++) {
    pushIfMatch(x, 0);
    pushIfMatch(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushIfMatch(0, y);
    pushIfMatch(width - 1, y);
  }

  while (stack.length > 0) {
    const i = stack.pop()!;
    const idx = i * 4;
    data[idx + 3] = 0;
    const x = i % width;
    const y = (i - x) / width;
    pushIfMatch(x + 1, y);
    pushIfMatch(x - 1, y);
    pushIfMatch(x, y + 1);
    pushIfMatch(x, y - 1);
  }

  return imageData;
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
  const [removeBg, setRemoveBg] = useState(false);
  const [tolerance, setTolerance] = useState(32);
  const [darkPreview, setDarkPreview] = useState(true);
  const [flipPreview, setFlipPreview] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setFlipPreview((p) => !p);
    }, 2600);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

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

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw scaled & centered image
    const baseScale = Math.min((CANVAS_W * 0.9) / img.width, (CANVAS_H * 0.9) / img.height);
    const drawW = img.width * baseScale * zoom;
    const drawH = img.height * baseScale * zoom;
    const dx = (CANVAS_W - drawW) / 2 + offsetX;
    const dy = (CANVAS_H - drawH) / 2 + offsetY;

    ctx.drawImage(img, dx, dy, drawW, drawH);

    if (removeBg) {
      const imageData = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
      const processed = removeEdgeBackground(imageData, tolerance);
      ctx.putImageData(processed, 0, 0);
    }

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
        setZoom(1);
        setOffsetX(0);
        setOffsetY(0);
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
    setRemoveBg(false);
    setTolerance(32);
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

  const startDrag = (clientX: number, clientY: number) => {
    dragRef.current = { dragging: true, x: clientX, y: clientY, ox: offsetX, oy: offsetY };
  };
  const moveDrag = (clientX: number, clientY: number) => {
    if (!dragRef.current.dragging) {
      return;
    }
    setOffsetX(dragRef.current.ox + (clientX - dragRef.current.x) * 1.4);
    setOffsetY(dragRef.current.oy + (clientY - dragRef.current.y) * 1.4);
  };
  const endDrag = () => {
    dragRef.current.dragging = false;
  };

  return (
    <div className="space-y-3">
      {/* Demo Guide: Best Logo Tips + Good vs Bad example */}
      <div className="border-border bg-foreground/[0.02] space-y-2.5 rounded-2xl border p-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-black tracking-[0.22em] uppercase opacity-60">
            Demo Guide • Best Header Logo
          </p>
          <span className="text-[8px] font-bold tracking-wider text-emerald-500 uppercase">
            3:1 Ratio • Auto-Optimized
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {/* GOOD demo */}
          <div className="rounded-xl border border-emerald-500/30 bg-zinc-950 p-2 text-center">
            <div className="flex h-8 items-center justify-center">
              <span className="font-black tracking-[0.18em] text-white italic">DRIP HOUSE</span>
            </div>
            <p className="mt-1 text-[8px] font-bold text-emerald-400 uppercase">
              Good: Transparent & Wide
            </p>
          </div>
          {/* BAD demo */}
          <div className="rounded-xl border border-red-500/30 bg-zinc-950 p-2 text-center">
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
          <li>• Use a horizontal logo (PNG/WebP/JPG, max 5MB). We auto-convert to WebP.</li>
          <li>• Bold text or clean icon works best at header height (28px).</li>
          <li>• Use <span className="font-bold">Remove BG</span> below if your logo has a solid white/dark box.</li>
        </ul>
      </div>

      {/* Upload / Editor Canvas */}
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
          className="border-border hover:border-emerald-500/60 bg-foreground/[0.02] flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed py-6 transition-colors"
        >
          <span className="bg-foreground/5 rounded-xl p-2.5">
            <UploadIcon size={18} />
          </span>
          <span className="text-xs font-bold">
            {uploadedUrl ? 'Change Logo Image' : 'Upload Logo Image'}
          </span>
          <span className="text-[10px] opacity-50">PNG, WebP, or JPG • Crop & Remove BG included</span>
        </button>
      ) : (
        <div className="border-border space-y-3 rounded-2xl border p-3">
          {/* Interactive Crop Canvas */}
          <div className="flex items-center justify-between text-[9px] font-black tracking-widest uppercase opacity-60">
            <span>Drag to reposition</span>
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

          <div
            className="relative overflow-hidden rounded-xl border border-dashed border-emerald-500/40 select-none"
            style={{
              backgroundColor: darkPreview ? '#09090b' : '#f4f4f5',
              backgroundImage: darkPreview
                ? 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)'
                : 'radial-gradient(rgba(0,0,0,0.08) 1px, transparent 1px)',
              backgroundSize: '12px 12px',
            }}
            onMouseDown={(e) => {
              startDrag(e.clientX, e.clientY);
            }}
            onMouseMove={(e) => {
              moveDrag(e.clientX, e.clientY);
            }}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) {
                startDrag(t.clientX, t.clientY);
              }
            }}
            onTouchMove={(e) => {
              const t = e.touches[0];
              if (t) {
                moveDrag(t.clientX, t.clientY);
              }
            }}
            onTouchEnd={endDrag}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              className="h-auto w-full cursor-move"
            />
          </div>

          {/* Controls: Zoom, Remove BG, Tolerance, Reset */}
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[10px] font-black tracking-wider uppercase transition-all ${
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
                onClick={handleReset}
                className="border-border hover:bg-foreground/5 inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-[10px] font-bold uppercase opacity-70"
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
                  min="10"
                  max="90"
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

          {/* Save & Upload to R2 */}
          <button
            type="button"
            onClick={() => void handleUploadToR2()}
            disabled={uploading}
            className="bg-emerald-500 text-zinc-950 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[10px] font-black tracking-[0.18em] uppercase transition-opacity disabled:opacity-50"
          >
            {uploading ? (
              'Optimizing & Uploading...'
            ) : uploadedUrl ? (
              <>
                <CheckIcon size={14} /> Update Uploaded Logo
              </>
            ) : (
              'Optimize & Use This Logo'
            )}
          </button>
        </div>
      )}

      {/* Live Header Flip Preview */}
      <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-zinc-950 px-4 py-2.5 text-white">
        <span className="text-[9px] font-black tracking-[0.18em] text-white/45 uppercase">
          Header Preview
        </span>
        <div className="inline-flex items-center gap-2">
          <span className="relative inline-grid h-7 items-center overflow-hidden">
            <span
              className="col-start-1 row-start-1 inline-flex items-center transition-all duration-500"
              style={{
                transform: flipPreview ? 'rotateX(0deg)' : 'rotateX(90deg)',
                opacity: flipPreview ? 1 : 0,
              }}
            >
              {previewDataUrl || uploadedUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDataUrl || uploadedUrl}
                  alt={displayName || 'Logo preview'}
                  className="h-6 max-w-[110px] object-contain"
                />
              ) : (
                <span className="text-xs font-black tracking-tight uppercase italic">
                  {displayName || 'YOUR LOGO'}
                </span>
              )}
            </span>
            <span
              className="col-start-1 row-start-1 inline-flex items-center text-xs font-black tracking-tight uppercase transition-all duration-500"
              style={{
                transform: flipPreview ? 'rotateX(-90deg)' : 'rotateX(0deg)',
                opacity: flipPreview ? 0 : 1,
              }}
            >
              FASHION FRIDAY
            </span>
          </span>
          <span className="inline-flex animate-pulse items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[7px] font-black tracking-[0.15em] text-emerald-400 uppercase">
            <span className="h-1 w-1 rounded-full bg-emerald-400" />
            Affiliate
          </span>
        </div>
      </div>

      {uploadedUrl && (
        <p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-500">
          <CheckIcon size={12} /> Saved to Cloudflare R2 (affiliates/logos/)
        </p>
      )}
    </div>
  );
}
