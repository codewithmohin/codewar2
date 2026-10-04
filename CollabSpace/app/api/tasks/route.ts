import { NextResponse } from "next/server";
import { requireProjectAccess, jsonError } from "@/lib/api";
import { isObject } from "@/lib/validators";
import type { Priority, TaskStatus } from "@/lib/types";

const statusValues = ["todo", "in_progress", "review", "done"] as const;
const priorityValues = ["low", "medium", "high", "urgent"] as const;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isObject(body)) return jsonError("Invalid JSON body.", 400);

  const projectId = typeof body.projectId === "string" ? body.projectId : "";
  const access = await requireProjectAccess(projectId, ["owner", "admin", "member"]);
  if (!access.user) return jsonError("Authentication required.", 401);
  if (access.denied || !access.project) return jsonError("Project access denied.", 403);

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description : "";
  const status = typeof body.status === "string" ? body.status : "todo";
  const priority = typeof body.priority === "string" ? body.priority : "medium";
  const assigneeId = body.assignee_id === null || body.assignee_id === undefined ? null : typeof body.assignee_id === "string" ? body.assignee_id : undefined;
  const deadline = body.deadline === null || body.deadline === undefined ? null : typeof body.deadline === "string" ? body.deadline : undefined;

  if (!title || title.length > 180) return jsonError("Title must be 1–180 characters.", 400);
  if (description.length > 5000) return jsonError("Description is too long.", 400);
  if (!statusValues.includes(status as TaskStatus)) return jsonError("Invalid status.", 400);
  if (!priorityValues.includes(priority as Priority)) return jsonError("Invalid priority.", 400);
  if (assigneeId === undefined) return jsonError("Invalid assignee.", 400);
  if (deadline !== undefined && deadline !== null && Number.isNaN(new Date(deadline).getTime())) return jsonError("Invalid deadline.", 400);

  if (assigneeId) {
    const { data: member } = await access.supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", access.project.workspace_id)
      .eq("user_id", assigneeId)
      .maybeSingle();
    if (!member) return jsonError("Assignee must be a member of the project workspace.", 400);
  }

  const { data: existing } = await access.supabase
    .from("tasks")
    .select("position")
    .eq("project_id", projectId)
    .eq("status", status)
    .order("position", { ascending: false })
    .limit(1);
  const position = (existing?.[0]?.position ?? 0) + 1;

  const { data: task, error } = await access.supabase
    .from("tasks")
    .insert({
      project_id: projectId,
      title,
      description,
      status,
      priority,
      assignee_id: assigneeId,
      deadline,
      position,
      version: 1,
      created_by: access.user.id,
      updated_by: access.user.id,
    })
    .select("*")
    .single();

  if (error || !task) return jsonError(error?.message ?? "Could not create task.", 400);
  return NextResponse.json({ ok: true, data: task }, { status: 201 });
}
