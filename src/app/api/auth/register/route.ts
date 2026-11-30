import { demoRegisterSchema } from "@/lib/schemas/forms";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DbProfileRow,
  jsonNoStore,
  mapProfileRowToUser,
  verifySameOrigin,
} from "@/services/supabase-repository";
import type { DemoUser } from "@/types/domain";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  if (!isSupabaseConfigured()) {
    return jsonNoStore(
      { ok: false, error: "Supabase kayıt servisi etkin değil." },
      { status: 503 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = demoRegisterSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        {
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Kayıt formu geçersiz.",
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

    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          department: parsed.data.department ?? "",
        },
      },
    });

    if (error || !data.user) {
      return jsonNoStore(
        {
          ok: false,
          error: "Kayıt oluşturulamadı. Lütfen bilgilerinizi kontrol edin.",
        },
        { status: 400 }
      );
    }

    const requiresEmailConfirmation = !data.session;
    let user: DemoUser = {
      id: data.user.id,
      name: parsed.data.fullName,
      email: data.user.email ?? parsed.data.email,
      role: "member",
      department: parsed.data.department,
    };

    if (data.session) {
      const { data: profile } = await supabase
        .from("profiles")
        .select(
          "id, email, full_name, phone, university_department, role, preferences, created_at, updated_at"
        )
        .eq("id", data.user.id)
        .maybeSingle<DbProfileRow>();

      if (profile) {
        user = {
          ...mapProfileRowToUser({
            ...profile,
            email: profile.email ?? parsed.data.email,
          }),
          role: "member" as const,
        };
      }
    }

    return jsonNoStore(
      {
        ok: true,
        user,
        requiresEmailConfirmation,
      },
      { status: 201 }
    );
  } catch {
    return jsonNoStore(
      { ok: false, error: "Kayıt işlemi sırasında bir hata oluştu." },
      { status: 400 }
    );
  }
}
