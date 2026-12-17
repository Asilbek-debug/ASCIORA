import { AccountPage } from "@/components/account";
import { accountData } from "@/lib/account-data";

export const metadata = { title: "Shaxsiy profil", description: "ASCIORA hisobingizdagi ma’lumotlarni ko‘ring va yangilang." };

export default async function ProfilePage() { return <AccountPage {...await accountData()} />; }
