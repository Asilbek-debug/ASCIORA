import { notFound } from "next/navigation";
import { z } from "zod";
import { Studio } from "@/components/studio";
import { requireMember } from "@/lib/supabase/server";
import { bucket } from "@/lib/supabase/env";
import { presetIds, type PresetId } from "@/lib/config";
import type { Project } from "@/lib/projects";

export const metadata = { title: "Animatsiya studiyasi", description: "Rasm yuklang, harakat qo‘shing va tayyor ASCII animatsiyani eksport qiling." };

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ id?: string; preset?: string; export?: string; new?: string; speed?: string; density?: string }> }) {
  const { db, profile, user } = await requireMember();
  const query = await searchParams;
  if (query.id && !z.uuid().safeParse(query.id).success) notFound();
  const [record, recent, favorites] = await Promise.all([
    query.id ? db.from("projects").select("*").eq("id", query.id).eq("deleting", false).maybeSingle<Project>() : null,
    db.from("projects").select("id,name,preset_id").eq("deleting", false).order("updated_at", { ascending: false }).limit(4),
    db.from("favorite_presets").select("preset_id"),
  ]);
  if (record && !record.data) notFound();
  const project = record?.data ?? undefined;
  const { data: asset } = project?.source_path ? await db.storage.from(bucket).createSignedUrl(project.source_path, 600) : { data: null };
  const preset = presetIds.find(id => id === query.preset);
  const speed = z.coerce.number().min(.1).max(3).safeParse(query.speed);
  const density = z.coerce.number().min(20).max(100).safeParse(query.density);
  const tuning = preset ? { ...(speed.success ? { speed: speed.data } : {}), ...(density.success ? { density: density.data } : {}) } : {};
  const pinned = new Set((favorites.data ?? []).map(item => item.preset_id));
  const studioKey = project ? `project:${project.id}` : preset ? `preset:${preset}:${query.speed}:${query.density}` : `draft:${query.new ?? ""}`;
  return <Studio key={studioKey} owner={user.id}
    member={{ name: profile!.username, admin: profile!.role === "admin" }} initial={project} signedSource={asset?.signedUrl}
    initialPreset={preset} tuning={tuning} favoriteIds={presetIds.filter(id => pinned.has(id))}
    recent={(recent.data ?? []) as { id: string; name: string; preset_id: PresetId }[]} openExport={query.export === "1"} />;
}
