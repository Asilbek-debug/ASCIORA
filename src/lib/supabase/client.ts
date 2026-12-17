import { createBrowserClient } from "@supabase/ssr";
import { publicKey, supabaseUrl } from "./env";
export const browser = () => createBrowserClient(supabaseUrl, publicKey);
