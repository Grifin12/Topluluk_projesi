import { z } from "zod";
import { adoptionApplicationSchema } from "@/lib/schemas/forms";
import { maskPersonName } from "@/lib/security";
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

const createApplicationBodySchema = adoptionApplicationSchema.extend({
  animalId: z.string().uuid("Geçersiz ilan kimliği."),
});

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  try {
    const isStaff = actor.role === "volunteer" || actor.role === "admin";
    const query = actor.supabase!
      .from("adoption_applications")
      .select(APPLICATION_SELECT_COLUMNS)
      .order("created_at", { ascending: false });

    const { data, error } = isStaff
      ? await query
      : await query.eq("applicant_id", actor.user!.id);

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Başvurular yüklenemedi." },
        { status: 500 }
      );
    }

    const maskContactPii = actor.role === "volunteer";
    const currentUserId = actor.user?.id;

    return jsonNoStore({
      ok: true,
      applications: (data ?? []).map((row) =>
        mapApplicationRowToDomain(row as unknown as DbApplicationRow, {
          maskContactPii,
          currentUserId,
        })
      ),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Başvuru listesi alınamadı." },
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

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  try {
    const rawBody: unknown = await request.json();
    const parsed = createApplicationBodySchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Başvuru bilgileri geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const { data: animalRow } = await actor.supabase!
      .from("animals")
      .select("id, name, slug, status")
      .eq("id", input.animalId)
      .maybeSingle<{ id: string; name: string; slug: string; status: string }>();

    if (
      !animalRow ||
      animalRow.status === "taslak" ||
      animalRow.status === "yuva_buldu"
    ) {
      return jsonNoStore(
        { ok: false, error: "Bu ilan için başvuru alınmamaktadır." },
        { status: 404 }
      );
    }

    const { data: existingDup } = await actor.supabase!
      .from("adoption_applications")
      .select("id")
      .eq("animal_id", input.animalId)
      .eq("applicant_id", actor.user!.id)
      .in("status", ["inceleniyor", "on_gorusme"])
      .limit(1);

    if (existingDup && existingDup.length > 0) {
      return jsonNoStore(
        {
          ok: false,
          error: "Bu dostumuz için hâlihazırda aktif bir başvurunuz bulunuyor.",
        },
        { status: 409 }
      );
    }

    const { data, error } = await actor.supabase!
      .from("adoption_applications")
      .insert({
        animal_id: input.animalId,
        applicant_id: actor.user!.id,
        applicant_name: input.applicantName,
        applicant_email: input.applicantEmail,
        applicant_phone: input.applicantPhone,
        housing_type: input.housingType,
        has_other_pets: input.hasOtherPets,
        experience_note: input.experienceNote,
        kvkk_consent: input.kvkkConsent,
        status: "inceleniyor",
      })
      .select(APPLICATION_SELECT_COLUMNS)
      .single<DbApplicationRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Başvuru kaydedilemedi." },
        { status: 400 }
      );
    }

    const application = mapApplicationRowToDomain(data, {
      currentUserId: actor.user?.id,
    });
    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action: "Yeni Sahiplenme Başvurusu Alındı",
      targetSummary: `${animalRow.name} · Aday: ${maskPersonName(input.applicantName)}`,
      severity: "info",
    });

    return jsonNoStore({ ok: true, application }, { status: 201 });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Başvuru işlenirken bir hata oluştu." },
      { status: 400 }
    );
  }
}
