"use client";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";

export function RouteMessage({ retry }: { retry?: () => void }) {
  return <main className="inner-page">
    <section className="panel empty">
      <AlertCircle size={30} />
      <h1>{retry ? "Xatolik yuz berdi" : "Sahifa topilmadi"}</h1>
      <p className="muted">{retry ? "Sahifani qayta yuklab ko‘ring." : "Manzil o‘zgargan yoki sahifani ochish uchun sizga ruxsat berilmagan."}</p>
      <div className="dialog-actions">
        {retry && <button type="button" className="button primary" onClick={retry}>Qayta urinish</button>}
        <Link href="/" className="button"><ArrowLeft size={16} />Bosh sahifaga qaytish</Link>
      </div>
    </section>
  </main>;
}
