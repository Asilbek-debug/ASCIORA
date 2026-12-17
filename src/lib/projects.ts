import type { Config } from "./config";

export type Project = {
  id: string; owner_id: string; name: string; config: Config; preset_id: Config["preset"];
  source_path: string | null; thumbnail_path: string | null; revision: number; deleting: boolean;
  created_at: string; updated_at: string;
};
export type ProjectVersion = Pick<Project, "name" | "config" | "source_path" | "thumbnail_path" | "revision" | "created_at">;
export type ProjectCard = Project & { thumbnail: string | null; favorite: boolean };
export type Rating = { average: number; total: number; counts: number[] };

export async function api<T = unknown>(body: object): Promise<T> {
  const response = await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "The request could not be completed.");
  return payload.data;
}
