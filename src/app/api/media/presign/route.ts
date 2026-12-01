import { z } from "zod";
import {
  ALLOWED_R2_IMAGE_MIME_TYPES,
  createR2PresignedPutUrl,
  MAX_R2_IMAGE_BYTES,
} from "@/lib/r2/presign";
import { isR2ServerConfigured } from "@/lib/supabase/env";
import {
  getServerActorContext,
  jsonNoStore,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
} from "@/services/supabase-repository";

const presignRequestSchema = z.object({
  mimeType: z.enum(ALLOWED_R2_IMAGE_MIME_TYPES, {
    errorMap: () => ({
      message: "Yalnızca JPEG, PNG veya WebP dosyaları desteklenir.",
    }),
  }),
  sizeBytes: z
    .number()
    .int()
    .positive("Dosya boyutu pozitif olmalıdır.")
    .max(MAX_R2_IMAGE_BYTES, "Dosya boyutu en fazla 5 MB olabilir."),
  folder: z.enum(["animals", "rehoming", "news"]).optional(),
});

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const authDenied = requireRole(actor, ["volunteer", "admin"]);
  if (authDenied) {
    return authDenied;
  }

  if (!isR2ServerConfigured()) {
    return jsonNoStore(
      {
        ok: false,
        error: "Cloudflare R2 medya depolama yapılandırılmamış.",
      },
      { status: 503 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = presignRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Geçersiz yükleme isteği.",
        },
        { status: 400 }
      );
    }

    if (parsed.data.folder === "news" && actor.role !== "admin") {
      return jsonNoStore(
        {
          ok: false,
          error: "Haber medyası yükleme yetkisi yalnızca Admin rolüne aittir.",
        },
        { status: 403 }
      );
    }

    const result = await createR2PresignedPutUrl(parsed.data);
    return jsonNoStore({ ok: true, ...result });
  } catch {
    return jsonNoStore(
      { ok: false, error: "İmzalı yükleme URL'i oluşturulamadı." },
      { status: 500 }
    );
  }
}
