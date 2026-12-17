import { requireMember } from "./supabase/server";
import type { Rating } from "./projects";

export async function accountData() {
  const { db, user, profile } = await requireMember();
  const [rating, own, projects] = await Promise.all([
    db.rpc("rating_stats"), db.from("ratings").select("score").maybeSingle(),
    db.from("projects").select("id", { count: "exact", head: true }).eq("deleting", false),
  ]);
  return { member: { name: profile!.username, admin: profile!.role === "admin" },
    email: user.email ?? "", date: profile!.created_at, initialRating: rating.data as Rating | null,
    initialScore: own.data?.score ?? 0, count: projects.count ?? 0 };
}
