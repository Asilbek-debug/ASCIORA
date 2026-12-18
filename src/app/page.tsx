import { Landing } from "@/components/landing";
import { session } from "@/lib/supabase/server";

export const metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const auth = await session();
  return <Landing signedIn={auth?.profile?.status === "active"} />;
}
