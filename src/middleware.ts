import { NextRequest } from "next/server";
import { handleSessionMiddleware } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return handleSessionMiddleware(request);
}

export const config = {
  matcher: ["/admin/:path*", "/hesabim/:path*"],
};
