import { notFound } from "next/navigation";
import { z } from "zod";
import { Studio } from "@/components/studio";
import { requireMember } from "@/lib/supabase/server";
import { bucket } from "@/lib/supabase/env";
import { presetIds, type PresetId } from "@/lib/config";
import type { Project } from "@/lib/projects";

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ id?: string; preset?: string; export?: string; new?: string }> }) {
  const { db, profile, user } = await requireMember();
  const query = await searchParams;
  if (query.id && !z.uuid().safeParse(query.id).success) notFound();
  const [record, recent] = await Promise.all([
    query.id ? db.from("projects").select("*").eq("id", query.id).eq("deleting", false).maybeSingle<Project>() : null,
    db.from("projects").select("id,name,preset_id").eq("deleting", false).order("updated_at", { ascending: false }).limit(4),
  ]);
  if (record && !record.data) notFound();
  const project = record?.data ?? undefined;
  const { data: asset } = project?.source_path ? await db.storage.from(bucket).createSignedUrl(project.source_path, 600) : { data: null };
  const preset = presetIds.find(id => id === query.preset);
  return <Studio key={query.id ?? (preset || query.new || "studio")} owner={user.id}
    member={{ name: profile!.username, admin: profile!.role === "admin" }} initial={project} signedSource={asset?.signedUrl}
    initialPreset={preset} recent={(recent.data ?? []) as { id: string; name: string; preset_id: PresetId }[]} openExport={query.export === "1"} />;
}
