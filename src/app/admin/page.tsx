import { notFound } from "next/navigation";
import { Admin, type AdminUser, type Overview } from "@/components/admin";
import { requireMember } from "@/lib/supabase/server";

export const metadata = { title: "Ma’muriyat paneli", description: "Foydalanuvchilar, loyihalar va baholar statistikasini boshqaring." };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ query?: string; filter?: string; page?: string; sort?: string; direction?: string }> }) {
  const { profile, db } = await requireMember();
  if (profile?.role !== "admin") notFound();
  const params = await searchParams;
  const query = typeof params.query === "string" ? params.query.slice(0, 100) : "";
  const filter = typeof params.filter === "string" && ["active","blocked","deleting"].includes(params.filter) ? params.filter : "";
  const current = Math.max(0, Math.min(9999, Math.floor(Number(params.page) || 0)));
  const sort = typeof params.sort === "string" && ["username", "joined", "active", "projects", "rating"].includes(params.sort) ? params.sort : "joined";
  const ascending = params.direction === "asc";
  const [overview, users] = await Promise.all([db.rpc("admin_overview"), db.rpc("admin_users", { query, account_status: filter, page_index: current, sort_field: sort, sort_ascending: ascending })]);
  if (overview.error || users.error) throw new Error("Admin data is unavailable.");
  return <Admin member={{ name: profile.username, admin: true }} stats={overview.data as Overview} users={users.data as AdminUser[]} current={current} query={query} filter={filter} sort={sort} ascending={ascending} />;
}
