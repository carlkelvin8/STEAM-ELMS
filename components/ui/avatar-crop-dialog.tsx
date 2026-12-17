'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { Check, Move, RotateCcw, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

const CROP_SIZE = 280;
const OUTPUT_SIZE = 512;

interface AvatarCropDialogProps {
  open: boolean;
  imageSrc: string | null;
  fileName?: string;
  uploading?: boolean;
  onClose: () => void;
  onConfirm: (croppedFile: File) => void;
}

export function AvatarCropDialog({
  open,
  imageSrc,
  fileName = 'avatar.png',
  uploading = false,
  onClose,
  onConfirm
}: AvatarCropDialogProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);

  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Reset crop state whenever a new image is opened
  useEffect(() => {
    if (open && imageSrc) {
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setNaturalSize({ w: 0, h: 0 });
    }
  }, [open, imageSrc]);

  const isQuarterTurn = Math.abs(rotation) % 180 === 90;
  const effW = isQuarterTurn ? naturalSize.h : naturalSize.w;
  const effH = isQuarterTurn ? naturalSize.w : naturalSize.h;
  const baseScale = effW > 0 && effH > 0 ? CROP_SIZE / Math.min(effW, effH) : 1;

  const clampOffset = useCallback(
    (x: number, y: number, nextZoom: number, nextRotation: number) => {
      if (naturalSize.w === 0 || naturalSize.h === 0) return { x: 0, y: 0 };
      const quarter = Math.abs(nextRotation) % 180 === 90;
      const ew = quarter ? naturalSize.h : naturalSize.w;
      const eh = quarter ? naturalSize.w : naturalSize.h;
      const scale = CROP_SIZE / Math.min(ew, eh);
      const dispW = ew * scale * nextZoom;
      const dispH = eh * scale * nextZoom;
      const maxX = Math.max(0, (dispW - CROP_SIZE) / 2);
      const maxY = Math.max(0, (dispH - CROP_SIZE) / 2);
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y))
      };
    },
    [naturalSize.h, naturalSize.w]
  );

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom.toFixed(2))));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom, rotation));
  };

  const handleRotate = () => {
    const nextRot = (rotation + 90) % 360;
    setRotation(nextRot);
    setOffset((prev) => clampOffset(prev.x, prev.y, zoom, nextRot));
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (naturalSize.w === 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, zoom, rotation));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setDragging(false);
      dragStartRef.current = null;
    }
  };

  const stageRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const handleZoomChangeRef = useRef(handleZoomChange);
  handleZoomChangeRef.current = handleZoomChange;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !open) return;
    const onWheel = (e: globalThis.WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      handleZoomChangeRef.current(zoomRef.current + delta);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open]);

  const handleApplyCrop = async () => {
    const img = imgRef.current;
    if (!img || naturalSize.w === 0 || naturalSize.h === 0) return;
    setExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      const ratio = OUTPUT_SIZE / CROP_SIZE;
      const drawW = naturalSize.w * baseScale;
      const drawH = naturalSize.h * baseScale;

      ctx.save();
      ctx.translate(OUTPUT_SIZE / 2 + offset.x * ratio, OUTPUT_SIZE / 2 + offset.y * ratio);
      ctx.scale(zoom * ratio, zoom * ratio);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png', 0.95)
      );
      if (!blob) return;

      const baseName = fileName.replace(/\.[^.]+$/, '') || 'avatar';
      const croppedFile = new File([blob], `${baseName}-cropped.png`, { type: 'image/png' });
      onConfirm(croppedFile);
    } finally {
      setExporting(false);
    }
  };

  const busy = exporting || uploading;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
      title="Crop Profile Picture"
      description="Drag to reposition your face inside the circle and use the zoom slider for the best fit."
    >
      <div className="d-flex flex-column gap-4">
        {/* Interactive Crop Stage */}
        <div className="d-flex flex-column align-items-center gap-3">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: CROP_SIZE,
              height: CROP_SIZE,
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '1rem',
              background: '#0f172a',
              cursor: dragging ? 'grabbing' : 'grab',
              touchAction: 'none',
              userSelect: 'none'
            }}
          >
            {imageSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={imgRef}
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                onLoad={(e) => {
                  const el = e.currentTarget;
                  setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
                }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: naturalSize.w ? naturalSize.w * baseScale : CROP_SIZE,
                  height: naturalSize.h ? naturalSize.h * baseScale : CROP_SIZE,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${zoom}) rotate(${rotation}deg)`,
                  transformOrigin: 'center center',
                  pointerEvents: 'none'
                }}
              />
            ) : null}

            {/* Circular Vignette Mask Overlay */}
            <div
              className="pe-none"
              style={{
                position: 'absolute',
                inset: 0,
                boxShadow: '0 0 0 999px rgba(15, 23, 42, 0.56)',
                borderRadius: '50%',
                border: '2.5px solid rgba(255, 255, 255, 0.92)'
              }}
            />

            {/* Subtle alignment crosshairs while dragging */}
            {dragging ? (
              <div
                className="pe-none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
                  backgroundSize: '33.33% 33.33%'
                }}
              />
            ) : null}
          </div>

          <div className="small text-muted d-inline-flex align-items-center gap-1">
            <Move size={13} /> Drag photo to center · Scroll or slide to zoom
          </div>
        </div>

        {/* Zoom & Rotate Controls */}
        <div className="rounded-3 bg-body-tertiary border p-3 d-flex flex-column gap-3">
          <div className="d-flex align-items-center gap-3">
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center"
              style={{ width: 30, height: 30, padding: 0 }}
              onClick={() => handleZoomChange(zoom - 0.15)}
              disabled={zoom <= 1 || busy}
              aria-label="Zoom out"
            >
              <ZoomOut size={14} />
            </button>
            <input
              type="range"
              className="form-range flex-grow-1"
              min={1}
              max={3}
              step={0.02}
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              aria-label="Zoom level"
            />
            <button
              type="button"
              className="btn btn-sm btn-outline-secondary rounded-circle d-inline-flex align-items-center justify-content-center"
              style={{ width: 30, height: 30, padding: 0 }}
              onClick={() => handleZoomChange(zoom + 0.15)}
              disabled={zoom >= 3 || busy}
              aria-label="Zoom in"
            >
              <ZoomIn size={14} />
            </button>
            <span className="small fw-semibold text-strong tabular" style={{ minWidth: 42, textAlign: 'right' }}>
              {Math.round(zoom * 100)}%
            </span>
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
            <div className="d-flex gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={handleRotate} disabled={busy}>
                <RotateCw size={14} className="me-1" /> Rotate 90°
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleReset} disabled={busy}>
                <RotateCcw size={14} className="me-1" /> Reset
              </Button>
            </div>
            <span className="small text-muted">Output: 512 × 512 HD PNG</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="d-flex justify-content-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleApplyCrop}
            disabled={busy || naturalSize.w === 0}
          >
            <Check size={15} className="me-1" />
            {busy ? 'Uploading…' : 'Apply & Save Photo'}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
