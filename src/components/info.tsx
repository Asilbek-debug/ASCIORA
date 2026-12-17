"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export function Info({ kind }: { kind: "privacy" | "terms" | "usage" }) {
  const title = kind === "privacy" ? "Maxfiylik siyosati" : kind === "terms" ? "Foydalanish shartlari" : "Yordam va tezkor tugmalar";
  return <main className="auth-page"><article className="panel inset stack info">
    <h1>{title}</h1>
    {kind === "privacy" && <>
      <h2>Rasmga ishlov berish</h2>
      <p>Rasmni harf va raqamlarga aylantirish, yuz qismlarini aniqlash va video tayyorlash qurilmangizda bajariladi. Rasmlaringiz sun’iy intellektni o‘rgatish uchun ishlatilmaydi. Havola orqali yuklaganingizda brauzer rasmni bevosita manbadan oladi. Yuz qismlarini aniqlash uchun kerakli dastur fayllari Google va jsDelivr xizmatlaridan yuklanadi.</p>
      <h2>Loyihalar va hisob ma’lumotlari</h2>
      <p>Supabase elektron pochta manzilingiz, foydalanuvchi nomingiz, loyihalarning asl rasmlari va kichik ko‘rinishlari, sozlamalari va saqlangan nusxalarini saqlaydi. Sevimlilar, baholar, eksport qilingan fayl formati va o‘lchami hamda kirish faolligi ham qayd etiladi. Ma’mur foydalanuvchi hisoblari va umumiy ko‘rsatkichlarni ko‘ra oladi. Loyiha rasmlari ma’muriyat panelida ko‘rinmaydi. Tayyor video qurilmangizga yuklab olinadi.</p>
      <h2>O‘chirish</h2>
      <p>Loyihani «Mening loyihalarim» bo‘limidan o‘chirishingiz mumkin. Hisobingiz va unga bog‘liq ma’lumotlarni «Shaxsiy profil» bo‘limidan o‘chiring. Yorug‘ yoki qorong‘i mavzu tanlovingiz brauzerda saqlanadi.</p>
    </>}
    {kind === "terms" && <>
      <h2>Yuklagan rasmlaringiz</h2>
      <p>Faqat foydalanishga ruxsatingiz bo‘lgan rasmlarni yuklang. Ularga bo‘lgan huquqlaringiz o‘zingizda qoladi. Loyihani saqlash orqali ASCIORA’ga uning fayllarini saqlash va hisobingiz orqali sizga ko‘rsatishga ruxsat berasiz.</p>
      <h2>Studiyadan foydalanish</h2>
      <p>Hisobingizga kirish ma’lumotlarini himoyalang va boshqalarning shaxsiy hayotini hurmat qiling. Xizmatdan noqonuniy material tarqatish yoki uning ishiga xalaqit berish uchun foydalanmang. Qoidalar buzilsa, hisobga kirish cheklanishi mumkin. Eksport imkoniyatlari brauzer va qurilmaga bog‘liq.</p>
    </>}
    {kind === "usage" && <>
      <p>Qurilmadan rasm tanlang, uni jonli natija oynasiga sudrab keltiring yoki nusxalangan rasmni qo‘ying. Internetdagi rasm uchun HTTPS havolasini kiriting. So‘ng shablon tanlab, rang va harakatni sozlang.</p>
      <dl className="shortcut-list"><dt>Bo‘sh joy</dt><dd>Ijro etish yoki to‘xtatib turish</dd><dt>Ctrl/Cmd + Z</dt><dd>Oxirgi o‘zgarishni bekor qilish</dd><dt>Ctrl/Cmd + Shift + Z</dt><dd>Bekor qilingan o‘zgarishni qayta qo‘llash</dd><dt>Ctrl/Cmd + S</dt><dd>Loyihani saqlash</dd></dl>
      <p>Namuna uchun NASA surati ishlatilgan. Manba loyiha hujjatida ko‘rsatilgan.</p>
    </>}
    <div className="dialog-actions"><Link href="/" className="text-link"><ArrowLeft size={15} />Bosh sahifa</Link><Link href="/privacy" className="text-link">Maxfiylik siyosati</Link><Link href="/terms" className="text-link">Foydalanish shartlari</Link></div>
  </article></main>;
}
