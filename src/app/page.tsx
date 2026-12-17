import { redirect } from "next/navigation";
import { Studio } from "@/components/studio";
import { session } from "@/lib/supabase/server";

export default async function Home() {
  const auth = await session();
  if (auth?.profile?.status === "active") redirect("/studio");
  return <Studio />;
}
