import { rehomingRequestSchema } from "@/lib/schemas/forms";
import { maskPersonName } from "@/lib/security";
import {
  DbRehomingRequestRow,
  getServerActorContext,
  jsonNoStore,
  mapRehomingRowToDomain,
  REHOMING_SELECT_COLUMNS,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["member", "volunteer", "admin"]);
  if (denied) return denied;

  try {
    const isStaff = actor.role === "volunteer" || actor.role === "admin";
    const query = actor.supabase!
      .from("rehoming_requests")
      .select(REHOMING_SELECT_COLUMNS)
      .order("created_at", { ascending: false });

    const { data, error } = isStaff
      ? await query
      : await query.eq("requester_id", actor.user!.id);

    if (error) {
      return jsonNoStore(
        { ok: false, error: "Yuva arama talepleri yüklenemedi." },
        { status: 500 }
      );
    }

    const maskContactPii = actor.role === "volunteer";
    const currentUserId = actor.user?.id;

    return jsonNoStore({
      ok: true,
      rehomingRequests: (data ?? []).map((row) =>
        mapRehomingRowToDomain(row as unknown as DbRehomingRequestRow, {
          maskContactPii,
          currentUserId,
        })
      ),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Talepler alınırken bir hata oluştu." },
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

  try {
    const rawBody: unknown = await request.json();
    const parsed = rehomingRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ??
            "Yuva arama talebi alanları geçersiz.",
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const dbClient = actor.user ? actor.supabase! : actor.adminClient;
    if (!dbClient) {
      return jsonNoStore(
        {
          ok: false,
          error: "Talep göndermek için giriş yapmanız gerekiyor.",
        },
        { status: 401 }
      );
    }

    const { data, error } = await dbClient
      .from("rehoming_requests")
      .insert({
        requester_id: actor.user?.id ?? null,
        owner_name: input.ownerName,
        owner_email: input.ownerEmail,
        owner_phone: input.ownerPhone,
        animal_name: input.animalName,
        species: input.species,
        age_months: input.ageMonths,
        gender: input.gender,
        size_label: input.sizeLabel,
        location_note: input.locationNote,
        sterilized: input.sterilized,
        vaccinated: input.vaccinated,
        vaccines: input.vaccines ?? [],
        has_microchip: input.hasMicrochip ?? false,
        has_passport: input.hasPassport ?? false,
        energy_level: input.energyLevel ?? "orta",
        special_care_note: input.specialCareNote ?? null,
        cat_friendly: input.catFriendly,
        dog_friendly: input.dogFriendly,
        apartment_friendly: input.apartmentFriendly,
        urgency: input.urgency,
        rehoming_reason: input.rehomingReason,
        temperament_summary: input.temperamentSummary,
        story: input.story,
        gallery_urls: input.galleryUrls ?? [],
        kvkk_consent: input.kvkkConsent,
        status: "incelemede",
      })
      .select(REHOMING_SELECT_COLUMNS)
      .single<DbRehomingRequestRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Yuva arama talebi kaydedilemedi." },
        { status: 400 }
      );
    }

    const rehomingRequest = mapRehomingRowToDomain(data, {
      currentUserId: actor.user?.id,
    });
    await writeSupabaseAuditLog(actor, {
      category: "sahiplendirme",
      action: "Yeni Yuva Arama Talebi Alındı",
      targetSummary: `${input.animalName} · Talep Eden: ${maskPersonName(input.ownerName)}`,
      severity: input.urgency === "acil" ? "warning" : "info",
    });

    return jsonNoStore(
      { ok: true, request: rehomingRequest, rehomingRequest },
      { status: 201 }
    );
  } catch {
    return jsonNoStore(
      { ok: false, error: "Yuva arama talebi işlenemedi." },
      { status: 400 }
    );
  }
}
