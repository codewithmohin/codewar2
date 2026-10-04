import { notFound } from "next/navigation";
import { ProjectWorkspace } from "@/components/project-workspace";
import { getProjectData } from "@/lib/data";

export const metadata = { title: "Project workspace" };

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const data = await getProjectData(projectId);
  if (!data) notFound();
  return <ProjectWorkspace data={data} initialTab="board" />;
}
