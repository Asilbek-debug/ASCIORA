import { AccountPage } from "@/components/account";
import { accountData } from "@/lib/account-data";
export default async function SettingsPage() { return <AccountPage settings {...await accountData()} />; }
