import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { configured } from "@/lib/supabase/env";
import { server } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const url = (path: string) => new URL(path, request.nextUrl.origin);
  if (!configured) return NextResponse.redirect(url("/auth"));
  const db = await server();
  const hash = params.get("token_hash"), code = params.get("code");
  const type = params.get("type");
  if (hash && (type === "email" || type === "signup" || type === "recovery")) {
    const { error } = await db.auth.verifyOtp({ type: type as EmailOtpType, token_hash: hash });
    if (!error) return NextResponse.redirect(url(type === "recovery" ? "/auth?mode=update" : "/dashboard"));
  }
  if (code) {
    const { error } = await db.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(url("/dashboard"));
  }
  return NextResponse.redirect(url("/auth?error=link"));
}
