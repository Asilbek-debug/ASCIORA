import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard";
import { presetIds } from "@/lib/config";
import { projectList } from "@/lib/project-list";
import type { Rating } from "@/lib/projects";
import { requireMember } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Boshqaruv paneli", description: "Saqlangan loyihalaringiz va sevimli shablonlaringizga qayting.", robots: { index: false, follow: false } };

export default async function DashboardPage() {
  const { db } = await requireMember();
  const [projects, favorites, rating, ownRating] = await Promise.all([
    projectList(), db.from("favorite_presets").select("preset_id").order("created_at", { ascending: false }),
    db.rpc("rating_stats"), db.from("ratings").select("score").maybeSingle(),
  ]);
  const ids = new Set((favorites.data ?? []).map(item => item.preset_id));
  return <Dashboard {...projects} pinned={presetIds.filter(id => ids.has(id))} rating={rating.data as Rating | null}
    score={ownRating.data?.score ?? 0} error={projects.error || !!(favorites.error || rating.error || ownRating.error)} />;
}
