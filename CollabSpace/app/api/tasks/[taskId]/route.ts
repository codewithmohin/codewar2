import { NextResponse } from "next/server";
import { requireTaskAccess, jsonError } from "@/lib/api";
import { isObject, parseExpectedVersion, validateTaskDraft } from "@/lib/validators";

export async function PATCH(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const access = await requireTaskAccess(taskId, ["owner", "admin", "member"]);
  if (!access.user) return jsonError("Authentication required.", 401);
  if (access.denied || !access.task || !access.project) return jsonError("Task access denied.", 403);

  const body = await request.json().catch(() => null);
  if (!isObject(body)) return jsonError("Invalid JSON body.", 400);
  const expected = parseExpectedVersion(body);
  if (!expected.ok) return jsonError(expected.error, 400);
  const draft = validateTaskDraft(body.draft);
  if (!draft.ok) return jsonError(draft.error, 400);

  if (draft.value.assignee_id) {
    const { data: member } = await access.supabase
      .from("workspace_members")
      .select("user_id")
      .eq("workspace_id", access.project.workspace_id)
      .eq("user_id", draft.value.assignee_id)
      .maybeSingle();
    if (!member) return jsonError("Assignee must be a member of the project workspace.", 400);
  }

  const { data, error } = await access.supabase.rpc("update_task_with_version", {
    p_task_id: taskId,
    p_expected_version: expected.value,
    p_title: draft.value.title,
    p_description: draft.value.description,
    p_status: draft.value.status,
    p_priority: draft.value.priority,
    p_assignee_id: draft.value.assignee_id,
    p_deadline: draft.value.deadline,
  });

  if (error) return jsonError(error.message, 400);

  const result = data as { ok?: boolean; error?: string; task?: unknown; latestTask?: unknown } | null;
  if (result?.ok) return NextResponse.json({ ok: true, data: result.task });
  if (result?.error === "conflict") {
    return NextResponse.json(
      { ok: false, error: "This task changed while you were editing.", code: "VERSION_CONFLICT", latestTask: result.latestTask },
      { status: 409 },
    );
  }
  if (result?.error === "forbidden") return jsonError("You do not have permission to edit this task.", 403);
  if (result?.error === "not_found") return jsonError("Task not found.", 404);
  return jsonError("Could not update task.", 400);
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const access = await requireTaskAccess(taskId, ["owner", "admin", "member"]);
  if (!access.user) return jsonError("Authentication required.", 401);
  if (access.denied || !access.task) return jsonError("Task access denied.", 403);

  const { error } = await access.supabase.from("tasks").delete().eq("id", taskId);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true, data: { id: taskId } });
}
