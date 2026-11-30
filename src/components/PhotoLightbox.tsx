"use client";

import React, { useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useAccessibleDialog } from "@/hooks/useAccessibleDialog";

interface PhotoLightboxProps {
  photos: string[];
  altPrefix: string;
  activeIndex: number | null;
  onChangeIndex: (next: number | null) => void;
}

export function PhotoLightbox({
  photos,
  altPrefix,
  activeIndex,
  onChangeIndex,
}: PhotoLightboxProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const isOpen = activeIndex !== null && photos.length > 0;
  const handleClose = useCallback(() => {
    onChangeIndex(null);
  }, [onChangeIndex]);

  useAccessibleDialog({
    isOpen,
    onClose: handleClose,
    dialogRef,
  });

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        onChangeIndex((activeIndex + 1) % photos.length);
      }
      if (e.key === "ArrowLeft") {
        onChangeIndex((activeIndex - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, activeIndex, photos.length, onChangeIndex]);

  if (!isOpen || activeIndex === null) return null;

  const safeIdx = Math.max(0, Math.min(activeIndex, photos.length - 1));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${altPrefix} fotoğraf galerisi`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-3xl rounded-2xl bg-[#141829] p-4 shadow-2xl space-y-3 focus:outline-none"
      >
        <div className="flex items-center justify-between text-xs text-slate-200">
          <span className="font-semibold truncate pr-4">
            {altPrefix} ({safeIdx + 1} / {photos.length})
          </span>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Galeriyi kapat"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="relative flex items-center justify-center overflow-hidden rounded-xl bg-black/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photos[safeIdx]}
            alt={`${altPrefix} — Fotoğraf ${safeIdx + 1}`}
            decoding="async"
            className="max-h-[68vh] w-auto object-contain"
          />

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Önceki fotoğraf"
                onClick={() =>
                  onChangeIndex((safeIdx - 1 + photos.length) % photos.length)
                }
                className="absolute left-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#141829]/80 text-white hover:bg-[#242464]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Sonraki fotoğraf"
                onClick={() => onChangeIndex((safeIdx + 1) % photos.length)}
                className="absolute right-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#141829]/80 text-white hover:bg-[#242464]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto pt-1">
            {photos.map((src, idx) => (
              <button
                key={`${src}-thumb-${idx}`}
                type="button"
                onClick={() => onChangeIndex(idx)}
                aria-label={`Fotoğraf ${idx + 1}'i göster`}
                className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                  idx === safeIdx
                    ? "border-[#C2590C]"
                    : "border-transparent opacity-65 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
