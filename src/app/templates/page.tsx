import { Templates } from "@/components/templates";
import { session } from "@/lib/supabase/server";

export default async function TemplatesPage() {
  const auth = await session();
  return <Templates member={auth?.profile?.status === "active" ? { name: auth.profile.username, admin: auth.profile.role === "admin" } : undefined} />;
}
