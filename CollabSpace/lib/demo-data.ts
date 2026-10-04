import type { Activity, Attachment, Comment, Profile, Project, ProjectData, Task, Workspace } from "./types";

const now = Date.now();
const iso = (offsetHours: number) => new Date(now + offsetHours * 60 * 60 * 1000).toISOString();

export const demoUsers: Profile[] = [
  { id: "demo-mohin", full_name: "Mohin Nadaf", email: "mohin@example.com" },
  { id: "demo-rahul", full_name: "Rahul Kulkarni", email: "rahul@example.com" },
  { id: "demo-aanya", full_name: "Aanya Shah", email: "aanya@example.com" },
  { id: "demo-kabir", full_name: "Kabir Singh", email: "kabir@example.com" },
];

const workspace: Workspace = {
  id: "demo-workspace",
  name: "Northstar Studio",
  slug: "northstar-studio",
  role: "owner",
};

const project: Project = {
  id: "demo-project",
  workspace_id: workspace.id,
  name: "Website refresh",
  description: "A focused launch workspace for the new marketing site and onboarding flow.",
  key: "WEB",
  color: "#111111",
  created_at: new Date(now - 1000 * 60 * 60 * 24 * 12).toISOString(),
};

const rawTasks: Task[] = [
  {
    id: "demo-task-1",
    project_id: project.id,
    title: "Finalize homepage content",
    description: "Lock the headline, proof points, and final CTA copy before design handoff.",
    status: "in_progress",
    priority: "high",
    assignee_id: "demo-mohin",
    deadline: iso(30),
    position: 1,
    version: 8,
    created_by: "demo-mohin",
    updated_by: "demo-rahul",
    created_at: new Date(now - 1000 * 60 * 60 * 32).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 18).toISOString(),
  },
  {
    id: "demo-task-2",
    project_id: project.id,
    title: "QA onboarding checklist",
    description: "Walk through the signed-in onboarding flow and record edge cases.",
    status: "review",
    priority: "medium",
    assignee_id: "demo-rahul",
    deadline: iso(18),
    position: 1,
    version: 4,
    created_by: "demo-mohin",
    updated_by: "demo-aanya",
    created_at: new Date(now - 1000 * 60 * 60 * 16).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 42).toISOString(),
  },
  {
    id: "demo-task-3",
    project_id: project.id,
    title: "Set up analytics events",
    description: "Ship event names for CTA clicks, signup completion, and invite acceptance.",
    status: "todo",
    priority: "low",
    assignee_id: "demo-aanya",
    deadline: iso(60),
    position: 1,
    version: 2,
    created_by: "demo-aanya",
    updated_by: "demo-aanya",
    created_at: new Date(now - 1000 * 60 * 60 * 9).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 60 * 9).toISOString(),
  },
  {
    id: "demo-task-4",
    project_id: project.id,
    title: "Deploy preview build",
    description: "Publish the latest build and attach the QA preview URL to the task.",
    status: "done",
    priority: "medium",
    assignee_id: "demo-kabir",
    deadline: iso(-22),
    position: 1,
    version: 11,
    created_by: "demo-kabir",
    updated_by: "demo-kabir",
    created_at: new Date(now - 1000 * 60 * 60 * 50).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: "demo-task-5",
    project_id: project.id,
    title: "Review mobile spacing",
    description: "Check 360px and 390px breakpoints for the new hero and feature sections.",
    status: "in_progress",
    priority: "urgent",
    assignee_id: "demo-kabir",
    deadline: iso(8),
    position: 2,
    version: 6,
    created_by: "demo-mohin",
    updated_by: "demo-mohin",
    created_at: new Date(now - 1000 * 60 * 60 * 4).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 27).toISOString(),
  },
  {
    id: "demo-task-6",
    project_id: project.id,
    title: "Polish empty states",
    description: "Bring empty states into the same quiet visual system as the rest of the app.",
    status: "todo",
    priority: "medium",
    assignee_id: null,
    deadline: null,
    position: 2,
    version: 1,
    created_by: "demo-mohin",
    updated_by: "demo-mohin",
    created_at: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
    updated_at: new Date(now - 1000 * 60 * 60 * 2).toISOString(),
  },
];

export const demoTasks = rawTasks.map((task) => ({
  ...task,
  assignee: demoUsers.find((user) => user.id === task.assignee_id) ?? null,
  updatedBy: demoUsers.find((user) => user.id === task.updated_by) ?? null,
}));

export const demoComments: Comment[] = [
  {
    id: "demo-comment-1",
    task_id: "demo-task-1",
    body: "The revised headline is much clearer. I’d keep the shorter CTA.",
    created_by: "demo-rahul",
    created_at: new Date(now - 1000 * 60 * 70).toISOString(),
    author: demoUsers[1],
  },
  {
    id: "demo-comment-2",
    task_id: "demo-task-1",
    body: "Agree. I’m updating the final copy and marking the content pass ready.",
    created_by: "demo-mohin",
    created_at: new Date(now - 1000 * 60 * 14).toISOString(),
    author: demoUsers[0],
  },
];

export const demoAttachments: Attachment[] = [
  {
    id: "demo-attachment-1",
    task_id: "demo-task-1",
    project_id: project.id,
    storage_path: "demo/project-files/homepage-copy.pdf",
    file_name: "homepage-copy.pdf",
    file_size: 182000,
    mime_type: "application/pdf",
    uploaded_by: "demo-rahul",
    created_at: new Date(now - 1000 * 60 * 120).toISOString(),
  },
];

export const demoActivities: Activity[] = [
  {
    id: "demo-activity-1",
    workspace_id: workspace.id,
    project_id: project.id,
    task_id: "demo-task-5",
    actor_id: "demo-mohin",
    action: "task.updated",
    metadata: { fields: ["priority", "deadline"] },
    created_at: new Date(now - 1000 * 60 * 27).toISOString(),
    actor: demoUsers[0],
  },
  {
    id: "demo-activity-2",
    workspace_id: workspace.id,
    project_id: project.id,
    task_id: "demo-task-1",
    actor_id: "demo-rahul",
    action: "task.updated",
    metadata: { fields: ["description"] },
    created_at: new Date(now - 1000 * 60 * 18).toISOString(),
    actor: demoUsers[1],
  },
  {
    id: "demo-activity-3",
    workspace_id: workspace.id,
    project_id: project.id,
    task_id: "demo-task-4",
    actor_id: "demo-kabir",
    action: "task.completed",
    metadata: {},
    created_at: new Date(now - 1000 * 60 * 360).toISOString(),
    actor: demoUsers[3],
  },
  {
    id: "demo-activity-4",
    workspace_id: workspace.id,
    project_id: project.id,
    task_id: "demo-task-1",
    actor_id: "demo-mohin",
    action: "comment.created",
    metadata: {},
    created_at: new Date(now - 1000 * 60 * 14).toISOString(),
    actor: demoUsers[0],
  },
];

export const demoProjectData: ProjectData = {
  project,
  workspace,
  tasks: demoTasks,
  comments: demoComments,
  attachments: demoAttachments,
  activities: demoActivities,
  members: demoUsers,
  currentUser: demoUsers[0],
};

export const demoProjects = [
  project,
  {
    ...project,
    id: "demo-project-mobile",
    key: "MOB",
    name: "Mobile onboarding",
    description: "A focused sprint for the mobile acquisition and onboarding experience.",
    created_at: new Date(now - 1000 * 60 * 60 * 24 * 21).toISOString(),
  },
  {
    ...project,
    id: "demo-project-growth",
    key: "GRO",
    name: "Growth experiments",
    description: "Small, measurable experiments across activation and retention.",
    created_at: new Date(now - 1000 * 60 * 60 * 24 * 35).toISOString(),
  },
];
