"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react";
import { useRouter } from "next/navigation";
import { browser } from "@/lib/supabase/client";
import { localError } from "@/lib/local-error";
import { authHeadings } from "@/lib/brand";

export function AuthForm({ configured, mode, linkError, google }: { configured: boolean; mode: keyof typeof authHeadings; linkError: boolean; google: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(linkError);
  const signup = mode === "signup", forgot = mode === "forgot", update = mode === "update";
  function report(value: string, failure: boolean) { setMessage(value); setError(failure); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || busy) return;
    setBusy(true);
    setMessage(""); setError(false);
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") ?? "").trim();
    const username = String(fields.get("username") ?? "").trim();
    const password = String(fields.get("password") ?? "");
    if (signup && !username) {
      report("Foydalanuvchi nomini kiriting.", true);
      setBusy(false);
      return;
    }
    if ((signup || update) && password !== fields.get("confirmation")) {
      report("Kiritilgan parollar bir-biriga mos kelmadi.", true);
      setBusy(false);
      return;
    }
    const auth = browser().auth;
    const redirectTo = location.origin + "/auth/callback";
    try {
      if (signup) {
        const result = await auth.signUp({ email, password, options: { emailRedirectTo: redirectTo, data: { username } } });
        if (result.error) throw result.error;
        if (result.data.session) { router.replace("/dashboard"); router.refresh(); }
        else report("Tasdiqlash havolasi elektron pochtangizga yuborildi. Hisobni faollashtirish uchun havolani oching.", false);
      } else if (forgot) {
        const result = await auth.resetPasswordForEmail(email, { redirectTo });
        if (result.error) throw result.error;
        report("Agar bu manzil ro‘yxatdan o‘tgan bo‘lsa, unga parolni tiklash havolasi yuborildi.", false);
      } else if (update) {
        const result = await auth.updateUser({ password });
        if (result.error) throw result.error;
        router.replace("/dashboard"); router.refresh();
      } else {
        const result = await auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        router.replace("/dashboard"); router.refresh();
      }
    } catch (err) { report(localError(err, "So‘rovni bajarib bo‘lmadi. Birozdan keyin yana urinib ko‘ring."), true); }
    finally { setBusy(false); }
  }
  async function signInWithGoogle() {
    if (!configured || busy) return;
    setBusy(true);
    const { error } = await browser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/auth/callback" } });
    if (error) { report(localError(error, "Google orqali tizimga kirib bo‘lmadi."), true); setBusy(false); }
  }

  return <main className="auth-page">
    <div className="auth-layout">
      <div className="panel auth-card">
        <div className="source-icon"><LockKeyhole size={20} /></div>
        <h1>{authHeadings[mode]}</h1>
        <p className="muted">Loyihalaringizni saqlang va ularga istalgan payt qayting.</p>
        {!configured && <p className="notice">Hisobga kirish xizmati hali ulanmagan.</p>}
        {error && linkError && !message && <p className="notice error" role="alert">Havolaning muddati tugagan yoki u avval ishlatilgan.</p>}
        {message && <p className={"notice " + (error ? "error" : "")} role={error ? "alert" : "status"}>{message}</p>}
        <form className="stack" onSubmit={submit}>
          {signup && <label className="field"><span>Foydalanuvchi nomi</span><input name="username" maxLength={50} required autoComplete="nickname" /></label>}
          {!update && <label className="field"><span>Elektron pochta manzili</span><input type="email" name="email" required autoComplete="email" /></label>}
          {!forgot && <label className="field"><span>Parol</span><input type="password" name="password" minLength={signup || update ? 8 : 1} maxLength={128} required autoComplete={signup || update ? "new-password" : "current-password"} /></label>}
          {(signup || update) && <label className="field"><span>Parolni takrorlang</span><input type="password" name="confirmation" minLength={8} maxLength={128} required autoComplete="new-password" /></label>}
          {mode === "signin" && <Link href="/auth?mode=forgot" className="text-link align-end">Parolni unutdingizmi?</Link>}
          {signup && <p className="muted">Ro‘yxatdan o‘tishdan oldin <Link href="/terms" className="text-link">foydalanish shartlari</Link> va <Link href="/privacy" className="text-link">maxfiylik siyosati</Link> bilan tanishing.</p>}
          <button className="button primary" type="submit" disabled={!configured || busy}>{busy ? "So‘rov yuborilmoqda…" : authHeadings[mode]}<ArrowRight size={17} /></button>
        </form>
        {google && !forgot && !update && <button className="button" type="button" onClick={() => void signInWithGoogle()} disabled={!configured || busy}>Google bilan davom etish</button>}
        <div className="auth-links">{mode === "signin" ? <Link href="/auth?mode=signup" className="text-link">{authHeadings.signup}</Link> : <Link href="/auth" className="text-link">{authHeadings.signin}</Link>}
          <Link href="/" className="text-link"><ArrowLeft size={14} />Bosh sahifaga qaytish</Link></div>
      </div>
      <div className="auth-art" aria-hidden="true"><span>0123456789<br />abcdefghij<br />klmnopqrst<br />uvwxyz0101</span></div>
    </div>
  </main>;
}
