"use client";

import React, { useState } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { parseSafeImageSource } from "@/lib/security";
import { PhotoLightbox } from "@/components/PhotoLightbox";

interface PhotoSliderProps {
  photos: string[];
  altPrefix: string;
  variant?: "card" | "detail";
}

export function PhotoSlider({
  photos,
  altPrefix,
  variant = "detail",
}: PhotoSliderProps) {
  const safePhotos = photos
    .map((p) => parseSafeImageSource(p))
    .filter((p): p is string => p !== null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (safePhotos.length === 0) return null;

  const activeIdx = Math.min(currentIndex, safePhotos.length - 1);
  const hasMultiple = safePhotos.length > 1;

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex(
      (prev) => (prev - 1 + safePhotos.length) % safePhotos.length
    );
  };

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentIndex((prev) => (prev + 1) % safePhotos.length);
  };

  return (
    <>
      <div className="space-y-2.5">
        <div
          className={`relative aspect-[4/3] w-full overflow-hidden bg-[#F5F7FA] ${
            variant === "detail" ? "rounded-xl" : ""
          }`}
        >
          {variant === "detail" ? (
            <button
              type="button"
              onClick={() => setLightboxIndex(activeIdx)}
              aria-label={`${altPrefix} fotoğrafını büyüt`}
              className="group relative block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safePhotos[activeIdx]}
                alt={`${altPrefix} — Fotoğraf ${activeIdx + 1}`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#141829]/80 px-2.5 py-1 text-[11px] font-medium text-white opacity-90 group-hover:opacity-100">
                <Expand className="h-3 w-3" aria-hidden="true" />
                <span>Büyüt</span>
              </span>
            </button>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={safePhotos[activeIdx]}
              alt={`${altPrefix} — Fotoğraf ${activeIdx + 1}`}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}

          {hasMultiple && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Önceki fotoğraf"
                className="absolute left-2 top-1/2 z-20 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#141829]/75 text-white shadow-sm hover:bg-[#242464] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Sonraki fotoğraf"
                className="absolute right-2 top-1/2 z-20 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#141829]/75 text-white shadow-sm hover:bg-[#242464] focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <div className="absolute bottom-2 left-1/2 z-20 -translate-x-1/2 flex items-center gap-0.5 rounded-full bg-[#141829]/75 px-1.5 py-0.5">
                {safePhotos.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setCurrentIndex(idx);
                    }}
                    aria-label={`${idx + 1}. fotoğrafa geç`}
                    aria-current={idx === activeIdx ? "true" : undefined}
                    className="inline-flex h-7 min-w-7 items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-all ${
                        idx === activeIdx
                          ? "w-4 bg-white"
                          : "w-1.5 bg-white/60 hover:bg-white/90"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {variant === "detail" && hasMultiple && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {safePhotos.map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`${altPrefix} — Fotoğraf ${idx + 1}'i seç`}
                className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  idx === activeIdx
                    ? "border-[#242464] ring-1 ring-[#242464]"
                    : "border-[#DDE3EE] opacity-75 hover:opacity-100"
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

      {variant === "detail" && (
        <PhotoLightbox
          photos={safePhotos}
          altPrefix={altPrefix}
          activeIndex={lightboxIndex}
          onChangeIndex={setLightboxIndex}
        />
      )}
    </>
  );
}
