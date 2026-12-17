import { ProjectGrid } from "@/components/project-grid";
import { projectList } from "@/lib/project-list";
import { requireMember } from "@/lib/supabase/server";
import { presetIds } from "@/lib/config";

export const metadata = { title: "Sevimlilar", description: "Sevimlilarga qo‘shgan loyihalaringiz va tayyor shablonlaringizni ko‘ring." };

export default async function FavoritesPage() {
  const { db } = await requireMember();
  const [projects, templates] = await Promise.all([projectList(), db.from("favorite_presets").select("preset_id")]);
  const ids = new Set((templates.data ?? []).map(item => item.preset_id));
  return <ProjectGrid {...projects} favorites templateIds={presetIds.filter(id => ids.has(id))} error={projects.error || !!templates.error} />;
}
