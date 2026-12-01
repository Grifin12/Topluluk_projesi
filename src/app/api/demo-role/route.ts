import { z } from "zod";
import { DEMO_ROLE_COOKIE, signDemoRoleToken } from "@/lib/demo-auth";
import { isDemoAuthEnabled } from "@/lib/supabase/env";
import { jsonNoStore, verifySameOrigin } from "@/services/supabase-repository";

const roleSwitchSchema = z.object({
  role: z.enum(["member", "volunteer", "admin"]),
});

function shouldUseSecureCookie(request: Request): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const requestUrl = new URL(request.url);
  const isLocalhost =
    requestUrl.hostname === "localhost" || requestUrl.hostname === "127.0.0.1";
  const isHttps =
    forwardedProto === "https" || requestUrl.protocol === "https:";

  return isHttps || (process.env.NODE_ENV === "production" && !isLocalhost);
}

export async function POST(request: Request) {
  if (!isDemoAuthEnabled()) {
    return jsonNoStore(
      { ok: false, error: "Demo rol geçişi bu ortamda devre dışıdır." },
      { status: 403 }
    );
  }

  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı (Origin)." },
      { status: 403 }
    );
  }

  try {
    const rawBody: unknown = await request.json();
    const parsed = roleSwitchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return jsonNoStore(
        { ok: false, error: "Geçersiz rol seçimi." },
        { status: 400 }
      );
    }

    const token = await signDemoRoleToken(parsed.data.role);
    const response = jsonNoStore({ ok: true, role: parsed.data.role });
    response.cookies.set(DEMO_ROLE_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
      secure: shouldUseSecureCookie(request),
    });
    return response;
  } catch {
    return jsonNoStore(
      { ok: false, error: "İstek işlenemedi." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOrigin(request)) {
    return jsonNoStore(
      { ok: false, error: "Geçersiz istek kaynağı (Origin)." },
      { status: 403 }
    );
  }

  const response = jsonNoStore({ ok: true });
  response.cookies.delete(DEMO_ROLE_COOKIE);
  return response;
}
