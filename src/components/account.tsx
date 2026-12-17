"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Moon, Shield, Sun, Trash2 } from "lucide-react";
import { api, type Rating } from "@/lib/projects";
import { browser } from "@/lib/supabase/client";
import { Shell, type Member } from "./shell";
import { usePreferences } from "./preferences";
import { RatingPanel } from "./rating-panel";
import { localError } from "@/lib/local-error";
import { formatDate, formatNumber } from "@/lib/uzbek-format";

const deletePrompt = "Tasdiqlash uchun O‘CHIRISH deb yozing.";
const deletePattern = "O[‘’ʻ']CHIRISH";

export function AccountStatus({ deleting }: { deleting: boolean }) {
  const [error, setError] = useState("");
  const router = useRouter();
  return <main className="auth-page"><section className="panel auth-card account-status">
    <Shield size={28} /><h1>{deleting ? "Hisobni o‘chirishni davom ettirish" : "Hisobga kirish cheklangan"}</h1>
    {error && <p className="notice error" role="alert">{error}</p>}
    {deleting && <button className="button danger" type="button" onClick={() => { void api({ op: "delete-account", confirmation: "DELETE" }).then(() => { router.replace("/"); router.refresh(); }).catch(e => setError(localError(e))); }}>O‘chirishni yakunlash</button>}
    <button className="button" type="button" onClick={() => { void browser().auth.signOut({ scope: "local" }).then(({ error }) => { if (error) setError(localError(error, "Hisobdan chiqib bo‘lmadi.")); else { router.replace("/"); router.refresh(); } }); }}>Chiqish</button>
  </section></main>;
}

export function AccountPage({ member, settings, email, date, initialRating, initialScore, count }: {
  member: Member; settings?: boolean; email: string; date: string; initialRating: Rating | null; initialScore: number; count: number;
}) {
  const { theme, setTheme } = usePreferences();
  const router = useRouter();
  const title = settings ? "Sozlamalar" : "Shaxsiy profil";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState(false);
  const [remove, setRemove] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setMessage(""); setFailure(false);
    try { await fn(); }
    catch (error) { setFailure(true); setMessage(localError(error)); }
    finally { setBusy(false); }
  };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("username") ?? "").trim();
    if (!name) { setFailure(true); setMessage("Foydalanuvchi nomini kiriting."); return; }
    void run(async () => { await api({ op: "username", name }); setMessage("Profil yangilandi."); router.refresh(); });
  }
  function removeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const confirmation = String(new FormData(event.currentTarget).get("confirmation") ?? "");
    if (!new RegExp(`^${deletePattern}$`).test(confirmation)) {
      setFailure(true); setMessage(deletePrompt); return;
    }
    void run(async () => { await api({ op: "delete-account", confirmation: "DELETE" }); router.replace("/"); router.refresh(); });
  }
  return <Shell member={member} title={title}><main className="inner-page account-page">
    <div className="page-heading"><div><h1>{title}</h1><p>{settings ? "Studiya ko‘rinishini o‘zingizga moslang." : email}</p></div></div>
    {message && <p className={"notice " + (failure ? "error" : "")} role={failure ? "alert" : "status"}>{message}</p>}
    {settings ? <section className="panel inset stack"><h2>Ko‘rinish</h2>
      <div className="setting-row"><span>{theme === "light" ? <Sun size={18} /> : <Moon size={18} />}Ko‘rinish</span><select aria-label="Ko‘rinish" value={theme} onChange={e => setTheme(e.target.value as "dark" | "light")}><option value="dark">Qorong‘i mavzu</option><option value="light">Yorug‘ mavzu</option></select></div>
      <div className="setting-row"><Link href="/privacy" className="text-link">Maxfiylik siyosati</Link><Link href="/terms" className="text-link">Foydalanish shartlari</Link></div>
    </section> : <section className="panel inset stack"><div className="setting-row"><span className="avatar big">{member.name.slice(0, 2).toUpperCase()}</span><div><strong>{member.name}</strong><p className="muted">Ro‘yxatdan o‘tgan sana: {formatDate(date)} · {formatNumber(count)} ta loyiha</p></div></div>
      <form className="stack" onSubmit={submit}><label className="field"><span>Foydalanuvchi nomi</span><input name="username" defaultValue={member.name} maxLength={50} required /></label><button className="button primary" disabled={busy}>Profilni saqlash</button></form>
      <Link href="/auth?mode=forgot" className="text-link">Parolni tiklash</Link>
    </section>}
    <RatingPanel initialRating={initialRating} initialScore={initialScore} />
    {!settings && <section className="panel inset stack"><h2>Hisobni o‘chirish</h2><p className="muted">Hisobingiz, asl rasmlaringiz, loyihalaringiz va ularning oldingi nusxalari butunlay o‘chiriladi.</p>
      {!remove ? <button type="button" className="button danger" onClick={() => setRemove(true)}><Trash2 size={16} />Hisobni o‘chirish</button> :
        <form className="stack" onSubmit={removeAccount}><label className="field"><span>{deletePrompt}</span><input name="confirmation" pattern={deletePattern} data-validation-message={deletePrompt} required autoComplete="off" /></label><div className="dialog-actions"><button type="button" className="button" onClick={() => setRemove(false)}>Bekor qilish</button><button className="button danger" disabled={busy}>Butunlay o‘chirish</button></div></form>}
    </section>}
  </main></Shell>;
}
