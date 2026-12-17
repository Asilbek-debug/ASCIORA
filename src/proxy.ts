import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { configured, publicKey, supabaseUrl } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!configured) return response;
  const db = createServerClient(supabaseUrl, publicKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });
  await db.auth.getClaims();
  return response;
}
export const config = { matcher: ["/", "/templates", "/terms", "/privacy", "/usage", "/auth", "/dashboard", "/studio/:path*", "/projects/:path*", "/favorites", "/profile", "/settings", "/admin", "/api/:path*", "/account-status"] };
