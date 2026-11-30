import { DEMO_ROLE_COOKIE } from "@/lib/demo-auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { jsonNoStore, verifySameOrigin } from "@/services/supabase-repository";

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı." },
      { status: 403 }
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }

  const response = jsonNoStore({ ok: true });
  response.cookies.delete(DEMO_ROLE_COOKIE);
  return response;
}
