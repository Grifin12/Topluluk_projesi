"use client";

import React, { useState } from "react";
import { Images } from "lucide-react";
import { parseSafeImageSource } from "@/lib/security";
import { PhotoLightbox } from "@/components/PhotoLightbox";

interface PhotoCollageProps {
  photos: string[];
  altPrefix: string;
  compact?: boolean;
  className?: string;
}

export function PhotoCollage({
  photos,
  altPrefix,
  compact = false,
  className = "",
}: PhotoCollageProps) {
  const safePhotos = photos
    .map((p) => parseSafeImageSource(p))
    .filter((p): p is string => p !== null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  if (safePhotos.length === 0) return null;

  const visibleCount = Math.min(safePhotos.length, 4);
  const extraCount = safePhotos.length - 4;

  return (
    <>
      <div className={`space-y-1.5 ${className}`}>
        {safePhotos.length === 1 && (
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            className="group relative block w-full overflow-hidden rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={safePhotos[0]}
              alt={`${altPrefix} — Fotoğraf 1`}
              className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] ${
                compact ? "aspect-[16/9]" : "aspect-[4/3]"
              }`}
            />
          </button>
        )}

        {safePhotos.length === 2 && (
          <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-1">
            {safePhotos.slice(0, 2).map((src, idx) => (
              <button
                key={`${src}-${idx}`}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className="group relative overflow-hidden rounded-lg bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${altPrefix} — Fotoğraf ${idx + 1}`}
                  className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                    compact ? "h-36 sm:h-44" : "h-48 sm:h-56"
                  }`}
                />
              </button>
            ))}
          </div>
        )}

        {safePhotos.length === 3 && (
          <div className="grid grid-cols-3 grid-rows-2 gap-1.5 overflow-hidden rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-1">
            <button
              type="button"
              onClick={() => setLightboxIndex(0)}
              className={`group relative col-span-2 row-span-2 overflow-hidden rounded-lg bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464] ${
                compact ? "h-48 sm:h-56" : "h-64 sm:h-72"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={safePhotos[0]}
                alt={`${altPrefix} — Kapak Fotoğrafı`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
            {safePhotos.slice(1, 3).map((src, idx) => (
              <button
                key={`${src}-${idx + 1}`}
                type="button"
                onClick={() => setLightboxIndex(idx + 1)}
                className={`group relative overflow-hidden rounded-lg bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464] ${
                  compact ? "h-[93px] sm:h-[109px]" : "h-[125px] sm:h-[141px]"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`${altPrefix} — Fotoğraf ${idx + 2}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                />
              </button>
            ))}
          </div>
        )}

        {safePhotos.length >= 4 && (
          <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-xl border border-[#DDE3EE] bg-[#F5F7FA] p-1">
            {safePhotos.slice(0, visibleCount).map((src, idx) => {
              const isLastWithMore = idx === 3 && extraCount > 0;
              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative overflow-hidden rounded-lg bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#242464]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${altPrefix} — Fotoğraf ${idx + 1}`}
                    className={`w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                      compact ? "h-28 sm:h-36" : "h-36 sm:h-44"
                    }`}
                  />
                  {isLastWithMore && (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#141829]/65 text-lg font-bold text-white">
                      +{extraCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {safePhotos.length > 1 && (
          <div className="flex items-center justify-end gap-1 text-[11px] text-[#475569]">
            <Images className="h-3.5 w-3.5 text-[#242464]" aria-hidden="true" />
            <span>
              {safePhotos.length} fotoğraflık kolaj (geçişli galeri için tıklayın)
            </span>
          </div>
        )}
      </div>

      <PhotoLightbox
        photos={safePhotos}
        altPrefix={altPrefix}
        activeIndex={lightboxIndex}
        onChangeIndex={setLightboxIndex}
      />
    </>
  );
}
