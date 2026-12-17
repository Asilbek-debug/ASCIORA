import type { Config } from "./config";
import { localError, UserFacingError } from "./local-error";

export type Project = {
  id: string; owner_id: string; name: string; config: Config; preset_id: Config["preset"];
  source_path: string | null; thumbnail_path: string | null; revision: number; deleting: boolean;
  created_at: string; updated_at: string;
};
export type ProjectVersion = Pick<Project, "name" | "config" | "source_path" | "thumbnail_path" | "revision" | "created_at">;
export type ProjectCard = Project & { thumbnail: string | null; favorite: boolean };
export type Rating = { average: number; total: number; counts: number[] };

export async function api<T = unknown>(body: object): Promise<T> {
  let response: Response;
  try { response = await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
  catch { throw new UserFacingError("Serverga ulanib bo‘lmadi. Internet aloqasini tekshiring va qayta urinib ko‘ring."); }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload) throw new UserFacingError(localError(payload?.error));
  return payload.data;
}
