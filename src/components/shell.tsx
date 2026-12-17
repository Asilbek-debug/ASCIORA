"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, CircleHelp, Clapperboard, FolderOpen, Heart, LayoutDashboard, LayoutGrid, LogIn, LogOut, Menu, Plus, Settings2, ShieldCheck, UserRound, X } from "lucide-react";
import { usePreferences } from "./preferences";
import { browser } from "@/lib/supabase/client";
import { api } from "@/lib/projects";

export type Member = { name: string; admin: boolean };
export function MemberActivity({ enabled }: { enabled: boolean }) {
  useEffect(() => {
    if (!enabled) return;
    const update = () => { if (!document.hidden) void api({ op: "activity" }).catch(() => {}); };
    update();
    const repeat = setInterval(update, 900000);
    return () => clearInterval(repeat);
  }, [enabled]);
  return null;
}
export function Shell({ member, title, actions, children }: { member?: Member; title: string; actions?: ReactNode; children: ReactNode }) {
  const { t } = usePreferences();
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [message, setMessage] = useState("");
  const workspace = [
    ["/dashboard", t("Dashboard", "Boshqaruv"), LayoutDashboard],
    ["/studio?new=1", t("New Project", "Yangi loyiha"), Plus],
    ["/studio", t("Studio", "Studiya"), Clapperboard],
    ["/projects", t("My Projects", "Loyihalarim"), FolderOpen],
    ["/templates", t("Templates", "Shablonlar"), LayoutGrid],
    ["/favorites", t("Favorites", "Saralanganlar"), Heart],
  ] as const;
  const account = [
    ["/settings", t("Settings", "Sozlamalar"), Settings2],
    ["/profile", t("Profile", "Profil"), UserRound],
    ...(member?.admin ? [["/admin", "Admin", ShieldCheck] as const] : []),
  ] as const;
  const item = ([href, label, Icon]: (typeof workspace)[number] | (typeof account)[number]) => {
    const selected = path === href;
    return <Link key={href} href={href} onClick={() => setMenu(false)} aria-current={selected ? "page" : undefined} className={"nav-item " + (selected ? "selected" : "")}><Icon size={18} /><span>{label}</span>{selected && <span className="navigation-dot" />}</Link>;
  };
  async function signOut() {
    const { error } = await browser().auth.signOut({ scope: "local" });
    if (error) { setMessage(error.message); return; }
    router.push("/"); router.refresh();
  }
  return <div className="shell">
    <MemberActivity enabled={!!member} />
    {menu && <button className="mobile-scrim" type="button" onClick={() => setMenu(false)} aria-label={t("Close navigation", "Navigatsiyani yopish")} />}
    <aside className={"sidebar " + (menu ? "open" : "")}>
      <div className="sidebar-mobile-heading"><strong>{t("Workspace", "Ish maydoni")}</strong><button type="button" className="icon-button close-sidebar" onClick={() => setMenu(false)} aria-label={t("Close navigation", "Navigatsiyani yopish")}><X size={18} /></button></div>
      <nav aria-label={t("Main navigation", "Asosiy navigatsiya")}>
        <p className="nav-title">{t("Workspace", "Ish maydoni")}</p>
        {workspace.map(item)}
        <p className="nav-title account-label">{t("Account", "Akkaunt")}</p>
        {account.map(item)}
      </nav>
      <div className="sidebar-bottom">
        <Link href="/usage" className="nav-item"><CircleHelp size={18} />{t("Help & shortcuts", "Yordam va tugmalar")}</Link>
        {message && <p className="notice error" role="alert">{message}</p>}
        {member ? <button type="button" className="account-card" onClick={signOut}><span className="avatar">{member.name.slice(0, 2).toUpperCase()}</span><span className="account-labels"><b>{member.name}</b><small>{t("Sign out", "Chiqish")}</small></span><LogOut size={16} /></button>
          : <Link className="account-card" href="/auth"><span className="avatar"><UserRound size={17} /></span><span className="account-labels"><b>{t("Guest workspace", "Mehmon maydoni")}</b><small>{t("Sign in to create", "Yaratish uchun kiring")}</small></span><LogIn size={16} /></Link>}
      </div>
    </aside>
    <div className="shell-body">
      <header className="topbar">
        <div className="crumb"><button type="button" className="icon-button mobile-menu" onClick={() => setMenu(true)} aria-expanded={menu} aria-label={t("Open navigation", "Navigatsiyani ochish")}><Menu size={20} /></button><span className="crumb-root">{t("Workspace", "Ish maydoni")}</span><ChevronRight size={14} className="crumb-root" /><strong>{title}</strong></div>
        {actions && <div className="top-actions">{actions}</div>}
      </header>
      {children}
    </div>
  </div>;
}
