import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import { DEMO_ROLE_COOKIE, verifyDemoRoleToken } from "@/lib/demo-auth";
import { getSupabaseConfig, isDemoAuthEnabled } from "@/lib/supabase/env";

export async function handleSessionMiddleware(
  request: NextRequest
): Promise<NextResponse> {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-supabase-user-id");
  requestHeaders.delete("x-demo-verified-role");
  const supabaseConfig = getSupabaseConfig();

  if (supabaseConfig) {
    let response = NextResponse.next({
      request: { headers: requestHeaders },
    });

    const supabase = createServerClient(
      supabaseConfig.url,
      supabaseConfig.anonKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet, headers) {
            for (const { name, value } of cookiesToSet) {
              request.cookies.set(name, value);
            }
            response = NextResponse.next({
              request: { headers: requestHeaders },
            });
            for (const { name, value, options } of cookiesToSet) {
              response.cookies.set(name, value, options);
            }
            for (const [key, value] of Object.entries(headers)) {
              response.headers.set(key, value);
            }
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      requestHeaders.set("x-supabase-user-id", user.id);
      const prevCookies = response.cookies.getAll();
      const prevHeaders = new Headers(response.headers);
      response = NextResponse.next({
        request: { headers: requestHeaders },
      });
      prevHeaders.forEach((value, key) => {
        response.headers.set(key, value);
      });
      for (const cookie of prevCookies) {
        response.cookies.set(cookie);
      }
    }
    if (request.cookies.has(DEMO_ROLE_COOKIE)) {
      response.cookies.delete(DEMO_ROLE_COOKIE);
    }
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  }

  const token = request.cookies.get(DEMO_ROLE_COOKIE)?.value;
  const demoEnabled = isDemoAuthEnabled();
  const verifiedRole = demoEnabled
    ? await verifyDemoRoleToken(token)
    : "guest";

  requestHeaders.set("x-demo-verified-role", verifiedRole);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");

  if (token && (!demoEnabled || verifiedRole === "guest")) {
    response.cookies.delete(DEMO_ROLE_COOKIE);
  }

  return response;
}
