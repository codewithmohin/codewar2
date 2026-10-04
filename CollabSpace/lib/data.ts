import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";
import { demoProjectData, demoProjects, demoUsers } from "@/lib/demo-data";
import type { Activity, Attachment, Comment, Profile, Project, ProjectData, Task, Workspace } from "@/lib/types";

export { isSupabaseConfigured };


function enrichTasks(tasks: Task[], profiles: Profile[]) {
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  return tasks.map((task) => ({
    ...task,
    assignee: task.assignee_id ? byId.get(task.assignee_id) ?? null : null,
    updatedBy: byId.get(task.updated_by) ?? null,
  }));
}

export async function getProjectData(projectId: string): Promise<ProjectData | null> {
  if (!isSupabaseConfigured()) {
    const demoProject = demoProjects.find((item) => item.id === projectId);
    if (!demoProject) return null;
    if (projectId === demoProjectData.project.id) return structuredClone(demoProjectData);
    return structuredClone({
      ...demoProjectData,
      project: demoProject,
      tasks: demoProjectData.tasks.map((task) => ({
        ...task,
        project_id: demoProject.id,
        id: task.id.replace("demo-task-", `${projectId}-task-`),
      })),
      comments: demoProjectData.comments.map((comment) => ({
        ...comment,
        id: comment.id.replace("demo-comment-", `${projectId}-comment-`),
        task_id: comment.task_id.replace("demo-task-", `${projectId}-task-`),
      })),
      attachments: demoProjectData.attachments.map((attachment) => ({
        ...attachment,
        id: attachment.id.replace("demo-attachment-", `${projectId}-attachment-`),
        project_id: demoProject.id,
        task_id: attachment.task_id.replace("demo-task-", `${projectId}-task-`),
      })),
      activities: demoProjectData.activities.map((activity) => ({
        ...activity,
        id: activity.id.replace("demo-activity-", `${projectId}-activity-`),
        project_id: demoProject.id,
        task_id: activity.task_id ? activity.task_id.replace("demo-task-", `${projectId}-task-`) : null,
      })),
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id, workspace_id, name, description, key, color, created_at")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError || !project) return null;

  const [{ data: workspace }, { data: tasks }] = await Promise.all([
    supabase.from("workspaces").select("id, name, slug").eq("id", project.workspace_id).maybeSingle(),
    supabase.from("tasks").select("*").eq("project_id", projectId).order("status").order("position"),
  ]);

  if (!workspace || !tasks) return null;

  const taskIds = (tasks as Task[]).map((task) => task.id);
  const [{ data: comments }, { data: attachments }, { data: activities }] = await Promise.all([
    taskIds.length ? supabase.from("comments").select("*").in("task_id", taskIds).order("created_at", { ascending: true }) : Promise.resolve({ data: [] as Comment[] }),
    supabase.from("attachments").select("*").eq("project_id", projectId).order("created_at", { ascending: false }),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const memberResult = await supabase
    .from("workspace_members")
    .select("user_id, role")
    .eq("workspace_id", workspace.id);
  const memberIds = memberResult.data?.map((member) => member.user_id) ?? [];

  const profileIds = Array.from(
    new Set([
      user.id,
      ...memberIds,
      ...((tasks as Task[]).flatMap((task) => [task.assignee_id, task.updated_by]) as Array<string | null>),
      ...((comments as Comment[] | null)?.map((comment) => comment.created_by) ?? []),
      ...((activities as Activity[] | null)?.map((activity) => activity.actor_id) ?? []),
    ].filter(Boolean) as string[]),
  );

  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, full_name, email, avatar_url")
    .in("id", profileIds);

  const currentUser = profiles?.find((profile) => profile.id === user.id);
  if (!currentUser) return null;

  const role = memberResult.data?.find((member) => member.user_id === user.id)?.role;

  return {
    project: project as Project,
    workspace: { ...(workspace as Workspace), role },
    tasks: enrichTasks(tasks as Task[], profiles ?? []),
    comments: ((comments ?? []) as Comment[]).map((comment) => ({
      ...comment,
      author: profiles?.find((profile) => profile.id === comment.created_by) ?? null,
    })),
    attachments: (attachments ?? []) as Attachment[],
    activities: ((activities ?? []) as Activity[]).map((activity) => ({
      ...activity,
      actor: profiles?.find((profile) => profile.id === activity.actor_id) ?? null,
    })),
    members: (profiles ?? []).filter((profile) => memberIds.includes(profile.id)),
    currentUser,
  };
}

export async function getDashboardData() {
  if (!isSupabaseConfigured()) {
    const taskCounts = {
      active: 4,
      total: 6,
      completed: 1,
      overdue: 1,
    };
    return {
      demo: true,
      user: demoUsers[0],
      projects: demoProjects.map((project) => ({
        ...project,
        taskCount: demoProjectData.tasks.length,
        completedCount: demoProjectData.tasks.filter((task) => task.status === "done").length,
        overdueCount: demoProjectData.tasks.filter((task) => task.deadline && task.status !== "done" && new Date(task.deadline).getTime() < Date.now()).length,
      })),
      activity: demoProjectData.activities,
      upcoming: demoProjectData.tasks.filter((task) => task.status !== "done").slice(0, 4),
      taskCounts,
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, role")
    .eq("user_id", user.id);

  const workspaceIds = (memberships ?? []).map((membership) => membership.workspace_id);
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, avatar_url")
    .eq("id", user.id)
    .single();

  if (!profile) return null;
  if (!workspaceIds.length) {
    return { demo: false, user: profile, projects: [], activity: [], upcoming: [], taskCounts: { active: 0, total: 0, completed: 0, overdue: 0 } };
  }

  const { data: projects } = await supabase
    .from("projects")
    .select("id, workspace_id, name, description, key, color, created_at")
    .in("workspace_id", workspaceIds)
    .order("created_at", { ascending: false });

  const projectIds = projects?.map((project) => project.id) ?? [];
  if (!projectIds.length) {
    return { demo: false, user: profile, projects: [], activity: [], upcoming: [], taskCounts: { active: 0, total: 0, completed: 0, overdue: 0 } };
  }

  const [{ data: tasks }, { data: activities }] = await Promise.all([
    supabase.from("tasks").select("*").in("project_id", projectIds),
    supabase.from("activity_logs").select("*").in("project_id", projectIds).order("created_at", { ascending: false }).limit(10),
  ]);

  const allTasks = (tasks ?? []) as Task[];
  const taskCountByProject = new Map<string, { total: number; completed: number; overdue: number }>();
  allTasks.forEach((task) => {
    const existing = taskCountByProject.get(task.project_id) ?? { total: 0, completed: 0, overdue: 0 };
    existing.total += 1;
    if (task.status === "done") existing.completed += 1;
    if (task.deadline && task.status !== "done" && new Date(task.deadline).getTime() < Date.now()) existing.overdue += 1;
    taskCountByProject.set(task.project_id, existing);
  });

  const profileIds = Array.from(new Set((activities ?? []).map((activity) => activity.actor_id)));
  const { data: activityProfiles } = profileIds.length
    ? await supabase.from("profiles").select("id, full_name, email, avatar_url").in("id", profileIds)
    : { data: [] as Profile[] };

  const memberRole = (memberships ?? []).find((membership) => membership.workspace_id === workspaceIds[0])?.role;

  return {
    demo: false,
    user: profile,
    projects: (projects as Project[]).map((project) => ({
      ...project,
      ...(taskCountByProject.get(project.id) ?? { total: 0, completed: 0, overdue: 0 }),
    })).map((project) => ({
      ...project,
      taskCount: project.total,
      completedCount: project.completed,
      overdueCount: project.overdue,
    })),
    activity: ((activities ?? []) as Activity[]).map((activity) => ({
      ...activity,
      actor: activityProfiles?.find((profile) => profile.id === activity.actor_id) ?? null,
    })),
    upcoming: allTasks.filter((task) => task.status !== "done" && task.deadline).sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime()).slice(0, 8),
    taskCounts: {
      active: allTasks.filter((task) => task.status !== "done").length,
      total: allTasks.length,
      completed: allTasks.filter((task) => task.status === "done").length,
      overdue: allTasks.filter((task) => task.deadline && task.status !== "done" && new Date(task.deadline).getTime() < Date.now()).length,
    },
    role: memberRole,
  };
}
