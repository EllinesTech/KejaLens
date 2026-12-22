'use client';

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

interface ImageLightboxProps {
  images: string[];
  initialIndex?: number;
  altPrefix?: string;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

export function ImageLightbox({
  images,
  initialIndex = 0,
  altPrefix = 'Property photo',
  onClose,
}: ImageLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  // Panning state
  const isPanning = useRef(false);
  const panStart = useRef({ x: 0, y: 0 });
  const panAtStart = useRef({ x: 0, y: 0 });

  // Touch state for swipe and pinch
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const lastTouchDist = useRef<number | null>(null);
  const lastZoomRef = useRef(1);

  const total = images.length;

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const goTo = useCallback(
    (newIndex: number) => {
      setIndex(((newIndex % total) + total) % total);
      resetZoom();
    },
    [total, resetZoom],
  );

  const prev = useCallback(() => goTo(index - 1), [index, goTo]);
  const next = useCallback(() => goTo(index + 1), [index, goTo]);

  const zoomIn = useCallback(() => {
    setZoom((z) => Math.min(z + ZOOM_STEP, MAX_ZOOM));
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const newZ = Math.max(z - ZOOM_STEP, MIN_ZOOM);
      if (newZ === MIN_ZOOM) setPan({ x: 0, y: 0 });
      return newZ;
    });
  }, []);

  // Keyboard navigation
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, prev, next]);

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Focus trap — focus the dialog on mount
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  // Mouse wheel zoom
  function handleWheel(e: React.WheelEvent) {
    e.preventDefault();
    if (e.deltaY < 0) {
      setZoom((z) => Math.min(z + ZOOM_STEP * 0.5, MAX_ZOOM));
    } else {
      setZoom((z) => {
        const newZ = Math.max(z - ZOOM_STEP * 0.5, MIN_ZOOM);
        if (newZ === MIN_ZOOM) setPan({ x: 0, y: 0 });
        return newZ;
      });
    }
  }

  // Mouse pan
  function handleMouseDown(e: React.MouseEvent) {
    if (zoom <= 1) return;
    isPanning.current = true;
    panStart.current = { x: e.clientX, y: e.clientY };
    panAtStart.current = { ...pan };
    e.preventDefault();
  }

  function handleMouseMove(e: React.MouseEvent) {
    if (!isPanning.current) return;
    const dx = e.clientX - panStart.current.x;
    const dy = e.clientY - panStart.current.y;
    setPan({ x: panAtStart.current.x + dx, y: panAtStart.current.y + dy });
  }

  function handleMouseUp() {
    isPanning.current = false;
  }

  // Touch handlers
  function getTouchDist(e: React.TouchEvent) {
    const [a, b] = [e.touches[0], e.touches[1]];
    return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
  }

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
      touchStartY.current = e.touches[0].clientY;
      lastTouchDist.current = null;
      if (zoom > 1) {
        isPanning.current = true;
        panStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        panAtStart.current = { ...pan };
      }
    } else if (e.touches.length === 2) {
      lastTouchDist.current = getTouchDist(e);
      lastZoomRef.current = zoom;
      isPanning.current = false;
    }
  }

  function handleTouchMove(e: React.TouchEvent) {
    e.preventDefault();
    if (e.touches.length === 2 && lastTouchDist.current !== null) {
      // Pinch-to-zoom
      const dist = getTouchDist(e);
      const scale = dist / lastTouchDist.current;
      const newZoom = Math.min(Math.max(lastZoomRef.current * scale, MIN_ZOOM), MAX_ZOOM);
      setZoom(newZoom);
      if (newZoom === MIN_ZOOM) setPan({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && isPanning.current) {
      const dx = e.touches[0].clientX - panStart.current.x;
      const dy = e.touches[0].clientY - panStart.current.y;
      setPan({ x: panAtStart.current.x + dx, y: panAtStart.current.y + dy });
    }
  }

  function handleTouchEnd(e: React.TouchEvent) {
    isPanning.current = false;
    lastTouchDist.current = null;

    // Swipe navigation only when not zoomed
    if (zoom > 1 || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    if (Math.abs(dx) > 50 && dy < 60) {
      if (dx < 0) next();
      else prev();
    }
  }

  const currentImage = images[index];

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Property image viewer"
      tabIndex={-1}
      className="fixed inset-0 z-[9999] flex flex-col outline-none"
      style={{ background: 'rgba(0,0,0,0.92)' }}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 select-none shrink-0">
        <span className="text-white/70 text-sm font-medium tabular-nums">
          {index + 1} / {total}
        </span>
        <div className="flex items-center gap-2">
          {/* Zoom out */}
          <button
            onClick={zoomOut}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            className="flex items-center justify-center w-10 h-10 rounded-full text-white bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ZoomOut size={18} />
          </button>
          {/* Zoom in */}
          <button
            onClick={zoomIn}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            className="flex items-center justify-center w-10 h-10 rounded-full text-white bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ZoomIn size={18} />
          </button>
          {/* Reset */}
          <button
            onClick={resetZoom}
            aria-label="Reset zoom to fit"
            className="flex items-center justify-center w-10 h-10 rounded-full text-white bg-white/10 hover:bg-white/20 transition-colors"
          >
            <Maximize2 size={16} />
          </button>
          {/* Close */}
          <button
            onClick={onClose}
            aria-label="Close image viewer"
            className="flex items-center justify-center w-10 h-10 rounded-full text-white bg-white/10 hover:bg-[#1B5E3B] transition-colors ml-1"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      {/* Image stage */}
      <div
        className="relative flex-1 overflow-hidden select-none"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: zoom > 1 ? (isPanning.current ? 'grabbing' : 'grab') : 'default' }}
      >
        {/* Previous arrow */}
        {total > 1 && (
          <button
            onClick={prev}
            aria-label="Previous image"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-12 h-12 rounded-full bg-black/40 hover:bg-[#1B5E3B] text-white transition-colors"
          >
            <ChevronLeft size={26} />
          </button>
        )}

        {/* Image */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{
            transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
            transition: isPanning.current ? 'none' : 'transform 0.15s ease',
            transformOrigin: 'center center',
          }}
        >
          <div className="relative w-full h-full">
            <Image
              key={currentImage}
              src={currentImage}
              alt={`${altPrefix} ${index + 1}`}
              fill
              className="object-contain"
              sizes="100vw"
              priority
              draggable={false}
            />
          </div>
        </div>

        {/* Next arrow */}
        {total > 1 && (
          <button
            onClick={next}
            aria-label="Next image"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 flex items-center justify-center w-12 h-12 rounded-full bg-black/40 hover:bg-[#1B5E3B] text-white transition-colors"
          >
            <ChevronRight size={26} />
          </button>
        )}
      </div>

      {/* Thumbnail strip */}
      {total > 1 && (
        <div
          className="shrink-0 px-4 py-3 flex items-center justify-center gap-2 overflow-x-auto"
          style={{ scrollbarWidth: 'none' }}
        >
          {images.map((src, i) => (
            <button
              key={src + i}
              onClick={() => goTo(i)}
              aria-label={`Go to photo ${i + 1}`}
              aria-current={i === index ? 'true' : undefined}
              className={`relative shrink-0 rounded-md overflow-hidden transition-all duration-200 ${
                i === index
                  ? 'ring-2 ring-[#1B5E3B] opacity-100 w-16 h-11'
                  : 'opacity-50 hover:opacity-80 w-14 h-10'
              }`}
            >
              <Image
                src={src}
                alt={`Thumbnail ${i + 1}`}
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
