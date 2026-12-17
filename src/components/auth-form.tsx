"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { usePreferences } from "./preferences";
import { browser } from "@/lib/supabase/client";
import { localError } from "@/lib/local-error";

export function AuthForm({ configured, initial, linkError, google }: { configured: boolean; initial?: string; linkError: boolean; google: boolean }) {
  const { t } = usePreferences();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "update">(initial === "update" || initial === "signup" || initial === "forgot" ? initial : "signin");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(linkError);
  const signup = mode === "signup", forgot = mode === "forgot", update = mode === "update";
  const headings = { signin: t("Sign in", "Kirish"), signup: t("Create an account", "Akkaunt yaratish"), forgot: t("Reset password", "Parolni tiklash"), update: t("Choose a new password", "Yangi parolni tanlang") };
  function change(value: keyof typeof headings) { setMode(value); setMessage(""); setError(false); }
  function report(value: string, failure: boolean) { setMessage(value); setError(failure); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || busy) return;
    setBusy(true);
    setMessage(""); setError(false);
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if ((signup || update) && password !== fields.get("confirmation")) {
      report(t("The passwords do not match.", "Parollar bir xil emas."), true);
      setBusy(false);
      return;
    }
    const auth = browser().auth;
    const redirectTo = location.origin + "/auth/callback";
    try {
      if (signup) {
        const result = await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo, data: { username: String(fields.get("username") ?? "").trim() } } });
        if (result.error) throw result.error;
        if (result.data.session) { router.replace("/dashboard"); router.refresh(); }
        else report(t("Check your email to confirm your account.", "Akkauntni tasdiqlash uchun emailingizni tekshiring."), false);
      } else if (forgot) {
        const result = await auth.resetPasswordForEmail(email, { redirectTo });
        if (result.error) throw result.error;
        report(t("If the address is registered, you’ll receive a reset email.", "Manzil ro‘yxatdan o‘tgan bo‘lsa, tiklash xati yuboriladi."), false);
      } else if (update) {
        const result = await auth.updateUser({ password });
        if (result.error) throw result.error;
        router.replace("/dashboard"); router.refresh();
      } else {
        const result = await auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        router.replace("/dashboard"); router.refresh();
      }
    } catch (err) { report(localError(err, "Authentication failed.", "Kirish amalga oshmadi."), true); }
    finally { setBusy(false); }
  }
  async function signInWithGoogle() {
    if (!configured || busy) return;
    setBusy(true);
    const { error } = await browser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/auth/callback" } });
    if (error) { report(localError(error, "Google sign-in failed.", "Google orqali kirib bo‘lmadi."), true); setBusy(false); }
  }

  return <main className="auth-page">
    <div className="auth-layout">
      <div className="panel auth-card">
        <div className="source-icon"><LockKeyhole size={20} /></div>
        <h1>{headings[mode]}</h1>
        <p className="muted">{t("Your projects, renders and motion presets in one workspace.", "Loyihalar, renderlar va shablonlar bitta ish maydonida.")}</p>
        {!configured && <p className="notice">{t("Cloud sign-in will be available when Supabase is connected.", "Supabase ulangach akkauntga kirish mumkin bo‘ladi.")}</p>}
        {error && linkError && !message && <p className="notice error" role="alert">{t("This link has expired or was already used.", "Havola eskirgan yoki undan foydalanilgan.")}</p>}
        {message && <p className={"notice " + (error ? "error" : "")} role={error ? "alert" : "status"}>{message}</p>}
        <form className="stack" onSubmit={submit}>
          {signup && <label className="field"><span>{t("Username", "Foydalanuvchi nomi")}</span><input name="username" maxLength={50} required autoComplete="nickname" /></label>}
          {!update && <label className="field"><span>{t("Email address", "Email manzili")}</span><input type="email" name="email" required autoComplete="email" /></label>}
          {!forgot && <label className="field"><span>{t("Password", "Parol")}</span><input type="password" name="password" minLength={signup || update ? 8 : 1} maxLength={128} required autoComplete={signup || update ? "new-password" : "current-password"} /></label>}
          {(signup || update) && <label className="field"><span>{t("Confirm password", "Parolni tasdiqlang")}</span><input type="password" name="confirmation" minLength={8} maxLength={128} required autoComplete="new-password" /></label>}
          {mode === "signin" && <button type="button" className="text-link align-end" onClick={() => change("forgot")}>{t("Forgot password?", "Parol esdan chiqdimi?")}</button>}
          {signup && <p className="muted">{t("By signing up, you agree to the terms and privacy policy.", "Akkaunt yaratish orqali shartlar va maxfiylik siyosatiga rozilik bildirasiz.")} <Link href="/terms"><ArrowUpRight size={14} /></Link></p>}
          <button className="button primary" type="submit" disabled={!configured || busy}>{busy ? t("Please wait…", "Kuting…") : headings[mode]}<ArrowRight size={17} /></button>
        </form>
        {google && !forgot && !update && <button className="button" type="button" onClick={() => void signInWithGoogle()} disabled={!configured || busy}>{t("Continue with Google", "Google bilan davom etish")}</button>}
        <div className="auth-links">{mode === "signin" ? <button type="button" className="text-link" onClick={() => change("signup")}>{headings.signup}</button> : <button type="button" className="text-link" onClick={() => change("signin")}>{headings.signin}</button>}
          <Link href="/" className="text-link"><ArrowLeft size={14} />{t("Back to studio", "Studiyaga qaytish")}</Link></div>
      </div>
      <div className="auth-art" aria-hidden="true"><span>0123456789<br />abcdefghij<br />klmnopqrst<br />uvwxyz0101</span></div>
    </div>
  </main>;
}
