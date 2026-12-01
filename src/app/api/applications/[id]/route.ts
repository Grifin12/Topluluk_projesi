import { z } from "zod";
import {
  hasDangerousInjectionPattern,
  maskPersonName,
  sanitizeSafeText,
} from "@/lib/security";
import {
  APPLICATION_SELECT_COLUMNS,
  DbApplicationRow,
  getServerActorContext,
  jsonNoStore,
  mapApplicationRowToDomain,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const uuidSchema = z.string().uuid("Geçersiz başvuru kimliği.");

const updateApplicationSchema = z.object({
  status: z.enum(["inceleniyor", "on_gorusme", "onaylandi", "reddedildi"]),
  reviewerNote: z
    .string()
    .transform(sanitizeSafeText)
    .refine((val) => !hasDangerousInjectionPattern(val), {
      message: "Değerlendirme notunda HTML/betik etiketlerine izin verilmez.",
    })
    .refine((val) => val.length <= 500, {
      message: "Değerlendirme notu en fazla 500 karakter olabilir.",
    })
    .optional(),
});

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

  const denied = requireRole(actor, ["volunteer", "admin"]);
  if (denied) return denied;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz başvuru kimliği." },
      { status: 400 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = updateApplicationSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Başvuru güncellemesi geçersiz.",
        },
        { status: 400 }
      );
    }

    const { status, reviewerNote } = parsed.data;
    if (
      actor.role === "volunteer" &&
      (status === "onaylandi" || status === "reddedildi")
    ) {
      return jsonNoStore(
        {
          ok: false,
          error:
            "Kesin onay veya red kararı yalnızca Yönetim Kurulu (Admin) tarafından verilebilir.",
        },
        { status: 403 }
      );
    }

    const { data: existing } = await actor.supabase!
      .from("adoption_applications")
      .select("id, status")
      .eq("id", id)
      .maybeSingle<{ id: string; status: DbApplicationRow["status"] }>();

    if (!existing) {
      return jsonNoStore(
        { ok: false, error: "Başvuru bulunamadı." },
        { status: 404 }
      );
    }

    if (
      actor.role === "volunteer" &&
      (existing.status === "onaylandi" || existing.status === "reddedildi")
    ) {
      return jsonNoStore(
        {
          ok: false,
          error:
            "Kesinleşmiş başvuru kararları gönüllü tarafından değiştirilemez.",
        },
        { status: 403 }
      );
    }

    let updateQuery = actor.supabase!
      .from("adoption_applications")
      .update({
        status,
        ...(reviewerNote !== undefined ? { reviewer_note: reviewerNote } : {}),
      })
      .eq("id", id);

    if (actor.role === "volunteer") {
      updateQuery = updateQuery.in("status", ["inceleniyor", "on_gorusme"]);
    }

    const { data, error } = await updateQuery
      .select(APPLICATION_SELECT_COLUMNS)
      .maybeSingle<DbApplicationRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Başvuru güncellenemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    const application = mapApplicationRowToDomain(data, {
      maskContactPii: actor.role === "volunteer",
      currentUserId: actor.user?.id,
    });
    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action:
        status === "onaylandi" || status === "reddedildi"
          ? `Kesin Başvuru Kararı: ${status}`
          : "Başvuru Ön Değerlendirme Güncellendi",
      targetSummary: `${application.animalName} · Aday: ${maskPersonName(application.applicantName)}`,
      severity:
        status === "onaylandi" || status === "reddedildi" ? "warning" : "info",
    });

    return jsonNoStore({ ok: true, application });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Başvuru güncellenirken bir hata oluştu." },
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

  const denied = requireRole(actor, ["member", "admin"]);
  if (denied) return denied;

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz başvuru kimliği." },
      { status: 400 }
    );
  }

  try {
    const { data: existing } = await actor.supabase!
      .from("adoption_applications")
      .select("id, applicant_id, status, applicant_name")
      .eq("id", id)
      .maybeSingle<{
        id: string;
        applicant_id: string | null;
        status: string;
        applicant_name: string;
      }>();

    if (!existing) {
      return jsonNoStore(
        { ok: false, error: "Başvuru bulunamadı." },
        { status: 404 }
      );
    }

    if (actor.role === "member") {
      if (existing.applicant_id !== actor.user?.id) {
        return jsonNoStore(
          { ok: false, error: "Yalnızca kendi başvurunuzu geri çekebilirsiniz." },
          { status: 403 }
        );
      }
      if (existing.status !== "inceleniyor") {
        return jsonNoStore(
          {
            ok: false,
            error:
              "Yalnızca inceleniyor aşamasındaki başvurular geri çekilebilir.",
          },
          { status: 409 }
        );
      }
    }

    const { error } = await actor.supabase!
      .from("adoption_applications")
      .delete()
      .eq("id", id);

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Başvuru silinemedi." },
        { status: 400 }
      );
    }

    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action:
        actor.role === "member"
          ? "Üye Başvurusunu Geri Çekti"
          : "Başvuru Admin Tarafından Silindi",
      targetSummary: `Aday: ${maskPersonName(existing.applicant_name)}`,
      severity: actor.role === "admin" ? "warning" : "info",
    });

    return jsonNoStore({ ok: true });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Başvuru geri çekme işlemi başarısız oldu." },
      { status: 500 }
    );
  }
}
