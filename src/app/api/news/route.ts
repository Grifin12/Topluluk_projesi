import { adminNewsSchema } from "@/lib/schemas/forms";
import {
  DbNewsPostRow,
  getServerActorContext,
  jsonNoStore,
  mapNewsPostRowToDomain,
  NEWS_DETAIL_SELECT_COLUMNS,
  NEWS_SUMMARY_SELECT_COLUMNS,
  requireRole,
  requireSupabaseReady,
  slugifyTurkish,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} dk okuma`;
}

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  try {
    const isStaff = actor.role === "volunteer" || actor.role === "admin";
    const { data, error } = await actor.supabase!
      .from("news_posts")
      .select(isStaff ? NEWS_DETAIL_SELECT_COLUMNS : NEWS_SUMMARY_SELECT_COLUMNS)
      .order("published_at", { ascending: false });

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Haberler yüklenemedi." },
        { status: 500 }
      );
    }

    return jsonNoStore({
      ok: true,
      newsPosts: (data ?? []).map((row) =>
        mapNewsPostRowToDomain(row as unknown as DbNewsPostRow)
      ),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Haber listesi alınamadı." },
      { status: 500 }
    );
  }
}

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

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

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
    const baseSlug = slugifyTurkish(input.title) || "duyuru";
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const readTime = estimateReadTime(input.content || input.excerpt);

    const { data, error } = await actor.supabase!
      .from("news_posts")
      .insert({
        slug,
        title: input.title,
        excerpt: input.excerpt,
        content: input.content ?? null,
        category: input.category,
        read_time: readTime,
        photos: input.photos ?? [],
        is_published: true,
        created_by: actor.user?.id ?? null,
      })
      .select(NEWS_DETAIL_SELECT_COLUMNS)
      .single<DbNewsPostRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Haber kaydedilemedi." },
        { status: 400 }
      );
    }

    const post = mapNewsPostRowToDomain(data);
    await writeSupabaseAuditLog(actor, {
      category: "icerik",
      action: "Yeni Haber / Duyuru Eklendi",
      targetSummary: `${post.category}: ${post.title}`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, post }, { status: 201 });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Haber oluşturulurken hata oluştu." },
      { status: 400 }
    );
  }
}
