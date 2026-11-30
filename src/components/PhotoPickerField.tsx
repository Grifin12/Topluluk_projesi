"use client";

import React, { useId, useState } from "react";
import { ImagePlus, Link2, Star, Trash2 } from "lucide-react";
import { compressImageFileToDataUrl } from "@/lib/image-upload";
import { MAX_COLLAGE_PHOTOS, parseSafeImageSource } from "@/lib/security";

interface PhotoPickerFieldProps {
  photos: string[];
  onChange: (next: string[]) => void;
  label?: string;
  helperText?: string;
  maxPhotos?: number;
}

export function PhotoPickerField({
  photos,
  onChange,
  label = "Fotoğraf Kolajı (En fazla 6 adet)",
  helperText = "Bilgisayarınızdan birden fazla JPG/PNG/WebP fotoğraf seçebilir veya https:// görsel adresi ekleyebilirsiniz.",
  maxPhotos = MAX_COLLAGE_PHOTOS,
}: PhotoPickerFieldProps) {
  const inputId = useId();
  const urlInputId = useId();
  const errorId = useId();
  const [urlInput, setUrlInput] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remaining = maxPhotos - photos.length;
    if (remaining <= 0) {
      setUploadError(`En fazla ${maxPhotos} fotoğraf ekleyebilirsiniz.`);
      e.target.value = "";
      return;
    }

    setIsProcessing(true);
    setUploadError(null);
    const files = Array.from(fileList).slice(0, remaining);
    const added: string[] = [];

    try {
      for (const file of files) {
        const dataUrl = await compressImageFileToDataUrl(file);
        if (!photos.includes(dataUrl) && !added.includes(dataUrl)) {
          added.push(dataUrl);
        }
      }
      if (added.length > 0) {
        onChange([...photos, ...added]);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Fotoğraf yüklenirken hata oluştu."
      );
    } finally {
      setIsProcessing(false);
      e.target.value = "";
    }
  };

  const handleAddUrl = () => {
    if (photos.length >= maxPhotos) {
      setUploadError(`En fazla ${maxPhotos} fotoğraf ekleyebilirsiniz.`);
      return;
    }
    const safe = parseSafeImageSource(urlInput);
    if (!safe) {
      setUploadError(
        "Geçerli bir https:// görsel adresi veya /images/... yolu giriniz."
      );
      return;
    }
    if (photos.includes(safe)) {
      setUploadError("Bu fotoğraf zaten listede.");
      return;
    }
    setUploadError(null);
    onChange([...photos, safe]);
    setUrlInput("");
  };

  const handleSetCover = (idx: number) => {
    if (idx <= 0 || idx >= photos.length) return;
    const next = [photos[idx], ...photos.filter((_, i) => i !== idx)];
    onChange(next);
  };

  const handleRemove = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-xl border border-[#DDE3EE] bg-[#F5F7FA]/70 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={inputId}
          className="text-xs font-semibold text-[#141829]"
        >
          {label} ({photos.length}/{maxPhotos})
        </label>

        <label
          htmlFor={inputId}
          className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            photos.length >= maxPhotos || isProcessing
              ? "bg-slate-200 text-[#475569] cursor-not-allowed"
              : "bg-[#242464] text-white hover:bg-[#1A1A4E]"
          }`}
        >
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          <span>{isProcessing ? "İşleniyor..." : "Fotoğraf Seç"}</span>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={photos.length >= maxPhotos || isProcessing}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
      </div>

      <p className="text-[11px] text-[#475569]">{helperText}</p>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2
            className="h-3.5 w-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id={urlInputId}
            type="text"
            aria-label="Görsel URL ekle"
            aria-invalid={Boolean(uploadError)}
            aria-describedby={uploadError ? errorId : undefined}
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddUrl();
              }
            }}
            placeholder="https://..."
            className={`w-full min-h-11 rounded-lg border bg-white pl-8 pr-3 py-2 text-xs font-mono-label ${
              uploadError ? "border-rose-500" : "border-slate-300"
            }`}
          />
        </div>
        <button
          type="button"
          onClick={handleAddUrl}
          disabled={photos.length >= maxPhotos}
          className="min-h-11 rounded-lg border border-[#242464]/35 bg-white px-3.5 py-2 text-xs font-semibold text-[#242464] hover:bg-[#242464]/5 disabled:opacity-50"
        >
          URL Ekle
        </button>
      </div>

      {uploadError && (
        <p id={errorId} role="alert" className="text-xs font-medium text-rose-600">
          {uploadError}
        </p>
      )}

      {photos.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 pt-1">
          {photos.map((src, idx) => (
            <div
              key={`${src}-${idx}`}
              className="group relative overflow-hidden rounded-lg border border-[#DDE3EE] bg-white"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`Seçilen fotoğraf ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="h-24 w-full object-cover"
              />
              {idx === 0 ? (
                <span className="absolute top-1.5 left-1.5 rounded bg-[#242464] px-2 py-0.5 text-[10px] font-semibold text-white">
                  Kapak
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetCover(idx)}
                  title="Kapak fotoğrafı yap"
                  aria-label={`Fotoğraf ${idx + 1}'i kapak yap`}
                  className="absolute top-1 left-1 inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/95 text-[#242464] shadow-xs hover:bg-[#242464] hover:text-white"
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                title="Fotoğrafı kaldır"
                aria-label={`Fotoğraf ${idx + 1}'i kaldır`}
                className="absolute top-1 right-1 inline-flex h-8 w-8 items-center justify-center rounded-md bg-rose-600/95 text-white hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
