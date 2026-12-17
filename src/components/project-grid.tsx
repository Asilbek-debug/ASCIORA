"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowDownToLine, ArrowUpRight, Copy, Ellipsis, FolderOpen, Heart, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { api, type ProjectCard } from "@/lib/projects";
import { presetsById } from "@/lib/config";
import { Shell, type Member } from "./shell";
import { usePreferences } from "./preferences";

export function ProjectGrid({ member, cards, favorites = false, error }: { member: Member; cards: ProjectCard[]; favorites?: boolean; error: boolean }) {
  const { t, language } = usePreferences();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const [mode, setMode] = useState<"rename" | "delete" | null>(null);
  const [target, setTarget] = useState<ProjectCard | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const title = favorites ? t("Favorites", "Saralanganlar") : t("My Projects", "Loyihalarim");
  const matches = cards.filter(p => (!favorites || p.favorite) && p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const run = async (body: object) => {
    if (busy) return;
    setBusy(true); setNotice("");
    try { await api(body); router.refresh(); setMode(null); setActive(""); }
    catch (e) { setNotice(e instanceof Error ? e.message : "Operation failed."); }
    finally { setBusy(false); }
  };
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!target) return;
    if (mode === "rename") void run({ op: "rename", id: target.id, name: new FormData(e.currentTarget).get("name") });
    else void run({ op: "delete", id: target.id });
  }
  return <Shell member={member} title={title}><main className="inner-page">
    <div className="page-heading"><div><h1>{title}</h1><p>{favorites ? t("Quick access to pinned artwork.", "Saralangan asarlarga tez kirish.") : t("Find and manage your saved animations.", "Saqlangan animatsiyalarni toping va boshqaring.")}</p></div><Link href="/studio?new=1" className="button primary"><Plus size={18} />{t("New project", "Yangi loyiha")}</Link></div>
    <label className="search-input"><Search size={18} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder={t("Search projects…", "Loyihalarni qidirish…")} aria-label={t("Search projects", "Loyihalarni qidirish")} /></label>
    {(notice || error) && !mode && <p className="notice error" role="alert">{notice || t("Some project data could not be loaded.", "Ayrim loyiha ma’lumotlari yuklanmadi.")}</p>}
    {!matches.length && <div className="panel empty"><FolderOpen size={29} /><h2>{query ? t("No matching projects", "Mos loyiha topilmadi") : favorites ? t("No favorites yet", "Saralanganlar hali yo‘q") : t("No projects yet", "Loyiha hali yo‘q")}</h2>{!query && <Link className="text-link" href={favorites ? "/projects" : "/studio"}>{favorites ? t("Browse projects", "Loyihalarni ko‘rish") : t("Open Studio", "Studiyani ochish")}</Link>}</div>}
    <div className="projects-grid">{matches.map(p => <article key={p.id} className="panel project-card">
      <Link className="project-thumb" href={`/studio?id=${p.id}`} style={{ backgroundImage: `url("${p.thumbnail ?? `/media/${p.preset_id}.webp`}")` }} aria-label={t("Open", "Ochish") + " " + p.name}><ArrowUpRight size={18} /></Link>
      <div className="project-caption"><div><h2>{p.name}</h2><p>{presetsById[p.preset_id]?.name} · {new Date(p.updated_at).toLocaleDateString(language)}</p></div>
        <button type="button" className={"icon-button " + (p.favorite ? "active-icon" : "")} aria-label={p.favorite ? t("Remove favorite", "Saralangandan olish") : t("Favorite", "Saralash")} aria-pressed={p.favorite} disabled={busy || p.deleting} onClick={() => void run({ op: "favorite", id: p.id, value: !p.favorite })}><Heart size={17} fill={p.favorite ? "currentColor" : "none"} /></button>
        <button type="button" className="icon-button" aria-label={t("Project actions", "Loyiha amallari")} aria-expanded={active === p.id} onClick={() => setActive(active === p.id ? "" : p.id)}><Ellipsis size={19} /></button>
      </div>
      {p.deleting && <p className="notice">{t("Deletion pending. Retry from the project menu.", "O‘chirish kutilmoqda. Loyiha menyusidan qayta urinib ko‘ring.")}</p>}
      {active === p.id && <div className="project-menu">
        {!p.deleting && <><Link href={`/studio?id=${p.id}`}><Pencil size={15} />{t("Open editor", "Tahrirlash")}</Link>
        <button type="button" onClick={() => { setNotice(""); setTarget(p); setMode("rename"); }}><Pencil size={15} />{t("Rename", "Nomini o‘zgartirish")}</button>
        <button type="button" disabled={busy} onClick={() => void run({ op: "duplicate", id: p.id, target: crypto.randomUUID() })}><Copy size={15} />{t("Duplicate", "Nusxalash")}</button>
        <Link href={`/studio?id=${p.id}&export=1`}><ArrowDownToLine size={15} />{t("Export", "Eksport")}</Link></>}
        <button type="button" className="danger" onClick={() => { setNotice(""); setTarget(p); setMode("delete"); }}><Trash2 size={15} />{t("Delete", "O‘chirish")}</button>
      </div>}
    </article>)}</div>
    {mode && target && <div className="overlay"><form className="dialog open-dialog stack" role="dialog" aria-modal="true" onSubmit={submit}>
      <div className="dialog-head"><h2>{mode === "rename" ? t("Rename project", "Loyiha nomini o‘zgartirish") : t("Delete project", "Loyihani o‘chirish")}</h2><button type="button" className="icon-button" aria-label={t("Close", "Yopish")} onClick={() => setMode(null)}><X size={18} /></button></div>
      {mode === "rename" ? <label className="field"><span>{t("Project name", "Loyiha nomi")}</span><input name="name" required minLength={1} maxLength={100} defaultValue={target.name} /></label> : <p>{t("Delete its original image and all saved versions?", "Asl rasm va saqlangan barcha versiyalar o‘chirilsinmi?")} <strong>{target.name}</strong></p>}
      {notice && <p className="notice error" role="alert">{notice}</p>}
      <div className="dialog-actions"><button className="button" type="button" onClick={() => setMode(null)}>{t("Cancel", "Bekor qilish")}</button><button className={"button " + (mode === "delete" ? "danger" : "primary")} disabled={busy}>{mode === "delete" ? t("Delete", "O‘chirish") : t("Save", "Saqlash")}</button></div>
    </form></div>}
  </main></Shell>;
}
