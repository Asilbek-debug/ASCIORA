# ASCIORA — Bring Characters to Life.

Rasmlarni brauzerning o‘zida jonlantirilgan ASCII asarlariga aylantiruvchi Next.js studiyasi. Bosh sahifada jonli namuna va 10 ta shablonni ko‘rish mumkin. Import, parametrlarni tahrirlash, loyihalarni saqlash va eksport qilish uchun tasdiqlangan akkaunt kerak. Yaratuvchi kanali [KREYX_7 · @KREYX_7YT](https://www.youtube.com/@KREYX_7YT).

## Lokal ishga tushirish

Node.js 22 yoki undan yangi versiya kerak. Papka ichida quyidagilarni bajaring.

```powershell
npm.cmd ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd run dev
```

Brauzerda [localhost:3000](http://localhost:3000) ni oching. PowerShell’dan tashqarida `npm.cmd` o‘rnida `npm` ishlatish mumkin. Namuna Supabase ulanmagan holatda ham ishlaydi. Quyidagi sozlashlar shaxsiy ish maydonini ishga tushiradi.

## Supabase

1. Supabase loyihasini yarating. Supabase CLI’da `supabase link --project-ref <project-ref>` va `supabase db push` ishlating. SQL Editor orqali sozlaganda avval `20261217000100_kreyx.sql`, keyin `20261217000200_asciora_workspace.sql` migratsiyasini bajaring. Birinchi migratsiya avval qo‘llangan bo‘lsa, faqat ikkinchisini qo‘llang. Migratsiyalar loyihalar, versiyalar, favorite shablonlar, reyting va admin metrikalari, RLS hamda private `project-images` bucketini sozlaydi.
2. `.env.local` fayliga `NEXT_PUBLIC_SUPABASE_URL` va `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ni qo‘ying. Serverda loyiha va akkauntni butunlay o‘chirish uchun `SUPABASE_SECRET_KEY` ni ham kiriting. Bu qiymatni Git, brauzer yoki chatga yubormang. Lokal Supabase’dagi `anon` va `service_role` kalitlari mos ravishda publishable va secret o‘rnida ishlaydi.
3. Auth’da **Confirm email** ni yoqing. **URL Configuration** da ilovaning Site URL manzilini va ishlatiladigan har bir origin uchun `/auth/callback` redirect manzilini kiriting. Lokal manzillar `http://localhost:3000/auth/callback` va `http://127.0.0.1:3000/auth/callback`. Hosted loyiha email shablonlariga `supabase/templates/confirmation.html` va `supabase/templates/recovery.html` tarkibini qo‘ying. Ommaviy ro‘yxatdan o‘tish uchun custom SMTP va Auth rate limitlarini sozlang. [Supabase email shablonlari](https://supabase.com/docs/guides/auth/auth-email-templates) · [Supabase SMTP sozlash](https://supabase.com/docs/guides/auth/auth-smtp)
4. Google kirishi kerak bo‘lsa, Supabase Auth’da Google provider’ni sozlang. Google Console’da Supabase ko‘rsatgan callback manzilini kiriting va `NEXT_PUBLIC_GOOGLE_AUTH=true` belgilang. [Supabase Google OAuth](https://supabase.com/docs/guides/auth/social-login/auth-google)
5. Next.js jarayonini qayta ishga tushiring. Lokal Docker mavjud bo‘lsa, `supabase start` bilan mahalliy stack ochiladi. `supabase status` kalitlar va email test oynasining manzilini ko‘rsatadi. Repository’dagi Auth shablonlari lokal stack bilan ulanadi. [Supabase Auth test qo‘llanmasi](https://supabase.com/docs/guides/auth/testing-auth-flows)

### Admin tayinlash

Avval kerakli akkauntni ro‘yxatdan o‘tkazing va emailini tasdiqlang. Supabase SQL Editor’da, loyiha egasi huquqi bilan quyidagi so‘rovni bajaring.

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('admin@example.com')
  and u.email_confirmed_at is not null;
```

O‘sha akkaunt bilan `/admin` ni oching. Admin roli sahifa, yozish API’si va PostgreSQL funksiyalarida tekshiriladi. Tashriflar UTC bo‘yicha kirgan har bir akkaunt uchun kuniga bitta yozuv sifatida qayd etiladi. Oylik tashriflar joriy kalendar oyidagi tashriflar yig‘indisi, oylik faol foydalanuvchilar esa shu oyda kirgan yagona faol akkauntlar soni.

## Tuzilma

```text
src/
  app/
    page.tsx                    Landing va jonli namuna
    dashboard/                  Loyihalar, qidiruv, saralangan shablonlar, reyting
    studio/                     Auth bilan foydalaniladigan muharrir
    templates/                  10 ta preset va animatsion ko‘rinish
    projects/, favorites/       Loyiha kutubxonasi
    profile/, settings/         Profil, ko‘rinish, til va baholash
    admin/                      Statistika, foydalanuvchilar va status boshqaruvi
    auth/, account-status/      Auth, email callback va akkaunt holati
    api/workspace/              Serverdagi loyihalar, reyting, faollik va admin amallari
    privacy/, terms/, usage/     Siyosatlar va foydalanish yordami
    layout.tsx, loading.tsx, error.tsx, not-found.tsx
    globals.css, brand.css, workspace.css
    robots.ts, sitemap.ts
  components/
    account.tsx, admin.tsx, auth-form.tsx, info.tsx
    dashboard.tsx, global-header.tsx, landing.tsx
    export-dialog.tsx, inspector.tsx, modal.tsx, preferences.tsx
    preset-cards.tsx, preview.tsx, project-grid.tsx, rating-panel.tsx
    route-message.tsx, shell.tsx, studio.tsx, template-favorites.ts, templates.tsx
  lib/
    account-data.ts, brand.ts, local-error.ts, project-list.ts, projects.ts
    config.ts, dimensions.ts    Parametrlar, presetlar va eksport o‘lchamlari
    image.ts, image.worker.ts   Format, o‘lcham, CORS va Web Worker dekoder
    face.ts, masks.ts            Lokal Face Landmarker, segmentatsiya va maskalar
    render.ts, glyphs.ts         Harakat meshi, glyph atlas, WebGL2 va Canvas 2D
    export.ts                   PNG, JPG va WebCodecs video eksporti
    supabase/
      client.ts, env.ts, server.ts
  proxy.ts                      Supabase SSR session yangilanishi
public/
  brand/                        SVG logolar, favicon, Apple icon va Open Graph rasmi
  favicon.ico
  media/                        Namuna manbasi va 10 ta ASCII preview
supabase/
  config.toml
  migrations/
  templates/
tests/
  unit/                         Tasvir formati, konfiguratsiya va PostgreSQL RLS
  e2e/                          Brauzerda UI, eksport va Supabase workflow
.env.example
playwright.config.ts
vercel.json
```

## Funksiyalar va chegaralar

- Fayl, tashlash, clipboard va HTTPS URL importi. JPG, PNG, WebP va AVIF sarlavhalari dekodlashdan oldin tekshiriladi. Chegaralar 16 MB, 36 megapiksel va har tomon uchun 16 000 px. URL importini brauzer bajaradi, shu sababdan rasm xosti CORS ruxsati berishi kerak.
- Presetlar va muharrir rang, yorug‘lik, konturlar, belgilar to‘plami, zichlik, kamera, parallaks, ob-havo effektlari va lokal mesh deformatsiyasidan foydalanadi. Ko‘z hududlari yuz nuqtalaridan, soch va kiyim hududlari mavjud bo‘lsa selfie segmentatsiyasidan olinadi. Maskalarni cho‘tka, o‘chirg‘ich va ellips bilan tahrirlash hamda harakat yo‘nalishi, tezligi va kuchini sozlash mumkin. Google va jsDelivr model resurslarini yetkazadi. Ishlov qurilmada bajariladi. Model yuklanmasa yoki yuz topilmasa taxminiy maskalar ishlatiladi. [MediaPipe segmentatsiyasi](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter)
- Performance rejimi preview piksellari va FPS’ini kamaytiradi. Quality rejimi kattaroq, qurilma tezligiga moslashuvchi preview beradi. WebGL2 ishlamasa Canvas 2D ishlatiladi. Eksport tanlangan o‘lchamda alohida renderlanadi.
- PNG va JPG kadrlar, VP8/VP9 WebM va mavjud bo‘lsa H.264 MP4. 24/30/60 FPS, 1–60 soniya, tayyor va maxsus nisbatlar. UHD landshaft 3840 × 2160 va portret 2160 × 3840. Ekstremal nisbatlarda uzun tomon tanlangan sifat chegarasiga sig‘diriladi. Video ishlashi brauzer enkoderi va qurilma resurslariga bog‘liq. Kadrlar soni, taxminiy qolgan vaqt va bekor qilish eksport oynasida ko‘rinadi. Tayyor fayl foydalanuvchi qurilmasiga yuklab olinadi.
- Saqlash va autosave original rasm hamda eskizni private bucketga, sozlamalar va tahrir tarixini Postgres’ga yozadi. Save As va Duplicate joriy sozlamalardan mustaqil loyiha yaratadi. Bir xil versiyani ikki tab almashtirsa server eskirgan yozuvni rad etadi. Editor so‘nggi 100 ta versiyani ko‘rsatadi. Har akkaunt 150 tagacha loyiha saqlay oladi.
- Reyting akkauntga bir marta yoziladi va yangilanishi mumkin. Studio va admin sahifalari amaldagi DB metrikalaridan foydalanadi. Kontakt email va siyosatlar matnini ommaviy xizmat operatori o‘z joylashuvi va amaliyotiga moslashtirishi mumkin.

## Tekshirish

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium
npm.cmd run test:e2e
```

Playwright tayyor build’ni 3100-portda ishga tushiradi. Supabase’ga ulangan, emaili tasdiqlangan va admin bo‘lmagan sinov akkaunti bilan to‘liq ish oqimini bajarish uchun PowerShell sessiyasida `ASCIORA_TEST_MEMBER_EMAIL` va `ASCIORA_TEST_MEMBER_PASSWORD` ni mahalliy o‘rnating. Test yangi loyiha yaratadi, test akkauntining bahosini yangilaydi va test loyihasini o‘chiradi. Preview manzilida sinash uchun `ASCIORA_TEST_URL` ni belgilang. SQL testlari migratsiyani PGlite PostgreSQL’da bajaradi va Auth/Storage sxemalari uchun minimal test jadvallaridan foydalanadi.

Tekshiruvlar Intel Core i3-1305U va 7,7 GB RAM’li Windows qurilmada bajarildi. TypeScript, ESLint, production build, 11 ta Vitest va 3 ta Chromium E2E sinovi o‘tdi. PostgreSQL sinovlari RLS, loyiha versiyalari, shablon saralash, reyting, rate limit va admin ruxsatlarini qamrab oldi. Chromium’da umumiy header, til va mavzu, mobil ko‘rinish, 10 ta shablon, URL import va eksport sinovdan o‘tdi. PNG va animatsion WebM uchun 1080p, 3840 × 2160 hamda 2160 × 3840 o‘lchamlari, MP4 uchun 720p tekshirildi. Yuz nuqtalari, soch va kiyim segmentatsiyasi alohida portret bilan tekshirildi. Auth, Storage va autosave bo‘yicha jonli E2E sinovi tasdiqlangan Supabase test akkauntini talab qiladi.

## GitHub va Vercel

GitHub repository nomi `asciora`. Ruxsat etilgan repository mavjud bo‘lganda uni `origin` sifatida ulang va `main` branch’ni push qiling. Vercel’da shu repository’ni Next.js sifatida import qilib, Preview va Production uchun Supabase o‘zgaruvchilarini qo‘ying. Production’dagi `SITE_URL` ochiq sayt manzili bo‘lishi kerak. Preview hosil bo‘lgach uning `/auth/callback` manzilini Supabase’ga qo‘shing va Playwright’da `ASCIORA_TEST_URL` bilan tekshiring. CLI varianti `vercel link`, `vercel deploy` va tasdiqlangan Preview’dan keyin `vercel deploy --prod`. Build sozlamalari `vercel.json` faylida.

## Xarajat va manbalar

Lokal renderlash yoki AI uchun pullik API talab qilinmaydi. Ushbu ish jarayonida pullik xizmat faollashtirilmadi. Supabase Free va Vercel Hobby o‘z limitlari hamda foydalanish shartlari doirasida $0. Vercel Hobby shaxsiy va notijorat loyihalar uchun. Supabase Pro $25/oydan, Vercel Pro $20/oydan boshlanadi. Domen, SMTP va limitdan ortiq iste’mol alohida hisoblanishi mumkin. [Supabase narxlari](https://supabase.com/pricing) · [Vercel narxlari](https://vercel.com/pricing) · [Vercel Hobby shartlari](https://vercel.com/docs/plans/hobby)

Namuna fotosurati NASA Johnson Space Center, kadr `iss072e363878`. Namuna va shablon renderlari tasvirni ishlov berish imkoniyatini namoyish etadi. [NASA kadr tavsifi va litsenziya](https://commons.wikimedia.org/wiki/File:Astronaut_Don_Pettit%27s_reflection_is_prominent_on_a_spacesuit_helmet%27s_visor_(iss072e363878).jpg) · [NASA foydalanish shartlari](https://www.nasa.gov/nasa-brand-center/images-and-media/)

Versiyalar npm lockfile’da mahkamlangan. [Next.js App Router](https://nextjs.org/docs/app/getting-started/installation) · [Tailwind bilan Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs) · [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [MediaPipe Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker?tab=Web) · [Mediabunny eksport API](https://mediabunny.dev/guide/writing-media-files)
