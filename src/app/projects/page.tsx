import { ProjectGrid } from "@/components/project-grid";
import { projectList } from "@/lib/project-list";

export default async function ProjectsPage() {
  return <ProjectGrid {...await projectList()} />;
}
