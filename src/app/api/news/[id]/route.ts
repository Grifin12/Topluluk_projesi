import { z } from "zod";
import { adminNewsSchema } from "@/lib/schemas/forms";
import {
  DbNewsPostRow,
  getServerActorContext,
  jsonNoStore,
  mapNewsPostRowToDomain,
  NEWS_DETAIL_SELECT_COLUMNS,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const uuidSchema = z.string().uuid("Geçersiz haber kimliği.");

function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} dk okuma`;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz haber kimliği." },
      { status: 400 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = adminNewsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Haber verileri geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const readTime = estimateReadTime(input.content || input.excerpt);

    const { data, error } = await actor.supabase!
      .from("news_posts")
      .update({
        title: input.title,
        excerpt: input.excerpt,
        content: input.content ?? null,
        category: input.category,
        read_time: readTime,
        photos: input.photos ?? [],
      })
      .eq("id", id)
      .select(NEWS_DETAIL_SELECT_COLUMNS)
      .maybeSingle<DbNewsPostRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Haber güncellenemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    const post = mapNewsPostRowToDomain(data);
    await writeSupabaseAuditLog(actor, {
      category: "icerik",
      action: "Haber / Duyuru Güncellendi",
      targetSummary: `${post.category}: ${post.title}`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, post });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Haber güncellenirken hata oluştu." },
      { status: 400 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz haber kimliği." },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await actor.supabase!
      .from("news_posts")
      .delete()
      .eq("id", id)
      .select("id, title")
      .maybeSingle<{ id: string; title: string }>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Haber silinemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "icerik",
      action: "Haber / Duyuru Silindi",
      targetSummary: data.title,
      severity: "warning",
    });

    return jsonNoStore({ ok: true });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Haber silme işlemi başarısız oldu." },
      { status: 500 }
    );
  }
}
