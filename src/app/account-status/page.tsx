import { redirect } from "next/navigation";
import { session } from "@/lib/supabase/server";
import { AccountStatus } from "@/components/account";

export const metadata = { title: "Hisob holati", description: "ASCIORA hisobingizga kirish holatini tekshiring." };

export default async function StatusPage() {
  const auth = await session();
  if (!auth) redirect("/auth");
  if (auth.profile?.status === "active") redirect("/dashboard");
  return <AccountStatus deleting={auth.profile?.status === "deleting"} />;
}
