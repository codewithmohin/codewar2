import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/types";

export async function getAuthenticatedContext() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { supabase, user: null, status: 401 } as const;
  }

  return { supabase, user, status: 200 } as const;
}

export function jsonError(message: string, status: number, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

export async function requireProjectAccess(projectId: string, roles: Role[] = ["owner", "admin", "member", "viewer"]) {
  const context = await getAuthenticatedContext();
  if (!context.user) return { ...context, project: null, membership: null, denied: true } as const;

  const { data: project } = await context.supabase
    .from("projects")
    .select("id, workspace_id, name, description, key, color, created_at")
    .eq("id", projectId)
    .maybeSingle();

  if (!project) return { ...context, project: null, membership: null, denied: true } as const;

  const { data: membership } = await context.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", project.workspace_id)
    .eq("user_id", context.user.id)
    .maybeSingle();

  const allowed = Boolean(membership?.role && roles.includes(membership.role as Role));
  if (!allowed) return { ...context, project, membership: membership ?? null, denied: true } as const;

  return { ...context, project, membership: membership as { role: Role }, denied: false } as const;
}

export async function requireTaskAccess(taskId: string, roles: Role[] = ["owner", "admin", "member", "viewer"]) {
  const context = await getAuthenticatedContext();
  if (!context.user) return { ...context, task: null, project: null, membership: null, denied: true } as const;

  const { data: task } = await context.supabase
    .from("tasks")
    .select("*")
    .eq("id", taskId)
    .maybeSingle();

  if (!task) return { ...context, task: null, project: null, membership: null, denied: true } as const;

  const { data: project } = await context.supabase
    .from("projects")
    .select("id, workspace_id, name, description, key, color, created_at")
    .eq("id", task.project_id)
    .maybeSingle();

  if (!project) return { ...context, task, project: null, membership: null, denied: true } as const;

  const { data: membership } = await context.supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", project.workspace_id)
    .eq("user_id", context.user.id)
    .maybeSingle();

  const allowed = Boolean(membership?.role && roles.includes(membership.role as Role));
  if (!allowed) return { ...context, task, project, membership: membership ?? null, denied: true } as const;

  return { ...context, task, project, membership: membership as { role: Role }, denied: false } as const;
}

export function methodNotAllowed() {
  return jsonError("Method not allowed", 405);
}
