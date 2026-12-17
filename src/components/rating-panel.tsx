"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { api, type Rating } from "@/lib/projects";
import { formatDecimal, formatNumber } from "@/lib/uzbek-format";

export function RatingPanel({ initialRating, initialScore }: { initialRating: Rating | null; initialScore: number }) {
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
      setFeedback({ success: true, text: "Bahoyingiz saqlandi." });
    } catch {
      setFeedback({ success: false, text: "Bahoyingizni saqlab bo‘lmadi. Birozdan keyin yana urinib ko‘ring." });
    } finally { setBusy(false); }
  }
  return <section className="panel inset stack">
    <h2>ASCIORA’ni baholang</h2>
    <div className="star-row">{[1,2,3,4,5].map(n => <button key={n} type="button" className="icon-button" aria-label={`${n} yulduz berish`} aria-pressed={score === n} disabled={busy} onClick={() => void rate(n)}><Star size={22} fill={score >= n ? "currentColor" : "none"} /></button>)}</div>
    {feedback && <p className={feedback.success ? "workspace-toast" : "notice error"} role={feedback.success ? "status" : "alert"}>{feedback.text}</p>}
    {rating && <><p>{formatDecimal(rating.average)} / 5 · {formatNumber(rating.total)} ta baho</p><div className="rating-breakdown">
      {rating.counts.map((count, i) => <div className="rating-line" key={i}><span>{i + 1} ★</span><meter min={0} max={Math.max(1, rating.total)} value={count} aria-label={`${i + 1} yulduz`} /><span>{formatNumber(count)}</span></div>)}
    </div></>}
  </section>;
}
