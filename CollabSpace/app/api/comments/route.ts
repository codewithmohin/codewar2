import { NextResponse } from "next/server";
import { requireTaskAccess, jsonError } from "@/lib/api";
import { isObject } from "@/lib/validators";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isObject(body)) return jsonError("Invalid JSON body.", 400);
  const taskId = typeof body.taskId === "string" ? body.taskId : "";
  const access = await requireTaskAccess(taskId, ["owner", "admin", "member"]);
  if (!access.user) return jsonError("Authentication required.", 401);
  if (access.denied) return jsonError("Task access denied.", 403);

  const commentBody = typeof body.body === "string" ? body.body.trim() : "";
  if (!commentBody || commentBody.length > 3000) return jsonError("Comment must be 1–3,000 characters.", 400);

  const { data, error } = await access.supabase
    .from("comments")
    .insert({ task_id: taskId, body: commentBody, created_by: access.user.id })
    .select("*")
    .single();
  if (error || !data) return jsonError(error?.message ?? "Could not add comment.", 400);

  return NextResponse.json({ ok: true, data }, { status: 201 });
}
