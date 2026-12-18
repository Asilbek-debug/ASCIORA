import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { configured } from "@/lib/supabase/env";
import { server } from "@/lib/supabase/server";

const redirect = (path: string) => new NextResponse(null, { status: 307, headers: { Location: path } });

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  if (!configured) return redirect("/auth");
  const db = await server();
  const hash = params.get("token_hash"), code = params.get("code");
  const type = params.get("type");
  if (hash && (type === "email" || type === "signup" || type === "recovery")) {
    const { error } = await db.auth.verifyOtp({ type: type as EmailOtpType, token_hash: hash });
    if (!error) return redirect(type === "recovery" ? "/auth?mode=update" : "/dashboard");
  }
  if (code) {
    let recovery = false;
    const { data: { subscription } } = db.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") recovery = true;
    });
    try {
      const { error } = await db.auth.exchangeCodeForSession(code);
      if (!error) return redirect(recovery ? "/auth?mode=update" : "/dashboard");
    } finally {
      subscription.unsubscribe();
    }
  }
  return redirect("/auth?error=link");
}
