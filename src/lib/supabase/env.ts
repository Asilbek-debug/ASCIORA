export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const configured = !!(supabaseUrl && publicKey);
export const googleEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH === "true";
export const bucket = "project-images";
