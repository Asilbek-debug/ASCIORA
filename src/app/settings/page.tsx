import { AccountPage } from "@/components/account";
import { accountData } from "@/lib/account-data";

export const metadata = { title: "Sozlamalar", description: "Studiya ko‘rinishini o‘zingizga moslang." };

export default async function SettingsPage() { return <AccountPage settings {...await accountData()} />; }
