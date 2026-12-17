import { AccountPage } from "@/components/account";
import { accountData } from "@/lib/account-data";
export default async function ProfilePage() { return <AccountPage {...await accountData()} />; }
