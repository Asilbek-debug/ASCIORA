"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "./shell";
import { usePreferences } from "./preferences";

export function Info({ kind }: { kind: "privacy" | "terms" | "usage" }) {
  const { t, language, setLanguage } = usePreferences();
  const title = kind === "privacy" ? t("Privacy policy", "Maxfiylik siyosati") : kind === "terms" ? t("Terms of use", "Foydalanish shartlari") : t("Help & shortcuts", "Yordam va tugmalar");
  return <main className="auth-page"><div className="auth-header"><Logo /><button type="button" className="button compact" onClick={() => setLanguage(language === "en" ? "uz" : "en")}>{language.toUpperCase()}</button></div><article className="panel inset stack info">
    <h1>{title}</h1>
    {kind === "privacy" && <>
      <h2>{t("Image processing", "Rasmga ishlov berish")}</h2>
      <p>{t("Conversion, face landmark detection, and video rendering run on your device. We do not use your images to train models. For URL imports, your browser fetches the image directly from its host. The landmark runtime downloads a model and WebAssembly from Google and jsDelivr.", "ASCII konversiyasi, yuz nuqtalarini aniqlash va video renderlash qurilmangizda bajariladi. Rasmlaringiz model o‘qitishda ishlatilmaydi. URL importida brauzer rasmni bevosita manbadan oladi. Yuz nuqtalari moduli model va WebAssembly fayllarini Google hamda jsDelivr’dan oladi.")}</p>
      <h2>{t("Saved projects and account data", "Saqlangan loyihalar va akkaunt ma’lumotlari")}</h2>
      <p>{t("Supabase stores your account email and username, private source images and thumbnails, project settings and versions, favorites, rating, export metadata, and signed-in activity. Admins can see account and usage statistics. Project images are excluded from the admin interface. Completed video files are downloaded to your device.", "Supabase email va foydalanuvchi nomi, shaxsiy rasmlar va eskizlar, konfiguratsiya va versiyalar, saralanganlar, baho, eksport metama’lumotlari va kirish faolligini saqlaydi. Admin akkaunt va faollik statistikasini ko‘radi. Loyiha rasmlari admin interfeysida ko‘rinmaydi. Tayyor videolar qurilmangizga yuklanadi.")}</p>
      <h2>{t("Deletion", "O‘chirish")}</h2>
      <p>{t("Delete individual projects in My Projects or delete your account and associated records from Profile. Your browser stores your display and language preferences locally.", "Loyihani Loyihalarim bo‘limidan, akkaunt va unga bog‘liq yozuvlarni Profil bo‘limidan o‘chiring. Ko‘rinish va til tanlovlari brauzeringizda saqlanadi.")}</p>
    </>}
    {kind === "terms" && <>
      <h2>{t("Your content", "Kontentingiz")}</h2>
      <p>{t("Only upload images you have permission to use. You retain the rights you already hold in your uploads. You authorize storage and delivery of private assets for your account and saved projects.", "Faqat foydalanishga ruxsatingiz bo‘lgan rasmlarni yuklang. Yuklamalaringizga oid mavjud huquqlaringiz o‘zingizda qoladi. Akkaunt va saqlangan loyihalar uchun shaxsiy fayllarni saqlash va yetkazishga ruxsat berasiz.")}</p>
      <h2>{t("Use of the workspace", "Ish maydonidan foydalanish")}</h2>
      <p>{t("Keep account credentials secure and respect other creators’ privacy. Do not use the workspace to send unlawful content or impair the service. Access may be restricted for abuse. Local export depends on your browser and device capabilities.", "Akkaunt ma’lumotlarini himoyalang va boshqalarning maxfiyligini hurmat qiling. Xizmatdan noqonuniy kontent tarqatish yoki uning faoliyatiga xalaqit berish uchun foydalanmang. Suiiste’mol qilinsa, kirish cheklanishi mumkin. Eksport brauzer va qurilma imkoniyatlariga bog‘liq.")}</p>
    </>}
    {kind === "usage" && <>
      <p>{t("Choose an image, drop it onto the preview, paste it from your clipboard or enter an HTTPS image URL. Select a motion preset and adjust it in the Inspector.", "Fayl tanlang, rasmni ko‘rish oynasiga tashlang, clipboarddan qo‘ying yoki HTTPS manzil kiriting. Shablon tanlab, parametrlarini moslang.")}</p>
      <dl className="shortcut-list"><dt>Space</dt><dd>{t("Play or pause", "Ijro yoki pauza")}</dd><dt>Ctrl/Cmd + Z</dt><dd>{t("Undo", "Bekor qilish")}</dd><dt>Ctrl/Cmd + Shift + Z</dt><dd>{t("Redo", "Qaytarish")}</dd><dt>Ctrl/Cmd + S</dt><dd>{t("Save", "Saqlash")}</dd></dl>
      <p>{t("Source photo courtesy of NASA. See asset attribution in the project README.", "Manba fotosurati NASA’ga tegishli. Tafsilotlar loyiha README faylida.")}</p>
    </>}
    <div className="dialog-actions"><Link href="/" className="text-link"><ArrowLeft size={15} />{t("Studio", "Studiya")}</Link><Link href="/privacy" className="text-link">{t("Privacy", "Maxfiylik")}</Link><Link href="/terms" className="text-link">{t("Terms", "Shartlar")}</Link></div>
  </article></main>;
}
