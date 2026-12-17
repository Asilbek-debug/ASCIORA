# ASCIORA yakuniy auditi

ASCIORA rasmlarni harf va raqamlardan hosil qilingan animatsiyalarga aylantiradi. Ushbu audit o‘zbekcha interfeysni, lokal ishlashni va nashrga tayyorgarlikni qamrab oladi. Sinov muhiti Windows, Intel Core i3-1305U, 7,73 GiB tezkor xotira va Chromium brauzeridan iborat.

## Natijalarni o‘qish

✅ Amalda tekshirildi · ⚠️ Qisman tekshirildi yoki tashqi sozlashga bog‘liq · ❌ Bajarilmagan · ❓ Tekshirib bo‘lmadi.

Har bir jadval qatori bir xil ulushga ega. Tayyorlik foizi ✅ qatorlar sonini barcha qatorlar soniga bo‘lib hisoblanadi. PostgreSQL sinovi bazadagi amallarni mahalliy tasdiqlaydi. Himoyalangan sahifalarning brauzer sinovlarida ishlab turgan interfeys komponentlariga namunaviy ma’lumot beriladi. Jonli sessiya, elektron pochta va bulutdagi fayllar uchun Supabase ulanishi talab etiladi.

**Tayyorlik 64,7%**. 51 banddan 33 tasi ✅, 17 tasi ⚠️ va 1 tasi ❓. ❌ holatida band yo‘q.

| Bo‘lim | Holat | Dalil |
| --- | --- | --- |
| ASCIORA nomi, logotip va favicon | ✅ | Brauzer sarlavhasi, header logotipi, SVG va ICO javoblari tekshirildi. |
| KREYX_7 va @KREYX_7YT | ✅ | Metallik bezak tekshirildi. Doimiy headerdagi kanal havolasi yangi oynaga sozlangan. |
| Bosh sahifa, yordam, maxfiylik va shartlar | ✅ | Matnlar, shior, sahifa sarlavhasi va tavsiflar o‘zbekchalashtirildi. |
| Kirish, ro‘yxatdan o‘tish va parolni tiklash interfeysi | ✅ | Sahifa sarlavhalari, forma tekshiruvi va o‘tishlar brauzerda sinovdan o‘tdi. |
| Boshqaruv, studiya, loyihalar va sevimlilar interfeysi | ✅ | Haqiqiy sahifa komponentlari brauzerda namunaviy ma’lumot bilan ochildi. |
| Profil, sozlamalar va ma’muriyat interfeysi | ✅ | Sahifa komponentlari, o‘zbekcha ro‘yxat va sonlar namunaviy ma’lumot bilan tekshirildi. |
| Yuklanish, xatolik va bildirishnomalar | ✅ | 404, forma xatolari, rasm havolasi va eksportni bekor qilish xabarlari tekshirildi. |
| Sana, vaqt va raqamlar | ✅ | Toshkent vaqtida yarim tundan o‘tish va o‘nlik kasrlar sinovdan o‘tdi. |
| Ro‘yxatdan o‘tish va tizimga kirish | ⚠️ | Formalar ishlaydi. Yangi akkaunt yaratish va jonli sessiya sinovi Supabase ulanishiga bog‘liq. |
| Tasdiqlash xati va parolni tiklash xati | ⚠️ | Shablon va mahalliy mavzular tayyorlandi. Xat yetkazilishi va havoladan foydalanish hali sinovdan o‘tmadi. |
| Google orqali kirish | ⚠️ | Sozlash kodi mavjud. OAuth provayderi va qaytish manzili kerak. |
| Tizimdan chiqish va sessiyani yangilash | ❓ | Tasdiqlangan sinov akkaunti mavjud emas. |
| Profilni yangilash, akkauntni o‘chirish | ⚠️ | Interfeys va server amallari ko‘rildi. Jonli tasdiqlash hamda fayllarni tozalash sinovi kerak. |
| Himoyalangan sahifalar | ✅ | Mehmon studiya yoki ma’muriyatga kirganda tizimga kirish sahifasiga yo‘naltiriladi. |
| Fayl, sudrab tashlash, nusxalangan rasm | ✅ | Studiyada uchala kirish usuli ham haqiqiy WebP fayli bilan ishlatildi. |
| HTTPS havolasi orqali import | ✅ | Ruxsat bergan va rasmni olishga yo‘l bermagan manba javoblari brauzerda sinovdan o‘tdi. |
| JPG, PNG, WebP, AVIF va rasm o‘lchamlari | ✅ | Haqiqiy rasmlar dekodlandi. Fayl sarlavhasi, hajm va o‘lcham chegaralari tekshirildi. |
| ASCII belgilari, asl ranglar, o‘lcham va zichlik | ✅ | Gliflar to‘plamidan raqamlar va kichik harflar kuzatildi. Belgilar o‘lchami, zichligi va asl rangli chiqish taqqoslandi. |
| Ko‘z, soch, nafas va kiyim | ✅ | Haqiqiy surat piksellarida har bir ta’sir alohida kadr bilan tekshirildi. Kiyim harakati tana maskasidagi shamol orqali hosil bo‘ladi. |
| Shamol, yomg‘ir, qor va tuman | ✅ | Har biri alohida yoqilib, harakatsiz kadr bilan taqqoslandi. |
| Gul, barg, kamera va chuqurlik hissi | ✅ | Har bir parametr suratdan hosil qilingan kadrni o‘zgartirdi. |
| Raqamli buzilish, raqamli yomg‘ir va maska | ✅ | Raqamli ta’sirlar alohida tekshirildi. Studiyada maska chizildi. |
| O‘nta shablonning nomi, jonli namunasi va tanlash | ✅ | Har bir shablon tanlandi. Qat’iy vaqtdagi kadrlar 10 xil chiqdi va har birida harakat tasdiqlandi. |
| Shablonni tahrirlash va studiyaga uzatish | ✅ | O‘nta shablonda tezlik va dastlabki qiymatni tiklash tekshirildi. «Jonli fon» shablonida studiyaga yuborilgan manzildagi sozlamalar ham tekshirildi. |
| Shablonni sevimlilarga qo‘shish | ⚠️ | Barcha 10 tugmaning brauzerdagi holati va yuborgan so‘rovi tekshirildi. Qo‘shish, olib tashlash va ikki akkaunt o‘rtasidagi ajratish PostgreSQL’da ishladi. |
| Studiya paneli, ijro, vaqt shkalasi, solishtirish va to‘liq ekran | ✅ | Brauzerda ijroni to‘xtatish, vaqtni surish va boshidan boshlash, asl rasmga o‘tish hamda to‘liq ekran ishlatildi. |
| O‘zgartirishni bekor qilish va qayta qo‘llash | ✅ | Belgilar o‘lchami o‘zgartirildi, eski qiymat tiklandi va o‘zgartirish qayta qo‘llandi. |
| Yangi loyiha, saqlash va avtomatik saqlash | ⚠️ | PostgreSQL’da yangi loyiha va parallel tahrirlar sinovdan o‘tdi. Jonli avto-saqlash E2E o‘tkazilishi kerak. |
| Qayta ochish, tahrirlash, yangi nom bilan saqlash va nusxalash | ⚠️ | Komponent, server amallari va baza kodi tekshirildi. Asl faylni bulutdan o‘qish va ko‘chirish kerak. |
| Loyihani o‘chirish va loyiha sevimlilari | ⚠️ | Egalik tekshiruvi bazada tasdiqlandi. Jonli o‘chirish uchun maxfiy server kaliti kerak. |
| Versiyalar tarixi va oldingi nusxani tiklash | ⚠️ | PostgreSQL’da tarix, tartib va ajratish tasdiqlandi. Brauzerdan jonli tiklash sinovi kerak. |
| PNG va JPG haqiqiy chiqishi | ✅ | Har ikki formatdan rasm ochildi. Turli sifat va nisbatlar o‘lchandi. |
| WebM va MP4 haqiqiy chiqishi | ✅ | Video treki, konteyner, piksel o‘lchami, davomiylik va kadr almashishi tekshirildi. |
| 720p, 1080p va 1440p | ✅ | Tayyor fayllar ochilib o‘lchandi. |
| 4K yotiq va tik | ✅ | 3840 × 2160 va 2160 × 3840 PNG hamda WebM fayllari ochildi. |
| Tomonlar nisbati va kadr tezligi | ✅ | 16:9, 9:16, 1:1, 4:5 va 3:2; 24, 30 va 60 kadr/soniya sinovdan o‘tdi. |
| Eksportni bekor qilish va yuklab olish | ✅ | Ikkinchi kadrdan so‘ng jarayon to‘xtatildi. Dialogdan JPG yuklab olinib, fayl imzosi tekshirildi. |
| Ma’mur sessiyasi va foydalanuvchini bloklash | ⚠️ | Oddiy a’zo uchun ma’mur RPC amallari rad etildi. PostgreSQL’da bloklash va qayta faollashtirish ishladi. Jonli ma’mur sessiyasi kerak. |
| Ma’mur statistikasi, reyting, qidiruv va filtr | ⚠️ | PostgreSQL’da sanalgan tashrif, faol akkaunt, loyiha, eksport, reyting, qidiruv va filtr tekshirildi. Jonli Supabase ma’lumotlari hali sinovdan o‘tmadi. |
| RLS va server ruxsatlari | ✅ | Mahalliy PostgreSQL’da egasi, begona a’zo va ma’mur huquqlari ajratildi. API va himoyalangan sahifalardagi server tekshiruvlari ko‘rildi. |
| Private Storage | ⚠️ | Saqlash jadvali siyosati va begona a’zoga yopiq ma’lumot tasdiqlandi. Bulutdagi bucket va vaqtinchalik imzolangan havola sinovi kerak. |
| Maxfiy kalitlar, Git va bog‘liqliklar | ✅ | Muhit fayllarini e’tiborsiz qoldirish qoidalari, tarixdagi fayllar va keng tarqalgan kalit imzolari tekshirildi. `npm audit` 0 ta ma’lum zaiflik qaytardi. |
| XSS va brauzer himoya sarlavhalari | ⚠️ | Foydalanuvchi matnlari React matn tugunlarida chiqariladi. CSP iframe, plagin va forma manzilini cheklaydi. Skript manbalari uchun to‘liq CSP va keng xavfsizlik testi qolgan. |
| SSRF va fayl tekshiruvi | ✅ | Ommaviy URL so‘rovi brauzerning o‘zidan, hisob ma’lumotlarisiz yuboriladi. Format, hajm va piksel limitlari tekshirildi. |
| So‘rovlar sonini cheklash va sessiya himoyasi | ⚠️ | Reyting uchun so‘rovlar cheklovi PostgreSQL’da ishladi. Jonli cookie yangilanishi va Auth xizmatining cheklovlari sinovdan o‘tmadi. |
| 320, 375, 768, 1024, 1366 va 1920 px | ✅ | Ommaviy sahifalar va a’zo interfeys komponentlari, header, yon menyu va eksport oynasi tekshirildi. |
| i3 qurilmada CPU, xotira va 4K eksport | ⚠️ | Bitta Windows qurilmada qisqa o‘lchov olindi. Uzoq ish seansida umumiy xotira va grafik xotira oqishi profil qilinmagan. |
| TypeScript, ESLint, Vitest va ishlab chiqarish yig‘ilishi | ✅ | Mahalliy skriptlar muvaffaqiyatli yakunlandi. |
| E2E dasturi | ⚠️ | Mahalliy va namunaviy ma’lumotli sinovlar bajarildi. Jonli a’zo ssenariysi uchun test hisobi talab etiladi. |
| GitHub uchun mahalliy tayyorgarlik | ✅ | README, .env.example, .gitignore, migratsiyalar, lockfile, tarix va mahalliy commit tekshirildi. |
| Vercel uchun tayyorgarlik | ⚠️ | `vercel.json` va ishlab chiqarish yig‘ilishi tekshirildi. Muhit qiymatlari, ommaviy manzil va Preview sinovi hali kerak. |

## Tuzatilgan muammolar

- Sahifa tili eski saqlangan sozlama bilan inglizchaga qaytardi. O‘zbek tili doimiy qilindi, qorong‘i va yorug‘ mavzu sozlamasi qoldi. Shior va ijtimoiy tarmoq rasmi ham moslashtirildi.
- Ayrim kirish xatolari va brauzerning standart forma xabarlari inglizcha chiqardi. O‘zbekcha xabarlar va noma’lum xato uchun umumiy matn qo‘shildi.
- Uzun shablon yozuvlari tor kartalarda siqilardi. Sarlavhalar va tugmalarga o‘ralish qoidalari qo‘shildi.
- 320 px kenglikda studiyaning boshqaruv paneli va eksport tugmasi ekrandan chiqardi. Sarlavhalar qatorga sig‘adigan qilindi, saqlash tugmasining ekran o‘quvchi uchun nomi belgilandi.
- Rasm dekoderi Web Worker yarata olmaganda yoki undan javob kelmaganda to‘xtab qolishi mumkin edi. Bunday paytda brauzerning asosiy tasvir dekoderiga o‘tiladi.
- 300 × 150 o‘lchamli asl rasm solishtirishda bo‘sh qolardi. Taqqoslash tasviri birinchi ishlatishda haqiqiy piksellar bilan to‘ldiriladi.
- Next.js lokal URL’ni `localhost` sifatida ichki qayta ishlagani uchun `127.0.0.1` orqali yuborilgan yozish so‘rovlarini server rad etardi. Server tekshiruvi so‘rovning haqiqiy manzilini ishlatadi. Auth’dan qaytish yo‘li ham brauzer ochgan manzilda qoladi.
- Eski bazadagi 10 tizim shabloni uchun nom migratsiyasi qo‘shildi. Eski jadvallardagi shablon identifikatorlari saqlangan.

## Harakat qanday hosil bo‘ladi

Ko‘z, soch, nafas, kiyim va barg harakati belgilangan rasm sohalarining koordinatalarini siljitish orqali hosil bo‘ladi. Ko‘z yumilishi ko‘z atrofidagi piksellarni siqadi. Kiyim siljishi shamol va tana maskasiga bog‘liq. Bu usul to‘qima yoki yuzning uch o‘lchamli modelini yaratmaydi. Yomg‘ir, qor, raqamli yomg‘ir va tushayotgan barglar belgilardan iborat alohida animatsiya qatlamidir. Tuman yorug‘likni o‘zgartiradi. Kamera va parallax tasvirni siljitib, konturlar asosida chuqurlik hissini beradi.

MediaPipe portret namunasida bitta yuz, ikkita ko‘z maskasi, soch va kiyim sohasi topildi. Modelni birinchi olish va ishga tushirish taxminan 20 soniya davom etdi. [Sinov portreti](https://storage.googleapis.com/mediapipe-assets/portrait.jpg)

## O‘lchovlar

1366 px ekranda, Intel UHD Graphics bilan bosh sahifa namunasi besh soniyada o‘rtacha 29,9 kadr/soniya chizdi. Chromium rendererining asosiy oqimi vaqtning taxminan 19,2 foizida band bo‘ldi. Ijro to‘xtatilganda bu 3,2 foizni, chizilgan kadrlar soni esa nolni tashkil etdi. Bu ko‘rsatkich butun kompyuter protsessorining yuklanish darajasidan farq qiladi.

Bosh sahifa va shablonlar o‘rtasida to‘rt marta o‘tilgach JavaScript xotirasining tozalashdan keyingi qiymatlari 10,7 → 12,9 → 13,2 → 13,3 → 13,7 MiB bo‘ldi. Qisqa o‘lchov uzoq ish davomida xotira barqarorligi haqida xulosa chiqarish uchun yetarli emas.

| Haqiqiy video | O‘lcham | Kadrlar | Davomiylik |
| --- | --- | --- | --- |
| WebM | 1920 × 1080 | 24 | 1 soniya |
| WebM | 2560 × 1440 | 30 | 1 soniya |
| WebM | 3840 × 2160 | 24 | 1 soniya |
| WebM | 2160 × 3840 | 24 | 1 soniya |
| WebM | 1280 × 720 | 60 | 1 soniya |
| H.264 MP4 | 1280 × 720 | 30 | 1 soniya |

UHD WebM namunalarini tayyorlash va qayta o‘qish har bir yo‘nalishda 2,7–3,0 soniya davom etdi. Sakkizta PNG va JPG eksporti jami 2,4 soniya atrofida yakunlandi. Uzoq videolar uchun vaqt qurilma va sahna murakkabligiga bog‘liq.

## Texnik testlar

| Sinov | Natija |
| --- | --- |
| `npm run typecheck` | Muvaffaqiyatli |
| `npm run lint` | Muvaffaqiyatli |
| `npm test` | 3 faylda 14 test muvaffaqiyatli |
| `npm run build` | Ishlab chiqarish yig‘ilishi muvaffaqiyatli |
| `npm run test:e2e` | Chromium’da 8 test muvaffaqiyatli. Jonli a’zo bo‘yicha 1 test Supabase hisobisiz o‘tkazilmadi. |
| `npm audit` | 0 ta ma’lum zaiflik |

## Nashrdan oldingi ishlar

Supabase ulanishi uchun mahalliy muhit qiymatlari, tasdiqlangan sinov a’zosi va ma’mur akkaunti kerak. Tasdiqlash va tiklash xatlari hamda Google kirishi uchun Auth sozlamalarini amalda tekshirish zarur. SQL migratsiyalari, elektron pochta shablonlari va qaytish manzillari README’da berilgan. [Supabase SSR sessiyalari](https://supabase.com/docs/guides/auth/server-side/creating-a-client) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Storage bucket](https://supabase.com/docs/guides/storage/buckets/fundamentals)

Git remote ulanmagan. GitHub’ga yuborish va Vercel’da nashr qilish bu audit doirasida bajarilmadi. Yakuniy mahalliy commit identifikatorini `git rev-parse --short HEAD` orqali ko‘rish mumkin. Mahalliy server [127.0.0.1:3000](http://127.0.0.1:3000/) manzilida ishga tushirildi.
