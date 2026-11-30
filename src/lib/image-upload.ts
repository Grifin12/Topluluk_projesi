"use client";

import { DATA_IMAGE_MAX_LENGTH } from "@/lib/security";

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

interface PresignResponse {
  ok?: boolean;
  uploadUrl?: string;
  publicUrl?: string;
}

export type MediaUploadFolder = "animals" | "rehoming" | "news";

export function buildR2PresignPayload(
  file: Pick<File, "type" | "size">,
  folder: MediaUploadFolder = "animals"
) {
  return {
    mimeType: file.type,
    sizeBytes: file.size,
    folder,
  };
}

async function tryPresignedR2Upload(
  file: File,
  folder: MediaUploadFolder = "animals"
): Promise<string | null> {
  try {
    const presignRes = await fetch("/api/media/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildR2PresignPayload(file, folder)),
    });
    if (!presignRes.ok) {
      return null;
    }
    const payload = (await presignRes.json()) as PresignResponse;
    if (!payload.ok || !payload.uploadUrl || !payload.publicUrl) {
      return null;
    }

    const putRes = await fetch(payload.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!putRes.ok) {
      throw new Error(`"${file.name}" R2 depolamaya yüklenemedi.`);
    }
    return payload.publicUrl;
  } catch (err) {
    if (err instanceof Error && err.message.includes("R2 depolamaya")) {
      throw err;
    }
    return null;
  }
}

/**
 * Seçilen raster görseli önce Faz-2 Cloudflare R2 presigned PUT uç noktası ile
 * yüklemeyi dener; R2 devre dışıysa (503 vb.) Faz-1 istemci canvas sıkıştırmasına düşer.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 960,
  folder: MediaUploadFolder = "animals"
): Promise<string> {
  if (!ALLOWED_IMAGE_MIME.has(file.type)) {
    throw new Error(
      `"${file.name}" desteklenmiyor. Yalnızca JPG, PNG veya WebP yüklenebilir.`
    );
  }
  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error(`"${file.name}" 5 MB sınırını aşıyor.`);
  }

  const r2PublicUrl = await tryPresignedR2Upload(file, folder);
  if (r2PublicUrl) {
    return r2PublicUrl;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error(`"${file.name}" görseli okunamadı.`));
      el.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Tarayıcı görsel işleme bağlamı oluşturulamadı.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/webp", 0.82);
    if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > DATA_IMAGE_MAX_LENGTH) {
      // Şeffaf PNG'lerin JPEG dönüştürmesinde siyah arka plan oluşmaması için beyaz zemin uygula
      ctx.save();
      ctx.globalCompositeOperation = "destination-over";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      const quality = !dataUrl.startsWith("data:image/webp") ? 0.82 : 0.68;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    if (dataUrl.length > DATA_IMAGE_MAX_LENGTH) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.68);
    }
    if (dataUrl.length > DATA_IMAGE_MAX_LENGTH) {
      throw new Error(
        `"${file.name}" sıkıştırıldıktan sonra da boyut sınırını aşıyor.`
      );
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export const uploadOrCompressImage = compressImageFileToDataUrl;
