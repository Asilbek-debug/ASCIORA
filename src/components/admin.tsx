"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Activity, CalendarDays, Clapperboard, CloudDownload, FolderOpen, Search, ShieldCheck, Star, Users } from "lucide-react";
import { api, type Rating } from "@/lib/projects";
import { Shell, type Member } from "./shell";
import { usePreferences } from "./preferences";

export type Overview = { users: number; signups: number; active: number; projects: number; exports: number; today: number; month: number; rating: Rating; presets: { name: string; total: number }[] };
export type AdminUser = { id: string; username: string; email: string; created_at: string; last_active: string | null; projects: number; score: number | null; role: string; status: string };

export function Admin({ member, stats, users, current, query, filter }: { member: Member; stats: Overview; users: AdminUser[]; current: number; query: string; filter: string }) {
  const { t, language } = usePreferences();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const labels = [
    [t("Registered users", "Ro‘yxatdan o‘tganlar"), stats.users, Users],
    [t("New today", "Bugungi yangi akkauntlar"), stats.signups, CalendarDays],
    [t("Active in 30 days", "30 kunda faol"), stats.active, Activity],
    [t("Saved projects", "Saqlangan loyihalar"), stats.projects, FolderOpen],
    [t("Completed exports", "Tugallangan eksportlar"), stats.exports, CloudDownload],
    [t("Visits today", "Bugungi tashriflar"), stats.today, CalendarDays],
    [t("Visits this month", "Oylik tashriflar"), stats.month, CalendarDays],
    [t("Average rating", "O‘rtacha baho"), stats.rating.average.toFixed(2), Star],
  ] as const;
  const date = (value: string | null) => value ? new Date(value).toLocaleString(language) : "—";
  const page = (n: number) => "/admin?" + new URLSearchParams({ query, filter, page: String(n) });
  function update(user: AdminUser) {
    setBusy(true); setMessage("");
    void api({ op: "admin-status", id: user.id, blocked: user.status === "active" }).then(() => router.refresh()).catch(e => setMessage(e.message)).finally(() => setBusy(false));
  }
  return <Shell member={member} title="Admin"><main className="inner-page">
    <div className="page-heading"><div><div className="heading-kicker"><ShieldCheck size={15} />{t("Administration", "Boshqaruv")}</div><h1>{t("Platform overview", "Platforma statistikasi")}</h1><p>{t("Visits count one signed-in workspace visit per user per UTC day.", "Tashriflar UTC bo‘yicha har akkaunt uchun kuniga bir marta hisoblanadi.")}</p></div></div>
    <section className="metric-grid" aria-label={t("Platform metrics", "Platforma metrikalari")}>{labels.map(([label, value, Icon]) => <div key={label} className="panel metric"><Icon size={18} /><strong>{value}</strong><span>{label}</span></div>)}</section>
    <div className="admin-summaries"><section className="panel inset stack"><h2><Clapperboard size={17} />{t("Presets in saved projects", "Saqlangan loyihalardagi shablonlar")}</h2>{stats.presets.map(p => <div className="rating-line" key={p.name}><span>{p.name}</span><meter min={0} max={Math.max(1, stats.projects)} value={p.total} aria-label={p.name} /><span>{p.total}</span></div>)}</section>
    <section className="panel inset stack"><h2><Star size={17} />{t("Rating distribution", "Baholar taqsimoti")}</h2><p className="muted">{stats.rating.total} {t("ratings", "baho")}</p>{stats.rating.counts.map((count, i) => <div className="rating-line" key={i}><span>{i + 1} ★</span><meter min={0} max={Math.max(1, stats.rating.total)} value={count} aria-label={String(i + 1)} /><span>{count}</span></div>)}</section></div>
    <section className="panel inset stack"><h2>{t("Users", "Foydalanuvchilar")}</h2>
      <form className="admin-search"><label className="search-input"><Search size={17} /><input name="query" defaultValue={query} maxLength={100} placeholder={t("Username or email", "Nomi yoki email")} aria-label={t("Username or email", "Nomi yoki email")} /></label><select name="filter" defaultValue={filter} aria-label={t("Account status", "Akkaunt holati")}><option value="">{t("All statuses", "Barcha holatlar")}</option><option value="active">{t("Active", "Faol")}</option><option value="blocked">{t("Blocked", "Bloklangan")}</option><option value="deleting">{t("Deleting", "O‘chirilmoqda")}</option></select><button className="button">{t("Search", "Qidirish")}</button></form>
      {message && <p className="notice error" role="alert">{message}</p>}
      <div className="table-scroll"><table><thead><tr>{[t("Username","Nomi"), "Email", t("Joined","Qo‘shilgan"), t("Last active","Oxirgi faollik"), t("Projects","Loyihalar"), t("Rating","Baho"), t("Status","Holat"), t("Action","Amal")].map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{users.map(u => <tr key={u.id}><td>{u.username}</td><td>{u.email}</td><td>{date(u.created_at)}</td><td>{date(u.last_active)}</td><td>{u.projects}</td><td>{u.score ?? "—"}</td><td>{({ active: t("Active","Faol"), blocked: t("Blocked","Bloklangan"), deleting: t("Deleting","O‘chirilmoqda") } as Record<string, string>)[u.status]}</td><td>{u.role !== "admin" && u.status !== "deleting" && <button className={"button compact " + (u.status === "active" ? "danger" : "")} onClick={() => update(u)} type="button" disabled={busy}>{u.status === "active" ? t("Block","Bloklash") : t("Enable","Faollashtirish")}</button>}</td></tr>)}</tbody></table></div>
      {!users.length && <p className="muted">{t("No matching users.", "Mos akkauntlar yo‘q.")}</p>}
      <div className="dialog-actions">{current > 0 && <Link href={page(current - 1)} className="button compact">{t("Previous","Oldingi")}</Link>}{users.length === 25 && <Link href={page(current + 1)} className="button compact">{t("Next","Keyingi")}</Link>}</div>
    </section>
  </main></Shell>;
}
