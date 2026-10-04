import { notFound } from "next/navigation";
import { ProjectWorkspace } from "@/components/project-workspace";
import { getProjectData } from "@/lib/data";

export const metadata = { title: "Task detail" };

export default async function TaskPage({ params }: { params: Promise<{ projectId: string; taskId: string }> }) {
  const { projectId, taskId } = await params;
  const data = await getProjectData(projectId);
  if (!data || !data.tasks.some((task) => task.id === taskId)) notFound();
  return <ProjectWorkspace data={data} initialTab="board" initialTaskId={taskId} />;
}
