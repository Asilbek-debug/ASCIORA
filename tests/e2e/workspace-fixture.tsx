import { createRoot } from "react-dom/client";
import { AccountPage } from "../../src/components/account";
import { Admin } from "../../src/components/admin";
import { Dashboard } from "../../src/components/dashboard";
import { FormValidation } from "../../src/components/form-validation";
import { GlobalHeader } from "../../src/components/global-header";
import { Preferences } from "../../src/components/preferences";
import { ProjectGrid } from "../../src/components/project-grid";
import { Studio } from "../../src/components/studio";
import { Templates } from "../../src/components/templates";
import { presetConfig } from "../../src/lib/config";
import type { ProjectCard } from "../../src/lib/projects";
import { configured } from "../../src/lib/supabase/env";

const member = { name: "Sinovchi", admin: true };
const date = "2026-12-17T10:00:00Z";
const email = "sinovchi@misol.uz";
const rating = { average: 4.5, total: 2, counts: [0, 0, 0, 1, 1] };
const cards: ProjectCard[] = [{
  id: "audit-project", owner_id: "audit-owner", name: "Tungi manzara", config: presetConfig("anime"),
  preset_id: "anime", source_path: null, thumbnail_path: null, thumbnail: null, favorite: true,
  revision: 1, deleting: false, created_at: date, updated_at: date,
}];
const stats = {
  users: 2, signups: 1, active: 2, daily_active: 1, monthly_active: 2,
  projects: 1, exports: 3, favorite_projects: 1, versions: 1, users_with_projects: 1,
  today: 1, month: 2, rating, presets: [
    { name: "Anime Rain", total: 1, exports: 3, favorites: 1 },
    { name: " Raqamli yomg'ir ", total: 0, exports: 0, favorites: 0 },
    { name: "Maxsus portret", total: 0, exports: 0, favorites: 0 },
  ],
};
const user = { id: "audit-owner", username: member.name, email, created_at: date, last_active: date, projects: 1, score: 4, role: "member", status: "active" };

// Browser-only component fixtures use sample props and never create an authenticated session.
const views = {
  dashboard: <Dashboard member={member} cards={cards} pinned={["anime"]} rating={rating} score={4} error={false} />,
  projects: <ProjectGrid member={member} cards={cards} error={false} />,
  favorites: <ProjectGrid member={member} cards={cards} favorites templateIds={["anime"]} error={false} />,
  profile: <AccountPage member={member} email={email} date={date} initialRating={rating} initialScore={4} count={1} />,
  settings: <AccountPage member={member} settings email={email} date={date} initialRating={rating} initialScore={4} count={1} />,
  admin: <Admin member={member} stats={stats} users={[user, { ...user, id: "audit-blocked", username: "Sinovchi B", email: "sinovchi-b@misol.uz", created_at: "2026-12-16T10:00:00Z", last_active: null, status: "blocked" }]} current={1} query="" filter="" sort="joined" ascending={false} />,
  templates: <Templates member={member} />,
};

const root = createRoot(document.getElementById("root")!);
function render() {
  const view = location.pathname.split("/").at(-1);
  const query = new URLSearchParams(location.search);
  const card = cards.find(card => card.id === query.get("id"));
  const savedImage = query.has("savedImage") && !!card;
  const initial = savedImage && card ? { ...card, source_path: "saved-image.webp" } : card;
  const content = view === "studio"
    ? <Studio key={initial?.id ?? (query.get("new") || "studio")} member={member} owner={configured ? cards[0].owner_id : undefined} initial={initial}
      signedSource={savedImage ? "/fixture-saved-image.webp" : undefined} />
    : views[view as keyof typeof views];
  root.render(<Preferences>
    <FormValidation /><GlobalHeader username={member.name} /><div className="site-content">{content}</div>
  </Preferences>);
}
window.addEventListener("fixture:navigate", render);
render();
