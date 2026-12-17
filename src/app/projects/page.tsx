import { ProjectGrid } from "@/components/project-grid";
import { projectList } from "@/lib/project-list";

export const metadata = { title: "Mening loyihalarim", description: "Saqlangan animatsiyalaringizni toping, tahrirlang yoki eksport qiling." };

export default async function ProjectsPage() {
  return <ProjectGrid {...await projectList()} />;
}
