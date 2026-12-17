import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { configured, publicKey, supabaseUrl } from "./env";

export const server = cache(async () => {
  const jar = await cookies();
  return createServerClient(supabaseUrl, publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try { for (const { name, value, options } of values) jar.set(name, value, options); }
        catch { /* Proxy refreshes sessions for Server Components. */ }
      },
    },
  });
});

export const session = cache(async () => {
  if (!configured) return null;
  const db = await server();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data: profile } = await db.from("profiles").select("username,status,role,created_at").eq("id", user.id).maybeSingle();
  return { db, user, profile };
});

export async function requireMember() {
  const auth = await session();
  if (!auth) redirect("/auth");
  if (auth.profile?.status !== "active") redirect("/account-status");
  return auth;
}

export function service() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!configured || !key) throw new Error("Account and project deletion require server configuration.");
  return createClient(supabaseUrl, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
