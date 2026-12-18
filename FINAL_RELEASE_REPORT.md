# ASCIORA — yakuniy reliz tekshiruvi

**Tekshirilgan versiya** — `59f1a42` ustidagi lokal tuzatishlar. Tuzatishlar reliz commitidan oldin sinovdan o‘tkazildi. Production sayti o‘qish rejimida tekshirildi. Egasi development rejimida jiddiy muammo kuzatmaganini bildirdi. [Production sayti](https://asciora-iota.vercel.app/) · [Oldingi audit](AUDIT_REPORT.md)

## Kod tekshiruvi va tuzatilgan xatolar

Oldingi auditdagi barcha 12 ta kuzatiladigan diff va ikkita yangi fayl ko‘rib chiqildi. Yakuniy tekshiruvda yangi kod tuzatishi talab qiladigan xato topilmadi. Mavjud lokal o‘zgarishlar quyidagi muammolarni yopadi.

| Xato | Tuzatish va tekshiruv |
| --- | --- |
| «Yangi loyiha»ga o‘tish uzilgandan keyin takroriy bosishlar ishlamasdi | Doimiy qulf React navigatsiya holatiga almashtirilgan. Yon menyu va studiya havolalari, qayta urinish, shuningdek tasdiqlash va bekor qilish Chromium’da tekshirildi. |
| Eski saqlash javobi yangidan ochilgan qoralama manzilini egallashi mumkin edi | Saqlangan loyiha URL’i faqat o‘sha qoralama ochiq qolganida qo‘llanadi. Kechiktirilgan javob va mustaqil identifikatorlar bilan brauzer regressiyasi mavjud. |
| Saqlangan asl rasm namuna rasmiga bog‘liq edi | Ikkala yuklash yo‘li ajratilgan. Namuna bloklangan holda asl rasm ochilishi, yangi nom bilan saqlash va tarixdan tiklash sinovdan o‘tdi. |
| Sozlamalarni tiklaganda belgilar tanlovi «Maxsus»da qolardi | Shablon tiklanganda tanlov asl qiymatga qaytadi. |
| PKCE parol tiklash kodi boshqaruv panelini ochardi | Supabase’ning `PASSWORD_RECOVERY` hodisasi yangi parol sahifasiga yo‘naltiradi. Oddiy kirish, muvaffaqiyatsiz kod va token-hash oqimi regression testlarda qamrab olingan. |
| Ommaviy sahifalarda canonical manzil yo‘q edi | Mahalliy build’da beshta ommaviy sahifa o‘z canonical manzilini chiqaradi. Production’da bu tuzatish hali ko‘rinmadi. |

### Fayllar

- Studio va routing — `src/components/studio.tsx`, `src/components/inspector.tsx`, `src/app/studio/page.tsx`.
- Auth — `src/app/auth/callback/route.ts`.
- SEO — `src/app/page.tsx`, `src/app/templates/page.tsx`, `src/app/usage/page.tsx`, `src/app/privacy/page.tsx`, `src/app/terms/page.tsx`.
- Sinovlar — `tests/e2e/studio.spec.ts`, `tests/e2e/workspace.spec.ts`, `tests/e2e/workspace-fixture.tsx`, `tests/unit/auth-callback.test.ts`.
- Hisobotlar — `AUDIT_REPORT.md`, `FINAL_RELEASE_REPORT.md`. Ushbu bosqichda faqat yakuniy hisobot yaratildi.

## Majburiy sinovlar

| Buyruq | Holat | Natija |
| --- | --- | --- |
| `npm.cmd run typecheck` | PASS | Next.js turlari yaratildi va TypeScript tekshiruvi o‘tdi. |
| `npm.cmd run lint` | PASS | ESLint muvaffaqiyatli yakunlandi. |
| `npm.cmd test` | PASS | 4 faylda 19 ta test o‘tdi. PostgreSQL integratsiya sinovlari shu to‘plamda. |
| `npm.cmd run build` | PASS | Next.js production build muvaffaqiyatli yakunlandi. |
| `npm.cmd run test:e2e` | PASS | Tayyor build bilan Chromium’da 16 ta test o‘tdi. 1 ta jonli Supabase ssenariysi test akkaunti mavjud bo‘lmagani uchun `NOT TESTED`. |
| `npm.cmd audit` | PASS | 0 ta ma’lum zaiflik qaytarildi. |

Jami **35 ta test o‘tdi**, **0 ta test yiqildi**, **1 ta test o‘tkazilmadi**. Playwright build tugagach `127.0.0.1:3100` manzilida `next start` orqali ishga tushdi. Mavjud development serveri `3000` port va `.next/dev` katalogida qoldi, build esa `.next`ga yozildi.

## Funksional qamrov

| Yo‘nalish | Holat | Dalil va chegara |
| --- | --- | --- |
| Yangi qoralama, tasdiqlash, bekor qilish, qayta urinish va kechikkan saqlash | PASS | Production build asosidagi Chromium’da loyiha komponentlari, boshqariladigan navigatsiya va sinov so‘rovlari ishlatildi. Ikkala «Yangi loyiha» havolasi va 320 px modal tekshirildi. |
| Import, ASCII, effektlar va 10 shablon | PASS | Fayl, HTTPS havola, sudrab tashlash va clipboard sinovdan o‘tdi. Haqiqiy WebP manbadan barcha shablon kadrlaridagi farq va harakat tekshirildi. |
| Saqlash, qayta ochish, nusxalash, versiyalar va sevimlilar | PARTIAL | Chromium sinov ma’lumotlari bilan tugmalar va API so‘rovlari, PGlite orqali reviziya va egalik cheklovlari tekshirildi. Production Supabase Storage va autosave oqimi o‘tkazilmadi. |
| PNG, JPG, WebM, MP4 va 4K | PASS | Chromium’da hosil bo‘lgan fayllar qayta o‘qildi. 4K WebM `3840 × 2160` va `2160 × 3840`, video treklarida 24/30/60 kadr/soniya tekshirildi. MP4 shu qurilmada 720p/30 kadr/soniyada ishladi. |
| Ommaviy login, ro‘yxatdan o‘tish va tiklash formalari | PASS | Sahifalar, forma holati, validatsiya va mehmonning himoyalangan sahifadan login’ga qaytishi tasdiqlandi. |
| Jonli login/logout, profil yozuvi, email va parolni almashtirish | NOT TESTED | Alohida akkaunt, SMTP test qutisi va tasdiqlangan Auth sozlamalariga kirish mavjud emas. PKCE callback’i mahalliy unit testlarda qamrab olindi. |
| Admin, statistika, sana va shablon nomlari | PARTIAL | Mahalliy Chromium’da ma’mur jadvali va `DD.MM.YYYY`, Toshkent vaqti hamda shablon nomlari. PGlite’da baza hisoblari va ma’mur amallari. Production admin sessiyasi o‘tkazilmadi. |
| Oddiy va ma’mur huquqlari, RLS va Storage | PARTIAL | API mehmon so‘rovini rad etdi. Mahalliy Postgres sinovida a’zolararo ajratish, bloklangan a’zo, ma’mur RPC’lari va minimal server granti tasdiqlandi. Production’da akkauntlararo ko‘rish va Storage amallari bajarilmadi. |
| Dark/Light va responsive | PASS | Mahalliy Chromium’da 320, 375, 768, 1024, 1440 va 1920 px. Production bosh sahifada yorug‘ mavzuga o‘tish, animatsion namuna va ekran kengligidan chiqmaslik tekshirildi. |

## Xavfsizlik, migratsiya va muhit

- 15 ta Git commit, 233 ta tarixiy blob va ishchi fayllar ma’lum maxfiy kalit imzolari bo‘yicha tekshirildi. Moslik topilmadi. Git kuzatadigan yagona muhit fayli bo‘sh qiymatlar yoki lokal namuna bilan berilgan `.env.example`. `.env`, `.env.local`, production env fayllari va Vercel’ning lokal sozlamalari ignore qilingan.
- Brauzerga yuboriladigan yig‘ma JavaScript server kalitiga havola va ma’lum maxfiy kalit formatlari bo‘yicha tekshirildi. `SUPABASE_SECRET_KEY` faqat serverda o‘qiladi. Production’dagi environment qiymatlari ochilmadi.
- To‘rtta mavjud migratsiya mahalliy PGlite sinovlarida bajarildi. Ushbu reliz DB sxemasi yoki rollarini o‘zgartirmaydi. **Yangi SQL migratsiyasi kerak emas.** Jonli bazada SQL ishlatilmadi. [Supabase Data API ruxsatlari](https://supabase.com/docs/guides/api/securing-your-api)
- **Yangi environment variable yoki nom o‘zgarishi kerak emas.** Production’dagi `SITE_URL` kutilgan qiymati `https://asciora-iota.vercel.app`. Production robots.txt va sitemap shu manzilni ko‘rsatmoqda. `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, serverdagi `SUPABASE_SECRET_KEY` va ixtiyoriy `NEXT_PUBLIC_GOOGLE_AUTH` nomlari saqlangan. Vercel dashboard’dagi qiymatlar bevosita tekshirilmadi.
- Production callback `https://asciora-iota.vercel.app/auth/callback` Supabase Auth redirect ro‘yxatida bo‘lishi kerak. Preview uchun ishlatiladigan har bir manzilning tegishli callback’i ham tekshiriladi. Production kirish sahifasida Google tugmasi ko‘rinmadi. Google provayderi va SMTP sozlamalari tasdiqlanmagan. [Supabase Auth redirect manzillari](https://supabase.com/docs/guides/auth/redirect-urls)

## Production va chiqarish tartibi

Ommaviy title va Open Graph, favicon, robots.txt, sitemap hamda 404 javobi tekshirildi. Production’da `/studio`, `/dashboard` va `/admin` akkauntsiz brauzerni `/auth`ga yo‘naltirdi. Parametrsiz `/auth/callback` `307` bilan `/auth?error=link`ka qaytdi. Ommaviy yo‘llarda JavaScript istisnosi, hydration xatosi yoki kutilmagan tarmoq uzilishi kuzatilmadi. Mahalliy build’da canonical URL to‘g‘ri hosil bo‘ladi, production’da esa hali ko‘rinmadi. Ichki xato sahifasi production’da ataylab server xatosini yuzaga keltirish orqali sinovdan o‘tkazilmadi.

1. Ruxsat berilgach lokal diffni ko‘rib chiqing, tekshirilgan fayllarnigina commit qiling va commit identifikatorini GitHub’dagi `main` bilan solishtiring.
2. `vercel.json` dagi `git.deploymentEnabled.main` qiymati `false`. GitHub’ga push live build’ni avtomatik boshlaydigan release amali sifatida ishlatilmaydi. Deployga alohida ruxsat berilgach, kerakli commitni Preview’da ishga tushiring. [Vercel Git sozlamalari](https://vercel.com/docs/project-configuration/git-configuration)
3. Preview yoki ajratilgan sinov muhitida oddiy va ma’mur test akkauntlari bilan kirish, tiklash, loyiha saqlash, Storage va ruxsat ajratilishini tasdiqlang. Keyin aniq commitni production’ga chiqaring va ikkala «Yangi loyiha» havolasi, canonical URL va callback’ni qayta tekshiring.

Audit bosqichida Git commit, GitHub push va Vercel deploy amalga oshirilmadi. Production bazasiga ma’lumot yozilmadi.

## Release holati — READY WITH LIMITATIONS

Mahalliy build va regressiyalar o‘tdi, yangi migratsiya yoki environment variable talab qilinmaydi. Reliz Preview tekshiruviga tayyor. Production’ga chiqarishdan oldin alohida hisoblar bilan jonli Auth, Storage, saqlash va ma’mur ruxsatlari tasdiqlanishi kerak.
