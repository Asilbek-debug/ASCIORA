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
  today: 1, month: 2, rating, presets: [{ name: "Anime Rain", total: 1, exports: 3, favorites: 1 }],
};
const user = { id: "audit-owner", username: member.name, email, created_at: date, last_active: date, projects: 1, score: 4, role: "member", status: "active" };

// Browser-only component fixtures use sample props and never create an authenticated session.
const views = {
  studio: <Studio member={member} />,
  dashboard: <Dashboard member={member} cards={cards} pinned={["anime"]} rating={rating} score={4} error={false} />,
  projects: <ProjectGrid member={member} cards={cards} error={false} />,
  favorites: <ProjectGrid member={member} cards={cards} favorites templateIds={["anime"]} error={false} />,
  profile: <AccountPage member={member} email={email} date={date} initialRating={rating} initialScore={4} count={1} />,
  settings: <AccountPage member={member} settings email={email} date={date} initialRating={rating} initialScore={4} count={1} />,
  admin: <Admin member={member} stats={stats} users={[user]} current={1} query="" filter="all" sort="created_at" ascending={false} />,
  templates: <Templates member={member} />,
};

const view = location.pathname.split("/").at(-1) as keyof typeof views;
createRoot(document.getElementById("root")!).render(<Preferences>
  <FormValidation /><GlobalHeader username={member.name} /><div className="site-content">{views[view]}</div>
</Preferences>);
