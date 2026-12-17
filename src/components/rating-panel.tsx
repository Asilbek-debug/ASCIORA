"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { api, type Rating } from "@/lib/projects";
import { usePreferences } from "./preferences";

export function RatingPanel({ initialRating, initialScore }: { initialRating: Rating | null; initialScore: number }) {
  const { t, language } = usePreferences();
  const [rating, setRating] = useState(initialRating);
  const [score, setScore] = useState(initialScore);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; text: string }>();
  async function rate(value: number) {
    setBusy(true);
    setFeedback(undefined);
    try {
      setRating(await api<Rating>({ op: "rating", score: value }));
      setScore(value);
      setFeedback({ success: true, text: t("Rating saved", "Baho saqlandi") });
    } catch {
      setFeedback({ success: false, text: t("Your rating could not be saved. Try again shortly.", "Baho saqlanmadi. Birozdan so‘ng qayta urinib ko‘ring.") });
    } finally { setBusy(false); }
  }
  return <section className="panel inset stack">
    <h2>{t("Rate ASCIORA", "ASCIORA’ni baholang")}</h2>
    <div className="star-row">{[1,2,3,4,5].map(n => <button key={n} type="button" className="icon-button" aria-label={t(`Rate ${n} stars`, `${n} yulduz berish`)} aria-pressed={score === n} disabled={busy} onClick={() => void rate(n)}><Star size={22} fill={score >= n ? "currentColor" : "none"} /></button>)}</div>
    {feedback && <p className={feedback.success ? "workspace-toast" : "notice error"} role={feedback.success ? "status" : "alert"}>{feedback.text}</p>}
    {rating && <><p>{rating.average.toLocaleString(language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / 5 · {rating.total} {t("ratings", "baho")}</p><div className="rating-breakdown">
      {rating.counts.map((count, i) => <div className="rating-line" key={i}><span>{i + 1} ★</span><meter min={0} max={Math.max(1, rating.total)} value={count} aria-label={t(`${i + 1} stars`, `${i + 1} yulduz`)} /><span>{count}</span></div>)}
    </div></>}
  </section>;
}
