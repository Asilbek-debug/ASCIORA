import { AuthForm } from "@/components/auth-form";
import { configured, googleEnabled } from "@/lib/supabase/env";
import { authHeadings, authMode } from "@/lib/brand";
import type { Metadata } from "next";

type AuthPageProps = { searchParams: Promise<{ mode?: string; error?: string }> };

export async function generateMetadata({ searchParams }: AuthPageProps): Promise<Metadata> {
  const mode = authMode((await searchParams).mode);
  return {
    title: authHeadings[mode],
    description: {
      signin: "ASCIORA hisobingizga kirib, saqlangan loyihalaringizni davom ettiring.",
      signup: "ASCIORA’da ro‘yxatdan o‘ting va birinchi ASCII animatsiyangizni yarating.",
      forgot: "Elektron pochta manzilingiz orqali ASCIORA hisobingiz parolini tiklang.",
      update: "ASCIORA hisobingiz uchun yangi parol o‘rnating.",
    }[mode],
  };
}

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const { mode, error } = await searchParams;
  return <AuthForm key={mode ?? error ?? "signin"} configured={configured} google={googleEnabled} mode={authMode(mode)} linkError={error === "link"} />;
}
