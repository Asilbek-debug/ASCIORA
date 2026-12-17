import { AuthForm } from "@/components/auth-form";
import { configured, googleEnabled } from "@/lib/supabase/env";

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string; error?: string }> }) {
  const { mode, error } = await searchParams;
  return <AuthForm configured={configured} google={googleEnabled} initial={mode} linkError={error === "link"} />;
}
