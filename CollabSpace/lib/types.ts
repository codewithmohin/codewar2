export type Role = "owner" | "admin" | "member" | "viewer";
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type Priority = "low" | "medium" | "high" | "urgent";

export type Profile = {
  id: string;
  full_name: string;
  email?: string | null;
  avatar_url?: string | null;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  role?: Role;
};

export type Project = {
  id: string;
  workspace_id: string;
  name: string;
  description?: string | null;
  key: string;
  color?: string | null;
  created_at: string;
};

export type Task = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assignee_id: string | null;
  deadline: string | null;
  position: number;
  version: number;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
  assignee?: Profile | null;
  updatedBy?: Profile | null;
};

export type Comment = {
  id: string;
  task_id: string;
  body: string;
  created_by: string;
  created_at: string;
  author?: Profile | null;
};

export type Attachment = {
  id: string;
  task_id: string;
  project_id: string;
  storage_path: string;
  file_name: string;
  file_size: number;
  mime_type: string | null;
  uploaded_by: string;
  created_at: string;
};

export type Activity = {
  id: string;
  workspace_id: string;
  project_id: string | null;
  task_id: string | null;
  actor_id: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor?: Profile | null;
};

export type ProjectData = {
  project: Project;
  workspace: Workspace;
  tasks: Task[];
  comments: Comment[];
  attachments: Attachment[];
  activities: Activity[];
  members: Profile[];
  currentUser: Profile;
};

export type TaskDraft = Pick<
  Task,
  "title" | "description" | "status" | "priority" | "assignee_id" | "deadline"
>;

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiError = {
  ok: false;
  error: string;
  code?: string;
  latestTask?: Task;
};

export type DashboardProject = Project & { taskCount: number; completedCount: number; overdueCount: number };
export type DashboardData = {
  demo: boolean;
  user: Profile;
  projects: DashboardProject[];
  activity: Activity[];
  upcoming: Task[];
  taskCounts: { active: number; total: number; completed: number; overdue: number };
  role?: Role;
};
