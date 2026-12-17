import { requireMember } from "./supabase/server";
import { bucket } from "./supabase/env";
import type { Project, ProjectCard } from "./projects";

export async function projectList() {
  const { db, profile } = await requireMember();
  const [projects, favorites] = await Promise.all([
    db.from("projects").select("*").order("updated_at", { ascending: false }).limit(150).returns<Project[]>(),
    db.from("favorites").select("project_id"),
  ]);
  const paths = (projects.data ?? []).flatMap(p => p.thumbnail_path ? [p.thumbnail_path] : []);
  const { data: images, error: imagesError } = paths.length ? await db.storage.from(bucket).createSignedUrls(paths, 3600) : { data: null, error: null };
  const urls = new Map(images?.map(img => [img.path, img.signedUrl]) ?? []);
  const pinned = new Set((favorites.data ?? []).map(f => f.project_id));
  const cards: ProjectCard[] = (projects.data ?? []).map(p => ({ ...p, thumbnail: urls.get(p.thumbnail_path) ?? null, favorite: pinned.has(p.id) }));
  return { cards, error: !!(projects.error || favorites.error || imagesError), member: { name: profile!.username, admin: profile!.role === "admin" } };
}
