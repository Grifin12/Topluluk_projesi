import { z } from "zod";
import { maskEmailAddress, maskPersonName } from "@/lib/security";
import {
  DbKvkkDeletionRequestRow,
  DbProfileRow,
  getServerActorContext,
  jsonNoStore,
  mapKvkkRequestRowToDomain,
  mapProfileRowToUser,
  requireRole,
  requireSupabaseReady,
  verifySameOrigin,
  writeSupabaseAuditLog,
} from "@/services/supabase-repository";

const updateUserRoleSchema = z.object({
  userId: z.string().uuid("Geçersiz kullanıcı kimliği."),
  role: z.enum(["member", "volunteer", "admin"]),
});

export async function GET() {
  const actor = await getServerActorContext();
  const notReady = requireSupabaseReady(actor);
  if (notReady) return notReady;

  const denied = requireRole(actor, ["admin"]);
  if (denied) return denied;

  try {
    const [usersRes, kvkkRes] = await Promise.all([
      actor.supabase!
        .from("profiles")
        .select(
          "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
        )
        .order("created_at", { ascending: true }),
      actor.supabase!
        .from("kvkk_deletion_requests")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (usersRes.error) {
      return jsonNoStore(
        { ok: false, error: "Kullanıcı listesi alınamadı." },
        { status: 500 }
      );
    }

    return jsonNoStore({
      ok: true,
      users: (usersRes.data ?? []).map((row) =>
        mapProfileRowToUser(row as DbProfileRow)
      ),
      kvkkRequests: (kvkkRes.data ?? []).map((row) =>
        mapKvkkRequestRowToDomain(row as DbKvkkDeletionRequestRow)
      ),
    });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Yönetim kullanıcı verileri yüklenemedi." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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
    const parsed = updateUserRoleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error:
            parsed.error.issues[0]?.message ?? "Rol güncelleme verisi geçersiz.",
        },
        { status: 400 }
      );
    }

    const { userId, role } = parsed.data;
    if (userId === actor.user?.id && role !== "admin") {
      return jsonNoStore(
        {
          ok: false,
          error: "Kendi yönetici yetkinizi bu ekrandan düşüremezsiniz.",
        },
        { status: 400 }
      );
    }

    const { data, error } = await actor.supabase!
      .from("profiles")
      .update({ role })
      .eq("id", userId)
      .select(
        "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
      )
      .maybeSingle<DbProfileRow>();

    if (error || !data) {
      return jsonNoStore(
        { ok: false, error: "Kullanıcı rolü güncellenemedi veya bulunamadı." },
        { status: 404 }
      );
    }

    const user = mapProfileRowToUser(data);
    await writeSupabaseAuditLog(actor, {
      category: "yetki",
      action: "Kullanıcı Rolü Güncellendi",
      targetSummary: `${maskPersonName(user.name)} (${user.email ? maskEmailAddress(user.email) : "üye"}) -> ${role}`,
      severity: "critical",
    });

    return jsonNoStore({ ok: true, user });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Kullanıcı rolü güncellenirken hata oluştu." },
      { status: 400 }
    );
  }
}
