"use client";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, FolderOpen, Heart, Plus, Search } from "lucide-react";
import { useState } from "react";
import type { ProjectCard, Rating } from "@/lib/projects";
import { presetsById, type PresetId } from "@/lib/config";
import { Shell, type Member } from "./shell";
import { RatingPanel } from "./rating-panel";
import { usePreferences } from "./preferences";

export function Dashboard({ member, cards, pinned, rating, score, error }: {
  member: Member; cards: ProjectCard[]; pinned: PresetId[]; rating: Rating | null; score: number; error: boolean;
}) {
  const { t, language } = usePreferences();
  const [query, setQuery] = useState("");
  const filtered = cards.filter(card => card.name.toLowerCase().includes(query.trim().toLowerCase()) && !card.deleting);
  return <Shell member={member} title={t("Dashboard", "Boshqaruv")}>
    <main className="inner-page dashboard">
      <div className="page-heading"><div><h1>{t("Dashboard", "Boshqaruv")}</h1><p>{t("Pick up where you left off, or start something new.", "Ishni davom ettiring yoki yangi loyiha boshlang.")}</p></div><Link className="button primary" href="/studio?new=1"><Plus size={17} />{t("Create New Project", "Yangi loyiha yaratish")}</Link></div>
      {error && <p className="notice error" role="alert">{t("Some workspace data could not be loaded.", "Ayrim ma’lumotlar yuklanmadi.")}</p>}
      <section className="stack"><div className="section-head"><h2><FolderOpen size={18} />{query ? t("Search results", "Qidiruv natijalari") : t("Recent projects", "So‘nggi loyihalar")}</h2><Link className="text-link" href="/projects">{t("My Projects", "Loyihalarim")}<ArrowRight size={16} /></Link></div>
        <label className="search-input"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={t("Search projects…", "Loyihalarni qidiring…")} aria-label={t("Search projects", "Loyihalarni qidirish")} /></label>
        {filtered.length ? <div className="projects-grid">{filtered.slice(0, query ? filtered.length : 4).map(card =>
          <article className="panel project-card" key={card.id}>
            <Link href={`/studio?id=${card.id}`} className="project-thumb" style={{ backgroundImage: `url("${card.thumbnail ?? `/media/${card.preset_id}.webp`}")` }} aria-label={t("Open", "Ochish") + " " + card.name} />
            <div className="project-caption"><div><h2>{card.name}</h2><p>{presetsById[card.preset_id]?.name} · {new Date(card.updated_at).toLocaleDateString(language)}</p></div><Link aria-label={t("Export", "Eksport")} className="icon-button" href={`/studio?id=${card.id}&export=1`}><ArrowDownToLine size={16} /></Link></div>
          </article>,
        )}</div> : <div className="panel empty"><FolderOpen size={27} /><h2>{query ? t("No matching projects", "Mos loyiha yo‘q") : t("No saved animations yet", "Hali animatsiya saqlanmagan")}</h2>{!query && <Link href="/studio?new=1" className="text-link">{t("Open Studio", "Studiyani ochish")} <ArrowRight size={16} /></Link>}</div>}
      </section>
      <div className="dashboard-bottom">
        <section className="panel inset stack"><h2>{t("Favorite templates", "Saralangan shablonlar")}</h2>
          {pinned.length ? <div className="dashboard-presets">{pinned.map(id => <Link className="dashboard-preset" key={id} href={`/studio?preset=${id}`}>
            <span style={{ backgroundImage: `url(/media/${id}.webp)` }} /><strong>{presetsById[id].name}</strong><ArrowRight size={15} />
          </Link>)}</div> : <p className="muted">{t("Save a template with its heart button to find it here.", "Shablon shu yerda ko‘rinishi uchun yurak tugmasini bosing.")}</p>}
          <Link className="text-link" href="/templates"><Heart size={15} />{t("Explore templates", "Shablonlarni ko‘rish")}</Link>
        </section>
        <RatingPanel initialRating={rating} initialScore={score} />
      </div>
    </main>
  </Shell>;
}
