const translations: Record<string, string> = {
  "Choose a valid JPG, PNG, WebP or AVIF image.": "Yaroqli JPG, PNG, WebP yoki AVIF rasmini tanlang.",
  "Image dimensions are too large. Resize it below 36 megapixels and 16,000 px per side.": "Rasm o‘lchamini kichraytiring. Rasm 36 megapikseldan va har bir tomoni 16 000 pikseldan oshmasin.",
  "Image size must be between 1 byte and 16 MB.": "Rasm fayli bo‘sh bo‘lmasligi va hajmi 16 MB dan oshmasligi kerak.",
  "Paste a complete HTTPS image URL.": "To‘liq HTTPS rasm manzilini kiriting.",
  "Use an HTTPS image URL without embedded credentials.": "Kirish ma’lumotlari yozilmagan HTTPS rasm manzilidan foydalaning.",
  "The image could not be reached. The host may block CORS. Download the file and upload it instead.": "Rasmni havola orqali olib bo‘lmadi. Havolani tekshiring yoki rasmni qurilmangizga saqlab, studiyaga fayl sifatida yuklang.",
  "The image server did not return a readable image.": "Manba serveri o‘qish mumkin bo‘lgan rasmni qaytarmadi.",
  "The image exceeds the 16 MB upload limit.": "Rasm 16 MB chegarasidan katta.",
  "This browser could not decode the image.": "Brauzer rasmni o‘qiy olmadi.",
  "The project changed in another tab. Reopen it to continue.": "Loyiha boshqa sahifada o‘zgardi. Davom etish uchun loyihani qayta oching.",
  "You do not have access to this operation.": "Bu amal uchun sizda ruxsat yo‘q.",
  "Too many requests. Try again shortly.": "So‘rovlar juda ko‘p. Birozdan so‘ng qayta urinib ko‘ring.",
  "Project limit reached": "Loyihalar soni chegaraga yetdi.",
  "Invalid origin or request type.": "So‘rov manzili yoki turi yaroqsiz.",
  "Invalid request.": "So‘rov ma’lumotlari yaroqsiz.",
  "Sign in first.": "Avval tizimga kiring.",
  "Account access is restricted.": "Bu hisobga kirish cheklangan.",
  "Project not found.": "Loyiha topilmadi.",
  "Administrator access required.": "Bu amal uchun ma’mur ruxsati kerak.",
  "Account and project deletion require server configuration.": "Hisob va loyihalarni o‘chirish xizmati hali sozlanmagan.",
  "The operation could not be completed. Try again shortly.": "Amalni bajarib bo‘lmadi. Birozdan so‘ng qayta urinib ko‘ring.",
  "This version’s original image is unavailable.": "Loyihaning bu nusxasidagi asl rasmni topib bo‘lmadi.",
  "Thumbnail could not be rendered.": "Loyiha uchun kichik ko‘rinish tayyorlab bo‘lmadi.",
  "Image type cannot be saved.": "Bu formatdagi rasmni saqlab bo‘lmaydi.",
  "WebCodecs video encoding is unavailable in this browser. Try a current Chrome or Edge, or export PNG/JPG.": "Bu brauzer video fayl tayyorlay olmaydi. Chrome yoki Edge brauzerining yangi talqinidan foydalaning yoki PNG yoxud JPG formatini tanlang.",
  "The encoder cannot produce this resolution or FPS. Try 1080p at 30 FPS or choose another format.": "Bu o‘lcham yoki kadr tezligida video tayyorlab bo‘lmaydi.",
  "The video encoder returned an empty file.": "Tayyor video fayli bo‘sh. Boshqa o‘lcham yoki formatda urinib ko‘ring.",
  "The browser could not produce this image.": "Brauzer rasm faylini yarata olmadi.",
  "Canvas rendering is unavailable.": "Brauzer tasvirni chiza olmayapti. Sahifani qayta yuklang yoki boshqa brauzerda sinab ko‘ring.",
  invalid_credentials: "Elektron pochta manzili yoki parol noto‘g‘ri.",
  email_not_confirmed: "Avval elektron pochta manzilingizni tasdiqlang.",
  user_already_exists: "Bu elektron pochta manzili allaqachon ro‘yxatdan o‘tgan.",
  over_email_send_rate_limit: "Qisqa vaqtda juda ko‘p xat so‘raldi. Birozdan keyin yana urinib ko‘ring.",
  over_request_rate_limit: "So‘rovlar juda ko‘p. Birozdan so‘ng qayta urinib ko‘ring.",
  weak_password: "Mustahkamroq parol tanlang.",
  otp_expired: "Havola yoki kod eskirgan.",
  session_expired: "Sessiya tugadi. Qayta kiring.",
};

export class UserFacingError extends Error {}

export function localError(error: unknown, fallback = "Amalni bajarib bo‘lmadi. Birozdan keyin yana urinib ko‘ring.") {
  if (error instanceof UserFacingError) return error.message;
  const details = error as { message?: unknown; code?: unknown } | null | undefined;
  const message = typeof error === "string" ? error : typeof details?.message === "string" ? details.message : "";
  const translate = (key: string) => Object.hasOwn(translations, key) ? translations[key] : undefined;
  const code = typeof details?.code === "string" ? translate(details.code) : undefined;
  const suffix = " Suggested fallback: 1080p at 30 FPS.";
  if (message.endsWith(suffix)) {
    const detail = translate(message.slice(0, -suffix.length)) ?? "4K formatida fayl tayyorlab bo‘lmadi.";
    return `${detail} 1080p o‘lcham va soniyasiga 30 kadrni tanlab ko‘ring.`;
  }
  return code ?? translate(message) ?? fallback;
}
