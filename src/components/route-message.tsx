"use client";
import Link from "next/link";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { usePreferences } from "./preferences";

export function RouteMessage({ retry }: { retry?: () => void }) {
  const { t } = usePreferences();
  return <main className="inner-page">
    <section className="panel empty">
      <AlertCircle size={30} />
      <h1>{retry ? t("Something went wrong", "Xatolik yuz berdi") : t("Page unavailable", "Sahifa mavjud emas")}</h1>
      <p className="muted">{retry ? t("Please reload this section and try again.", "Bu bo‘limni qayta yuklab ko‘ring.") : t("This page is missing or your account cannot access it.", "Sahifa topilmadi yoki akkauntingizda ruxsat yo‘q.")}</p>
      <div className="dialog-actions">
        {retry && <button type="button" className="button primary" onClick={retry}>{t("Try again", "Qayta urinish")}</button>}
        <Link href="/" className="button"><ArrowLeft size={16} />{t("Back to ASCIORA", "ASCIORA’ga qaytish")}</Link>
      </div>
    </section>
  </main>;
}
