# ASCIORA — kod auditi va tuzatishlar

Boshlang‘ich Git holati `59f1a42`. Production manzili `https://asciora-iota.vercel.app/`. Tuzatishlar audit vaqtida ishchi katalogda sinovdan o‘tkazildi. Production’da faqat tizimga kirmasdan ochiladigan sahifalar va mehmon yo‘naltirishlari tekshirildi. Jonli foydalanuvchi yoki loyiha ma’lumotlariga yozuv yuborilmadi.

Production’dagi commitning aniq identifikatori tashqaridan tasdiqlanmadi. Ommaviy sahifalar va mehmon yo‘naltirishlarining Chromium kuzatuvida hydration xatosi yoki JavaScript istisnosi chiqmagan. Konsoldagi bitta xabar sinov uchun ataylab ochilgan mavjud bo‘lmagan manzilning kutilgan HTTP 404 javobiga tegishli edi.

Next.js App Router sessiya va sahifalarni serverda aniqlaydi. Tahrir va eksport brauzerda ishlaydi. Loyiha yozuvlari validatsiyadan o‘tib Supabase RPC’lariga yuboriladi. Jadvallar va Storage’da a’zo huquqlari RLS orqali ajratilgan.

**Holatlar.** `PASS` — ko‘rsatilgan muhitda tasdiqlandi. `FAIL` — xato qayta takrorlandi yoki talab bajarilmagan. `PARTIAL` — ayrim qismlar tekshirildi. `NOT TESTED` — talab qilingan muhit yoki kirish mavjud bo‘lmadi.

## Aniqlangan xatolar

| Holat | Xato va sababi | Lokal tuzatish va dalil |
| --- | --- | --- |
| PASS | «Yangi loyiha» bosilganda o‘rnatilgan doimiy qulf faqat studiya qayta ochilganda yo‘qolardi. O‘tish uzilgan yoki bekor qilinganida joriy komponent saqlanib qolar, ikkala havola ham keyingi bosishni e’tiborsiz qoldirardi. Chromium sinovida bitta o‘tish ataylab bekor qilinganda URL `?new=1`da qolishi qayta kuzatildi. | Qulf o‘rnini navigatsiya o‘tish holati egalladi. Tahrirlar haqidagi oyna tasdiqdan keyin yopiladi. Qayta bosish sinovi dastlab yiqildi, tuzatishdan so‘ng o‘tdi. Qoralama, loyiha va shablon kalitlari alohida prefiks oldi. |
| PASS | Saqlash natijasi manzilni asinxron almashtiradi. Yangi qoralamaga o‘tish bilan saqlash ustma-ust kelsa, eski natija manzilga ta’sir qilishi mumkin. | Natija faqat o‘sha manzil ochiq va o‘tish tugagan paytda qo‘llanadi. Kechikkan saqlash sinovida yangi qoralama manzili saqlandi. Ikki yangi saqlash turli identifikator oldi va avvalgi loyiha uchun o‘chirish so‘rovi yuborilmadi. |
| PASS | Saqlangan loyiha avval namuna rasmini muvaffaqiyatli yuklashga bog‘lanib qolgan edi. Namuna so‘rovi uzilsa, asl rasmga so‘rov ham yuborilmasdi. | Asl rasm va namuna mustaqil yuklanadi. Versiyani tiklashda asl rasm mavjud bo‘lsa, namuna talab qilinmaydi. Chromium’da namuna bloklanganda asl rasm ochildi, boshqa nom bilan nusxa saqlandi va avvalgi versiya tiklandi. |
| PASS | Parolni tiklashning PKCE kodli yo‘li har qanday muvaffaqiyatli kodni boshqaruv paneliga yo‘naltirardi. Bu hisobga kirish kodiga mos, lekin tiklash kodida yangi parol formasi ochilmaydi. | Callback Supabase SDK’ning `PASSWORD_RECOVERY` hodisasiga qarab `/auth?mode=update`ga o‘tadi. Oddiy kod, bekor qilingan kod va token-hash oqimlari alohida tekshirildi. Dalil mahalliy handler sinovidan olingan. |
| PASS | Maxsus belgilar tanlangandan keyin sozlamalarni tiklash studiya konfiguratsiyasini qaytarsa ham, tanlovning ichki holati «Maxsus»da qolardi. | Tiklash maxsus tanlovni yopadi. Shablon almashganda inspector yangi sozlamalar bilan qayta ochiladi. Brauzer sinovi avval `custom` qiymatida yiqildi, tuzatishdan so‘ng standart qiymatga qaytdi. |
| PASS | Production’dagi beshta ommaviy sahifa canonical havolasini chiqarmadi. | Sitemap’dagi beshta sahifaga o‘z canonical manzili qo‘shildi. Mahalliy yig‘ilishda manzil va tavsiflar brauzerda tekshirildi. |

Production’da autentifikatsiyalangan foydalanuvchi aynan nima sababdan o‘tish uzilishiga duch kelganini tasdiqlash uchun alohida sinov akkaunti kerak. Yuqoridagi birinchi xato haqiqiy Chromium’da, loyiha komponentlari va boshqariladigan navigatsiya yordamida takrorlandi. O‘tishning production App Router yoki tarmoqdagi asl hodisasi kuzatilmagan.

Ajratilgan Auth HTTP test muhitini Next build’ga ulash buyrug‘i avtomatik ijro nazorati bilan rad etildi. Shuning uchun lokal komponent va handler sinovlari ishlatildi. Ularning dalillari jonli Supabase sinovi sifatida baholanmagan.

## Funksiyalar bo‘yicha natijalar

| Yo‘nalish | Holat | Natija va muhit |
| --- | --- | --- |
| Production bosh sahifa, shablonlar, yordam, shartlar, maxfiylik | PASS | Chromium’da ochildi. Asosiy namuna chizildi, yorug‘ mavzuga o‘tildi. |
| Production mehmon uchun studio, dashboard va admin | PASS | Brauzer uchalasidan ham `/auth`ga o‘tdi. Xom HTTP javobida Next oqimli HTML qaytargani uchun yo‘naltirish brauzerda ham tekshirildi. |
| Production login, ro‘yxatdan o‘tish, parolni tiklash | PARTIAL | Sahifalar ochildi va formalar faol edi. Production’da forma yuborilmadi. |
| Login/logout, sessiya yangilanishi, email tasdiqlash, SMTP, Google OAuth va parolni almashtirish | NOT TESTED | Jonli test akkaunti, email qutisi va Google provayderiga kirish berilmagan. Repository konfiguratsiyasida email tasdiqlash yoqilgan. Production SMTP holati aniqlanmadi. |
| Auth callback va yo‘naltirish | PARTIAL | Mahalliy handler kodi, token hash, oddiy kirish, eskirgan havola va PKCE tiklash sinovlari o‘tdi. Jonli xat/OAuth callback bajarilmadi. |
| Profil va mavzu sozlamalari | PARTIAL | Mahalliy brauzerda foydalanuvchi nomi so‘rovi, parolni tiklash havolasi va mavzu tekshirildi. Jonli profil yangilanmadi. |
| Yangi qoralama, modal, qayta urinish, oddiy va mobil sidebar | PASS | Ishlab chiqarish yig‘ilishidan yuklangan brauzer sinovida havolalar bir necha marta bosildi. Tasdiqni bekor qilish, saqlamasdan o‘tish va 320 px oyna tekshirildi. Studio sessiyasi sinov komponentlarida modellashtirildi. |
| Autosave / saqlash, saqlangan qoralamani qayta ochish | PARTIAL | Ikki mustaqil `revision=0` so‘rovi, ikki ID, kechikkan javob va avvalgi loyiha tekshirildi. To‘rtta migratsiya PGlite’da bajarildi. Jonli Supabase qatori va fayl yozuvi kuzatilmadi. |
| Yangi nom, nusxalash, o‘chirish, sevimlilar va loyiha versiyalari | PARTIAL | Brauzerda yangi nom bilan nusxa saqlash, loyiha nomini o‘zgartirish, nusxalash, sevimlilar komandasi, versiyani tiklash va o‘chirish dialogini bekor qilish tekshirildi. PGlite’da versiyalar va tegishli server huquqi bilan yakuniy o‘chirish tekshirildi. Jonli fayllarda dublikat yoki o‘chirish amali bajarilmadi. |
| Bir nechta tab va yangilash | PARTIAL | PGlite eskirgan reviziyani rad etdi. Jonli akkauntning ikki brauzer oynasi va sahifa yangilangandan keyingi bulut saqlovi sinovdan o‘tmadi. |
| Fayl, URL, drag-and-drop va clipboard | PASS | Mahalliy Chromium’da rasm tanlash, sudrab tashlash, clipboard hodisasi, HTTPS havola importi va manba ruxsati berilmagandagi xabar sinovdan o‘tdi. |
| ASCII, belgilar va shriftlar, yorug‘lik, rang, zichlik, effektlar | PASS | Gliflar va mustaqil effektlar kadrlar bilan taqqoslandi. Shrift, belgilar, zichlik, yorug‘lik, rang va tiklash boshqaruvlari bosib tekshirildi. |
| Maska, kadr nisbati, jonli natija, oldin/keyin, undo/redo va fullscreen | PASS | Niqob chizildi, kvadrat canvas o‘lchandi va tahrirlash, taqqoslash hamda ijro boshqaruvlari Chromium’da ishlatildi. |
| Speed/Quality va 10 shablon | PASS | Ikkala sifat rejimi tanlandi. 10 tanlov nomi, farqli jonli kadrlar, sozlama va shablon so‘rovlari tekshirildi. |
| Eksport | PASS | Mahalliy Chromium’da PNG va JPG asl piksel o‘lchamida ochildi. WebM va MP4 treklarining o‘lchami, haqiqiy kadr soni, davomiyligi va animatsiyasi o‘qildi. 720p, 1080p, 1440p, ikki yo‘nalishdagi 4K, 24/30/60 FPS, bekor qilish va yuklab olish bitta qurilmada sinovdan o‘tdi. |
| Admin sahifasi va statistikasi | PARTIAL | Mahalliy jadvalda nomlar, `DD.MM.YYYY`, Toshkent vaqti, qidirish parametrlari va bloklash/tiklash so‘rovlari sinovdan o‘tdi. PGlite’da tashriflar, faollik, reyting, eksportlar, loyihalar va ma’mur ruxsati tekshirildi. |
| Jonli admin va oddiy foydalanuvchi huquqlari | NOT TESTED | Jonli ma’mur va a’zo test akkauntlari berilmagan. Hech bir real hisob bloklanmadi. |
| RLS, ACL, Storage va rate limit | PASS | To‘rtta migratsiya PGlite’da. Alohida foydalanuvchi, bloklangan a’zo, ma’mur va server roli, versiya egaligi, jadval va funksiya ruxsatlari hamda so‘rov cheklovi sinovdan o‘tdi. Storage siyosati SQL darajasida sinaldi. |
| Jonli Storage, tokenlar va signed URL | NOT TESTED | Jonli test akkaunti mavjud emas. Fayl yuklash, nusxalash va tozalashning production Storage oqimi ochiq band. |
| Input validation, XSS, SQL injection va SSRF | PARTIAL | Turlar va hajm chegaralari, API origin/qabul qilinadigan so‘rovlar, parametrli RPC, React matn renderi hamda URL importining brauzerda bajarilishi ko‘rib chiqildi. Keng qamrovli tashqi xavfsizlik sinovi bajarilmadi. |
| Dizayn va ekran o‘lchamlari | PASS | 320, 375, 768, 1024, 1440 va 1920 px. Ommaviy sahifalar, sidebar, modal va ma’mur jadvali Chromium’da tekshirildi. Ma’mur va studiya ko‘rinishlari mahalliy sinov ma’lumotlaridan yuklandi. |
| SEO va Vercel sozlamasi | PARTIAL | Ommaviy metadata, canonical, robots, sitemap, favicon, Open Graph rasmi va 404 tekshirildi. Canonical tuzatish mahalliy. Production manzili robots va sitemap’da to‘g‘ri. |

## Xavfsizlik va ma’lumotlar

- Ommaviy auth holatida himoyalangan sahifalar yo‘naltirildi. Jadval RLS va server RPC ma’mur huquqlari PGlite sinovida tasdiqlandi. `service_role` uchun mavjud minimal o‘chirish huquqlari ko‘rib chiqildi. [Supabase server sessiyasi](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- Server maxfiy kaliti server modulidan o‘qiladi. Brauzerga yuboriladigan yig‘ma fayllarda shu kalitga havola hamda ma’lum maxfiy kalit imzolari topilmadi. 15 ta Git commit ham ma’lum maxfiy kalit imzolari bo‘yicha tekshirildi. Git kuzatadigan yagona muhit shabloni `.env.example`. Bog‘liqliklar bo‘yicha `npm audit` 0 ta ma’lum zaiflik ko‘rsatdi.
- Build, brauzer va sinov muhiti uchun environment qiymatlari hisobotga kiritilmadi. Production’da registratsiya, ma’mur yozuvi, Storage amali yoki boshqa ma’lumot o‘zgartiruvchi so‘rov bajarilmadi.

## O‘zgargan fayllar

- `src/components/studio.tsx`, `src/app/studio/page.tsx` — qayta urinish, qoralama identifikatori, saqlashdan keyingi URL va asl rasmni namunadan mustaqil yuklash.
- `src/components/inspector.tsx` — belgilar sozlamalarini tiklash.
- `src/app/auth/callback/route.ts` — PKCE parol tiklash yo‘naltirishi.
- `src/app/page.tsx`, `src/app/templates/page.tsx`, `src/app/usage/page.tsx`, `src/app/privacy/page.tsx`, `src/app/terms/page.tsx` — canonical metadata.
- `tests/unit/auth-callback.test.ts`, `tests/e2e/studio.spec.ts`, `tests/e2e/workspace.spec.ts`, `tests/e2e/workspace-fixture.tsx` — mahalliy regressiya va brauzer sinovlari.

## Brauzerda ochilgan eksport fayllari

Windows, Intel Core i3-1305U, 7,73 GiB RAM, Chromium. Sakkizta PNG/JPG faylining turi, piksellari va o‘lchami tekshirildi. Har bir video bir soniyalik.

| Format | Piksel o‘lchami | Fayldan o‘qilgan kadrlar |
| --- | --- | --- |
| WebM | 1920 × 1080 | 24 |
| WebM | 2560 × 1440 | 30 |
| WebM | 3840 × 2160 | 24 |
| WebM | 2160 × 3840 | 24 |
| WebM | 1280 × 720 | 60 |
| MP4 | 1280 × 720 | 30 |

Video treklari qayta ochilib, boshidagi va keyingi kadrlar taqqoslandi. 4K sinovlarini kodlash va faylni qayta o‘qish har yo‘nalishda 2–3 soniya atrofida davom etdi. Davomiy kodlash yuklamasi va boshqa brauzerlarning imkoniyati alohida tekshirilmadi.

## Yakuniy sinovlar soni

| Sinov | Holat | Natija |
| --- | --- | --- |
| `npm run typecheck`, `npm run lint` | PASS | Ikkalasi ham muvaffaqiyatli yakunlandi. |
| `npm test` | PASS | 19 o‘tdi, 0 muvaffaqiyatsiz. PGlite integratsiyasi shu to‘plamda. |
| `npm run build` | PASS | Ishlab chiqarish yig‘ilishi va uning TypeScript bosqichi yakunlandi. |
| `npm run test:e2e` | PASS | Ishlab chiqarish yig‘ilishi asosida Chromium’da 16 o‘tdi, 0 muvaffaqiyatsiz. Jonli akkaunt ssenariysi uchun 1 ta test `NOT TESTED`. |
| Dev rejimidagi regressiya tekshiruvi | PASS | O‘tishni qayta urinish va namuna bloklanganida asl rasmni ochish so‘nggi kod bilan yana ikki testda o‘tdi. |
| Tuzatishdan oldingi regressiyalar | FAIL | Uzilgan o‘tishdan keyingi takroriy bosish, maxsus belgilarni tiklash va namuna bloklanganida asl rasmni ochish alohida urinishlarda muvaffaqiyatsiz bo‘lgan. Yakuniy yig‘ilishda uchalasi o‘tdi. |

Mahalliy yakuniy test to‘plamida **35 ta test o‘tdi**, **0 ta test muvaffaqiyatsiz**, **1 ta test o‘tkazilmadi**. Dev rejimidagi qayta sinovlar bu songa takroran qo‘shilmadi.

## Production’ga chiqarishdan oldin

1. Staging Supabase muhiti, tasdiqlangan oddiy a’zo, ma’mur va sinov email qutisi bilan yuqori ustuvor ssenariyni to‘liq ulang. Avval akkauntga kirib admin yoki paneldan studiyaga o‘ting, ikkala havolani ketma-ket ishlating, tahrirdan keyin bekor qilish, tasdiqlash, saqlash va qayta ochishni tekshiring.
2. Tasdiqlash xati, PKCE va token-hash tiklash, Google OAuth, sessiya yangilanishi va bloklangan hisob holatini maxsus akkauntlarda sinang. Ajratilgan Storage’da yuklash, nusxalash, imzolangan URL, eski reviziya va tozalashni yakunlang.
3. Lokal tuzatish ishlaganidan keyin production’da alohida tasdiqlangan versiya bilan canonical URL, authorization va studiya navigatsiyasini qayta tekshiring.
