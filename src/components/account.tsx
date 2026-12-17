"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Globe2, Moon, Shield, Star, Sun, Trash2 } from "lucide-react";
import { api, type Rating } from "@/lib/projects";
import { browser } from "@/lib/supabase/client";
import { Logo, Shell, type Member } from "./shell";
import { usePreferences } from "./preferences";

export function AccountStatus({ deleting }: { deleting: boolean }) {
  const { t } = usePreferences();
  const [error, setError] = useState("");
  const router = useRouter();
  return <main className="auth-page"><div className="auth-header"><Logo /></div><section className="panel auth-card account-status">
    <Shield size={28} /><h1>{deleting ? t("Resume account deletion", "Akkauntni o‘chirishni davom ettirish") : t("Account access restricted", "Akkauntga kirish cheklangan")}</h1>
    {error && <p className="notice error" role="alert">{error}</p>}
    {deleting && <button className="button danger" type="button" onClick={() => { void api({ op: "delete-account", confirmation: "DELETE" }).then(() => { router.replace("/"); router.refresh(); }).catch(e => setError(e.message)); }}>{t("Finish deletion", "O‘chirishni yakunlash")}</button>}
    <button className="button" type="button" onClick={() => { void browser().auth.signOut({ scope: "local" }).then(({ error }) => { if (error) setError(error.message); else { router.replace("/"); router.refresh(); } }); }}>{t("Sign out", "Chiqish")}</button>
  </section></main>;
}

export function AccountPage({ member, settings, email, date, initialRating, initialScore, count }: {
  member: Member; settings?: boolean; email: string; date: string; initialRating: Rating | null; initialScore: number; count: number;
}) {
  const { t, theme, setTheme, language, setLanguage } = usePreferences();
  const router = useRouter();
  const title = settings ? t("Settings", "Sozlamalar") : t("Profile", "Profil");
  const [rating, setRating] = useState(initialRating);
  const [score, setScore] = useState(initialScore);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState(false);
  const [remove, setRemove] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true); setMessage(""); setFailure(false);
    try { await fn(); }
    catch (error) { setFailure(true); setMessage(error instanceof Error ? error.message : "Operation failed."); }
    finally { setBusy(false); }
  };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("username");
    void run(async () => { await api({ op: "username", name }); setMessage(t("Profile updated.", "Profil yangilandi.")); router.refresh(); });
  }
  function removeAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const confirmation = new FormData(event.currentTarget).get("confirmation");
    void run(async () => { await api({ op: "delete-account", confirmation }); router.replace("/"); router.refresh(); });
  }
  return <Shell member={member} title={title}><main className="inner-page account-page">
    <div className="page-heading"><div><h1>{title}</h1><p>{settings ? t("Make the workspace yours.", "Ish maydonini moslang.") : email}</p></div></div>
    {message && <p className={"notice " + (failure ? "error" : "")} role={failure ? "alert" : "status"}>{message}</p>}
    {settings ? <section className="panel inset stack"><h2>{t("Preferences", "Tanlovlar")}</h2>
      <div className="setting-row"><span>{theme === "light" ? <Sun size={18} /> : <Moon size={18} />}{t("Appearance", "Ko‘rinish")}</span><select aria-label={t("Appearance", "Ko‘rinish")} value={theme} onChange={e => setTheme(e.target.value as "dark" | "light")}><option value="dark">{t("Dark", "Qorong‘i")}</option><option value="light">{t("Light", "Yorug‘")}</option></select></div>
      <div className="setting-row"><span><Globe2 size={18} />{t("Language", "Til")}</span><select aria-label={t("Language", "Til")} value={language} onChange={e => setLanguage(e.target.value as "en" | "uz")}><option value="en">English</option><option value="uz">O‘zbekcha</option></select></div>
      <div className="setting-row"><Link href="/privacy" className="text-link">{t("Privacy policy", "Maxfiylik siyosati")}</Link><Link href="/terms" className="text-link">{t("Terms of use", "Foydalanish shartlari")}</Link></div>
    </section> : <section className="panel inset stack"><div className="setting-row"><span className="avatar big">{member.name.slice(0, 2).toUpperCase()}</span><div><strong>{member.name}</strong><p className="muted">{t("Joined", "Qo‘shilgan")} {new Date(date).toLocaleDateString(language)} · {count} {t("projects", "loyiha")}</p></div></div>
      <form className="stack" onSubmit={submit}><label className="field"><span>{t("Username", "Foydalanuvchi nomi")}</span><input name="username" defaultValue={member.name} maxLength={50} required /></label><button className="button primary" disabled={busy}>{t("Save profile", "Profilni saqlash")}</button></form>
      <Link href="/auth?mode=forgot" className="text-link">{t("Reset password", "Parolni tiklash")}</Link>
    </section>}
    <section className="panel inset stack"><h2>{t("Rate KREYX Studio", "KREYX Studio’ni baholang")}</h2><div className="star-row">{[1,2,3,4,5].map(n => <button key={n} type="button" className="icon-button" aria-label={t(`Rate ${n} stars`, `${n} yulduz berish`)} aria-pressed={score === n} disabled={busy} onClick={() => void run(async () => { const next = await api<Rating>({ op: "rating", score: n }); setRating(next); setScore(n); })}><Star size={22} fill={score >= n ? "currentColor" : "none"} /></button>)}</div>
      {rating && <><p>{rating.average.toFixed(2)} / 5 · {rating.total} {t("ratings", "baho")}</p><div className="rating-breakdown">{rating.counts.map((amount, i) => <div className="rating-line" key={i}><span>{i + 1} ★</span><meter min={0} max={Math.max(1, rating.total)} value={amount} aria-label={t(`${i + 1} stars`, `${i + 1} yulduz`)} /><span>{amount}</span></div>)}</div></>}
    </section>
    {!settings && <section className="panel inset stack"><h2>{t("Delete account", "Akkauntni o‘chirish")}</h2><p className="muted">{t("This deletes the account, originals, projects and their version history.", "Akkaunt, asl rasmlar, loyihalar va versiyalar tarixi o‘chiriladi.")}</p>
      {!remove ? <button type="button" className="button danger" onClick={() => setRemove(true)}><Trash2 size={16} />{t("Delete account", "Akkauntni o‘chirish")}</button> :
        <form className="stack" onSubmit={removeAccount}><label className="field"><span>{t("Type DELETE to confirm", "Tasdiqlash uchun DELETE yozing")}</span><input name="confirmation" pattern="DELETE" required autoComplete="off" /></label><div className="dialog-actions"><button type="button" className="button" onClick={() => setRemove(false)}>{t("Cancel", "Bekor qilish")}</button><button className="button danger" disabled={busy}>{t("Permanently delete", "Butunlay o‘chirish")}</button></div></form>}
    </section>}
  </main></Shell>;
}
