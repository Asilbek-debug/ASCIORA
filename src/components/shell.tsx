"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronRight, CircleHelp, Clapperboard, FolderOpen, Heart, LayoutDashboard, LayoutGrid, LogIn, LogOut, Menu, Plus, Settings2, ShieldCheck, UserRound, X } from "lucide-react";
import { browser } from "@/lib/supabase/client";
import { api } from "@/lib/projects";
import { localError } from "@/lib/local-error";

export type Member = { name: string; admin: boolean };

export function NewProjectLink({ className, onStart }: { className: string; onStart: (path: string) => void }) {
  return <Link className={className} href="/studio?new=1" onClick={event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onStart("/studio?new=" + crypto.randomUUID());
  }}><Plus size={className === "nav-item" ? 18 : 17} />Yangi loyiha</Link>;
}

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
export function Shell({ member, title, actions, onNewProject, children }: {
  member?: Member; title: string; actions?: ReactNode; onNewProject?: (path: string) => void; children: ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [message, setMessage] = useState("");
  const workspace = [
    ["/dashboard", "Boshqaruv paneli", LayoutDashboard],
    ["/studio", "Animatsiya studiyasi", Clapperboard],
    ["/projects", "Mening loyihalarim", FolderOpen],
    ["/templates", "Tayyor shablonlar", LayoutGrid],
    ["/favorites", "Sevimlilar", Heart],
  ] as const;
  const account = [
    ["/settings", "Sozlamalar", Settings2],
    ["/profile", "Shaxsiy profil", UserRound],
    ...(member?.admin ? [["/admin", "Ma’muriyat paneli", ShieldCheck] as const] : []),
  ] as const;
  const item = ([href, label, Icon]: (typeof workspace)[number] | (typeof account)[number]) => {
    const selected = path === href;
    return <Link key={href} href={href} onClick={() => setMenu(false)} aria-current={selected ? "page" : undefined} className={"nav-item " + (selected ? "selected" : "")}><Icon size={18} /><span>{label}</span>{selected && <span className="navigation-dot" />}</Link>;
  };
  async function signOut() {
    const { error } = await browser().auth.signOut({ scope: "local" });
    if (error) { setMessage(localError(error, "Hisobdan chiqib bo‘lmadi.")); return; }
    router.push("/"); router.refresh();
  }
  return <div className="shell">
    <MemberActivity enabled={!!member} />
    {menu && <button className="mobile-scrim" type="button" onClick={() => setMenu(false)} aria-label="Menyuni yopish" />}
    <aside className={"sidebar " + (menu ? "open" : "")}>
      <div className="sidebar-mobile-heading"><strong>Ish maydoni</strong><button type="button" className="icon-button close-sidebar" onClick={() => setMenu(false)} aria-label="Menyuni yopish"><X size={18} /></button></div>
      <nav aria-label="Asosiy menyu">
        <p className="nav-title">Ish maydoni</p>
        {item(workspace[0])}
        <NewProjectLink className="nav-item" onStart={path => {
          setMenu(false);
          (onNewProject ?? router.push)(path);
        }} />
        {workspace.slice(1).map(item)}
        <p className="nav-title account-label">Hisob</p>
        {account.map(item)}
      </nav>
      <div className="sidebar-bottom">
        <Link href="/usage" className="nav-item"><CircleHelp size={18} />Yordam va tezkor tugmalar</Link>
        {message && <p className="notice error" role="alert">{message}</p>}
        {member ? <button type="button" className="account-card" onClick={signOut}><span className="avatar">{member.name.slice(0, 2).toUpperCase()}</span><span className="account-labels"><b>{member.name}</b><small>Chiqish</small></span><LogOut size={16} /></button>
          : <Link className="account-card" href="/auth"><span className="avatar"><UserRound size={17} /></span><span className="account-labels"><b>Mehmon</b><small>Loyiha yaratish uchun kiring</small></span><LogIn size={16} /></Link>}
      </div>
    </aside>
    <div className="shell-body">
      <header className="topbar">
        <div className="crumb"><button type="button" className="icon-button mobile-menu" onClick={() => setMenu(true)} aria-expanded={menu} aria-label="Menyuni ochish"><Menu size={20} /></button><span className="crumb-root">Ish maydoni</span><ChevronRight size={14} className="crumb-root" /><strong>{title}</strong></div>
        {actions && <div className="top-actions">{actions}</div>}
      </header>
      {children}
    </div>
  </div>;
}
