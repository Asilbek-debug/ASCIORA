"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { Activity, CalendarDays, Clapperboard, CloudDownload, FolderOpen, Search, Settings2, ShieldCheck, Star, Users } from "lucide-react";
import { api, type Rating } from "@/lib/projects";
import { Shell, type Member } from "./shell";
import { presetDisplayName } from "@/lib/config";
import { localError } from "@/lib/local-error";
import { formatDate, formatDateTime, formatDecimal, formatNumber } from "@/lib/uzbek-format";

export type Overview = {
  users: number; signups: number; active: number; daily_active: number; monthly_active: number;
  projects: number; exports: number; favorite_projects: number; versions: number; users_with_projects: number;
  today: number; month: number; rating: Rating; presets: { name: string; total: number; exports: number; favorites: number }[];
};
export type AdminUser = { id: string; username: string; email: string; created_at: string; last_active: string | null; projects: number; score: number | null; role: string; status: string };

export function Admin({ member, stats, users, current, query, filter, sort, ascending }: {
  member: Member; stats: Overview; users: AdminUser[]; current: number; query: string; filter: string; sort: string; ascending: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const labels = [
    ["Jami foydalanuvchilar", stats.users, Users],
    ["Bugun ro‘yxatdan o‘tganlar", stats.signups, CalendarDays],
    ["Bugun faol bo‘lganlar", stats.daily_active, Activity],
    ["Bu oyda faol bo‘lganlar", stats.monthly_active, Activity],
    ["Saqlangan loyihalar", stats.projects, FolderOpen],
    ["Eksport qilingan asarlar", stats.exports, CloudDownload],
    ["Bugungi tashriflar", stats.today, CalendarDays],
    ["Bu oydagi tashriflar", stats.month, CalendarDays],
    ["O‘rtacha baho", formatDecimal(stats.rating.average), Star],
  ] as const;
  const page = (n: number) => "/admin?" + new URLSearchParams({ query, filter, sort, direction: ascending ? "asc" : "desc", page: String(n) }) + "#users";
  function update(user: AdminUser) {
    setBusy(true); setMessage("");
    void api({ op: "admin-status", id: user.id, blocked: user.status === "active" }).then(() => router.refresh()).catch(e => setMessage(localError(e))).finally(() => setBusy(false));
  }
  return <Shell member={member} title="Ma’muriyat paneli"><main className="inner-page">
    <div className="page-heading anchor-heading" id="overview"><div><div className="heading-kicker"><ShieldCheck size={15} />Ma’muriyat</div><h1>Ma’muriyat paneli</h1><p>Tashriflar jahon vaqti (UTC) bo‘yicha har bir foydalanuvchi uchun kuniga bir marta sanaladi.</p></div></div>
    <div className="admin-layout">
      <nav className="panel admin-nav" aria-label="Ma’muriyat bo‘limlari">
        <a className="nav-item" href="#overview"><ShieldCheck size={16} />Umumiy ko‘rinish</a>
        <a className="nav-item" href="#users"><Users size={16} />Foydalanuvchilar</a>
        <a className="nav-item" href="#statistics"><Activity size={16} />Statistika</a>
        <a className="nav-item" href="#ratings"><Star size={16} />Baholar</a>
        <a className="nav-item" href="#project-statistics"><FolderOpen size={16} />Loyiha statistikasi</a>
        <a className="nav-item" href="#template-statistics"><Clapperboard size={16} />Shablon statistikasi</a>
        <Link className="nav-item" href="/settings"><Settings2 size={16} />Sozlamalar</Link>
      </nav>
      <div className="stack admin-content">
    <section className="metric-grid anchor-heading" id="statistics" aria-label="Platforma ko‘rsatkichlari">{labels.map(([label, value, Icon]) => <div key={label} className="panel metric"><Icon size={18} /><strong>{typeof value === "number" ? formatNumber(value) : value}</strong><span>{label}</span></div>)}</section>
    <section className="panel inset stack anchor-heading" id="project-statistics"><h2>Loyiha statistikasi</h2><dl className="stats-definition">
      <div><dt>Loyiha yaratgan foydalanuvchilar</dt><dd>{formatNumber(stats.users_with_projects)}</dd></div>
      <div><dt>Loyihalarning saqlangan nusxalari</dt><dd>{formatNumber(stats.versions)}</dd></div>
      <div><dt>Sevimli loyihalar</dt><dd>{formatNumber(stats.favorite_projects)}</dd></div>
    </dl></section>
    <div className="admin-summaries"><section className="panel inset stack anchor-heading" id="template-statistics"><h2><Clapperboard size={17} />Eng ko‘p ishlatilgan shablonlar</h2><div className="table-scroll"><table><thead><tr><th>Shablon</th><th>Loyihalar</th><th>Sevimlilar</th><th>Eksportlar</th></tr></thead><tbody>{stats.presets.map(item => <tr key={item.name}><td>{presetDisplayName(item.name)}</td><td>{formatNumber(item.total)}</td><td>{formatNumber(item.favorites)}</td><td>{formatNumber(item.exports)}</td></tr>)}</tbody></table></div></section>
    <section className="panel inset stack anchor-heading" id="ratings"><h2><Star size={17} />Baholar taqsimoti</h2><p className="muted">{formatNumber(stats.rating.total)} ta baho</p>{stats.rating.counts.map((count, i) => <div className="rating-line" key={i}><span>{i + 1} ★</span><meter min={0} max={Math.max(1, stats.rating.total)} value={count} aria-label={`${i + 1} yulduz`} /><span>{formatNumber(count)}</span></div>)}</section></div>
    <section className="panel inset stack anchor-heading" id="users"><h2>Foydalanuvchilar</h2>
      <form className="admin-search" action="/admin#users">
        <label className="search-input"><Search size={17} /><input name="query" defaultValue={query} maxLength={100} placeholder="Foydalanuvchi nomi yoki elektron pochta" aria-label="Foydalanuvchi nomi yoki elektron pochta" /></label>
        <select name="filter" defaultValue={filter} aria-label="Hisob holati"><option value="">Barcha holatlar</option><option value="active">Faol</option><option value="blocked">Kirish cheklangan</option><option value="deleting">O‘chirilmoqda</option></select>
        <select name="sort" defaultValue={sort} aria-label="Tartiblash mezoni"><option value="joined">Ro‘yxatdan o‘tgan sana</option><option value="username">Foydalanuvchi nomi</option><option value="active">So‘nggi faollik</option><option value="projects">Loyihalar soni</option><option value="rating">Baho</option></select>
        <select name="direction" defaultValue={ascending ? "asc" : "desc"} aria-label="Tartiblash yo‘nalishi"><option value="desc">Kamayish tartibida</option><option value="asc">O‘sish tartibida</option></select>
        <button className="button">Qidirish</button>
      </form>
      {message && <p className="notice error" role="alert">{message}</p>}
      <div className="table-scroll"><table><thead><tr>{["Foydalanuvchi nomi", "Elektron pochta", "Ro‘yxatdan o‘tgan sana", "So‘nggi faollik", "Loyihalar", "Baho", "Holat", "Amal"].map(label => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{users.map(u => <tr key={u.id}><td>{u.username}</td><td>{u.email}</td><td>{formatDate(u.created_at)}</td><td>{formatDateTime(u.last_active)}</td><td>{formatNumber(u.projects)}</td><td>{u.score ?? "—"}</td><td>{({ active: "Faol", blocked: "Kirish cheklangan", deleting: "O‘chirilmoqda" } as Record<string, string>)[u.status]}</td><td>{u.role !== "admin" && u.status !== "deleting" && <button className={"button compact " + (u.status === "active" ? "danger" : "")} onClick={() => update(u)} type="button" disabled={busy}>{u.status === "active" ? "Kirishni cheklash" : "Kirishni tiklash"}</button>}</td></tr>)}</tbody></table></div>
      {!users.length && <p className="muted">Mos foydalanuvchi topilmadi.</p>}
      <div className="dialog-actions">{current > 0 && <Link href={page(current - 1)} className="button compact">Oldingi sahifa</Link>}{users.length === 25 && <Link href={page(current + 1)} className="button compact">Keyingi sahifa</Link>}</div>
    </section>
      </div>
    </div>
  </main></Shell>;
}
