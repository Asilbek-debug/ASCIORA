"use client";
import Link from "next/link";
import { ArrowDownToLine, ArrowRight, FolderOpen, Heart, Plus, Search } from "lucide-react";
import { useState } from "react";
import type { ProjectCard, Rating } from "@/lib/projects";
import { presetsById, type PresetId } from "@/lib/config";
import { Shell, type Member } from "./shell";
import { RatingPanel } from "./rating-panel";
import { formatDate } from "@/lib/uzbek-format";

export function Dashboard({ member, cards, pinned, rating, score, error }: {
  member: Member; cards: ProjectCard[]; pinned: PresetId[]; rating: Rating | null; score: number; error: boolean;
}) {
  const [query, setQuery] = useState("");
  const filtered = cards.filter(card => card.name.toLowerCase().includes(query.trim().toLowerCase()) && !card.deleting);
  return <Shell member={member} title="Boshqaruv paneli">
    <main className="inner-page dashboard">
      <div className="page-heading"><div><h1>Boshqaruv paneli</h1><p>Saqlangan ishingizni davom ettiring yoki yangi loyiha yarating.</p></div><Link className="button primary" href="/studio?new=1"><Plus size={17} />Yangi loyiha</Link></div>
      {error && <p className="notice error" role="alert">Boshqaruv panelidagi ayrim ma’lumotlar yuklanmadi.</p>}
      <section className="stack"><div className="section-head"><h2><FolderOpen size={18} />{query ? "Qidiruv natijalari" : "So‘nggi loyihalar"}</h2><Link className="text-link" href="/projects">Mening loyihalarim<ArrowRight size={16} /></Link></div>
        <label className="search-input"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Loyiha nomini qidiring…" aria-label="Loyihalarni qidirish" /></label>
        {filtered.length ? <div className="projects-grid">{filtered.slice(0, query ? filtered.length : 4).map(card =>
          <article className="panel project-card" key={card.id}>
            <Link href={`/studio?id=${card.id}`} className="project-thumb" style={{ backgroundImage: `url("${card.thumbnail ?? `/media/${card.preset_id}.webp`}")` }} aria-label={"Ochish" + " " + card.name} />
            <div className="project-caption"><div><h2>{card.name}</h2><p>{presetsById[card.preset_id]?.name} · {formatDate(card.updated_at)}</p></div><Link aria-label="Eksport qilish" className="icon-button" href={`/studio?id=${card.id}&export=1`}><ArrowDownToLine size={16} /></Link></div>
          </article>,
        )}</div> : <div className="panel empty"><FolderOpen size={27} /><h2>{query ? "Mos loyiha topilmadi" : "Hali birorta animatsiya saqlamagansiz"}</h2>{!query && <Link href="/studio?new=1" className="text-link">Studiyani ochish <ArrowRight size={16} /></Link>}</div>}
      </section>
      <div className="dashboard-bottom">
        <section className="panel inset stack"><h2>Sevimli shablonlar</h2>
          {pinned.length ? <div className="dashboard-presets">{pinned.map(id => <Link className="dashboard-preset" key={id} href={`/studio?preset=${id}`}>
            <span style={{ backgroundImage: `url(/media/${id}.webp)` }} /><strong>{presetsById[id].name}</strong><ArrowRight size={15} />
          </Link>)}</div> : <p className="muted">Shablonni bu yerga qo‘shish uchun yurakcha belgisini bosing.</p>}
          <Link className="text-link" href="/templates"><Heart size={15} />Shablonlarni ko‘rish</Link>
        </section>
        <RatingPanel initialRating={rating} initialScore={score} />
      </div>
    </main>
  </Shell>;
}
