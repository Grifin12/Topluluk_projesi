import crypto from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getR2ServerConfig } from "@/lib/supabase/env";

export const ALLOWED_R2_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedR2ImageMimeType =
  (typeof ALLOWED_R2_IMAGE_MIME_TYPES)[number];

export const MAX_R2_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT: Record<AllowedR2ImageMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface PresignMediaInput {
  mimeType: string;
  sizeBytes: number;
  folder?: "animals" | "rehoming" | "news";
}

export interface PresignMediaResult {
  uploadUrl: string;
  r2Key: string;
  publicUrl: string;
  expiresInSeconds: number;
}

export function isAllowedR2MimeType(
  mimeType: string
): mimeType is AllowedR2ImageMimeType {
  return (ALLOWED_R2_IMAGE_MIME_TYPES as readonly string[]).includes(mimeType);
}

export async function createR2PresignedPutUrl(
  input: PresignMediaInput
): Promise<PresignMediaResult> {
  if (typeof window !== "undefined") {
    throw new Error("R2 imzalı URL yalnızca sunucuda üretilebilir.");
  }

  const config = getR2ServerConfig();
  if (!config) {
    throw new Error("Cloudflare R2 sunucu yapılandırması etkin değil.");
  }

  if (!isAllowedR2MimeType(input.mimeType)) {
    throw new Error(
      "Desteklenmeyen dosya türü. Yalnızca JPEG, PNG veya WebP yüklenebilir."
    );
  }

  if (
    !Number.isFinite(input.sizeBytes) ||
    input.sizeBytes <= 0 ||
    input.sizeBytes > MAX_R2_IMAGE_BYTES
  ) {
    throw new Error("Dosya boyutu 0'dan büyük ve en fazla 5 MB olmalıdır.");
  }

  const folder = input.folder ?? "animals";
  const now = new Date();
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const ext = MIME_TO_EXT[input.mimeType];
  const r2Key = `${folder}/${ym}/${crypto.randomUUID()}.${ext}`;

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });

  const command = new PutObjectCommand({
    Bucket: config.bucketName,
    Key: r2Key,
    ContentType: input.mimeType,
    ContentLength: input.sizeBytes,
  });

  const expiresInSeconds = 120;
  const uploadUrl = await getSignedUrl(client, command, {
    expiresIn: expiresInSeconds,
  });

  return {
    uploadUrl,
    r2Key,
    publicUrl: `${config.publicBaseUrl}/${r2Key}`,
    expiresInSeconds,
  };
}
