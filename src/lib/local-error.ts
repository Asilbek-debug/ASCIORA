const translations: Record<string, string> = {
  "Choose a valid JPG, PNG, WebP or AVIF image.": "Yaroqli JPG, PNG, WebP yoki AVIF rasmini tanlang.",
  "Image dimensions are too large. Resize it below 36 megapixels and 16,000 px per side.": "Rasm juda katta. Uni 36 megapiksel va har tomoni 16 000 pikseldan kichik qilib o‘zgartiring.",
  "Image size must be between 1 byte and 16 MB.": "Rasm hajmi 1 baytdan 16 MB gacha bo‘lishi kerak.",
  "Paste a complete HTTPS image URL.": "To‘liq HTTPS rasm manzilini kiriting.",
  "Use an HTTPS image URL without embedded credentials.": "Kirish ma’lumotlari yozilmagan HTTPS rasm manzilidan foydalaning.",
  "The image could not be reached. The host may block CORS. Download the file and upload it instead.": "Rasmga ulanib bo‘lmadi. Manba CORS orqali kirishni cheklagan bo‘lishi mumkin. Faylni qurilmangizga saqlab, studiyaga yuklang.",
  "The image server did not return a readable image.": "Manba serveri o‘qish mumkin bo‘lgan rasmni qaytarmadi.",
  "The image exceeds the 16 MB upload limit.": "Rasm 16 MB chegarasidan katta.",
  "This browser could not decode the image.": "Brauzer rasmni o‘qiy olmadi.",
  "The project changed in another tab. Reopen it to continue.": "Loyiha boshqa sahifada o‘zgardi. Davom etish uchun loyihani qayta oching.",
  "You do not have access to this operation.": "Bu amal uchun sizda ruxsat yo‘q.",
  "Too many requests. Try again shortly.": "So‘rovlar juda ko‘p. Birozdan so‘ng qayta urinib ko‘ring.",
  "Project limit reached": "Loyihalar soni chegaraga yetdi.",
  "Invalid origin or request type.": "So‘rov manzili yoki turi yaroqsiz.",
  "Invalid request.": "So‘rov ma’lumotlari yaroqsiz.",
  "Sign in first.": "Avval akkauntingizga kiring.",
  "Account access is restricted.": "Akkauntga kirish cheklangan.",
  "Project not found.": "Loyiha topilmadi.",
  "Administrator access required.": "Admin ruxsati talab qilinadi.",
  "Account and project deletion require server configuration.": "Akkaunt va loyihani o‘chirish uchun server sozlanishi kerak.",
  "The operation could not be completed. Try again shortly.": "Amalni bajarib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.",
  "This version’s original image is unavailable.": "Bu versiyaning asl rasmi mavjud emas.",
  "WebCodecs video encoding is unavailable in this browser. Try a current Chrome or Edge, or export PNG/JPG.": "Bu brauzer WebCodecs video enkoderini qo‘llamaydi. Chrome yoki Edge’ning yangi versiyasini sinang yoki PNG/JPG eksport qiling.",
  "The encoder cannot produce this resolution or FPS. Try 1080p at 30 FPS or choose another format.": "Enkoder bu o‘lcham yoki FPS’ni qo‘llamaydi. 1080p 30 FPS yoki boshqa formatni tanlang.",
  "The video encoder returned an empty file.": "Video enkoderi bo‘sh fayl qaytardi.",
  "The browser could not produce this image.": "Brauzer rasm faylini yarata olmadi.",
  invalid_credentials: "Email yoki parol xato.",
  email_not_confirmed: "Avval emailingizni tasdiqlang.",
  user_already_exists: "Bu email orqali akkaunt mavjud.",
  over_email_send_rate_limit: "Email yuborish chegarasiga yetildi. Birozdan so‘ng qayta urinib ko‘ring.",
  over_request_rate_limit: "So‘rovlar juda ko‘p. Birozdan so‘ng qayta urinib ko‘ring.",
  weak_password: "Kuchliroq parol tanlang.",
  otp_expired: "Havola yoki kod eskirgan.",
  session_expired: "Sessiya tugadi. Qayta kiring.",
};

export function localError(error: unknown, en = "The operation could not be completed. Try again shortly.", uz = "Amalni bajarib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.") {
  const lang = typeof document === "undefined" ? "en" : document.documentElement.lang;
  const details = error as { message?: unknown; code?: unknown } | null | undefined;
  const message = typeof error === "string" ? error : typeof details?.message === "string" ? details.message : en;
  if (lang !== "uz") return message;
  const code = typeof details?.code === "string" ? translations[details.code] : undefined;
  const suffix = " Suggested fallback: 1080p at 30 FPS.";
  if (message.endsWith(suffix)) return (translations[message.slice(0, -suffix.length)] ?? "4K eksport yakunlanmadi.") + " 1080p 30 FPS rejimini sinang.";
  return code ?? translations[message] ?? uz;
}
