import { Templates } from "@/components/templates";
import { session } from "@/lib/supabase/server";
import { presetIds } from "@/lib/config";

export default async function TemplatesPage() {
  const auth = await session();
  if (auth?.profile?.status !== "active") return <Templates />;
  const { data } = await auth.db.from("favorite_presets").select("preset_id");
  const ids = new Set((data ?? []).map(item => item.preset_id));
  return <Templates member={{ name: auth.profile.username, admin: auth.profile.role === "admin" }} favoriteIds={presetIds.filter(id => ids.has(id))} />;
}
