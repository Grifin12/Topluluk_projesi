import { demoLoginSchema } from "@/lib/schemas/forms";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DbProfileRow,
  jsonNoStore,
  mapProfileRowToUser,
  verifySameOrigin,
} from "@/services/supabase-repository";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  if (!isSupabaseConfigured()) {
    return jsonNoStore(
      { ok: false, error: "Supabase kimlik doğrulama etkin değil." },
      { status: 503 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = demoLoginSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Geçersiz giriş bilgileri.",
        },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return jsonNoStore(
        { ok: false, error: "Supabase istemcisi başlatılamadı." },
        { status: 503 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.user) {
      return jsonNoStore(
        { ok: false, error: "E-posta adresi veya şifre hatalı." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select(
        "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
      )
      .eq("id", data.user.id)
      .maybeSingle<DbProfileRow>();

    const user = profile
      ? mapProfileRowToUser({
          ...profile,
          email: profile.email ?? data.user.email ?? "",
        })
      : {
          id: data.user.id,
          name: String(data.user.user_metadata?.full_name ?? "Topluluk Üyesi"),
          email: data.user.email ?? "",
          role: "member" as const,
        };

    return jsonNoStore({ ok: true, user });
  } catch {
    return jsonNoStore(
      { ok: false, error: "Giriş işlemi sırasında bir hata oluştu." },
      { status: 400 }
    );
  }
}
