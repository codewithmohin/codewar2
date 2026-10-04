import { NextResponse } from "next/server";
import { requireTaskAccess, jsonError } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { isObject } from "@/lib/validators";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isObject(body)) return jsonError("Invalid JSON body.", 400);
  const taskId = typeof body.taskId === "string" ? body.taskId : "";
  const access = await requireTaskAccess(taskId, ["owner", "admin", "member"]);
  if (!access.user) return jsonError("Authentication required.", 401);
  if (access.denied || !access.project) return jsonError("Task access denied.", 403);

  const storagePath = typeof body.storagePath === "string" ? body.storagePath : "";
  const fileName = typeof body.fileName === "string" ? body.fileName.trim() : "";
  const fileSize = typeof body.fileSize === "number" ? body.fileSize : -1;
  const mimeType = body.mimeType === null || body.mimeType === undefined ? null : typeof body.mimeType === "string" ? body.mimeType : null;

  if (!storagePath || !fileName || fileSize < 0 || fileSize > 25_000_000) return jsonError("Invalid attachment metadata.", 400);

  const workspacePrefix = `${access.project.workspace_id}/`;
  const projectPrefix = `${workspacePrefix}${access.project.id}/`;
  if (!storagePath.startsWith(projectPrefix)) return jsonError("Invalid storage path.", 400);

  const { data, error } = await access.supabase
    .from("attachments")
    .insert({
      task_id: taskId,
      project_id: access.project.id,
      storage_path: storagePath,
      file_name: fileName,
      file_size: fileSize,
      mime_type: mimeType,
      uploaded_by: access.user.id,
    })
    .select("*")
    .single();

  if (error || !data) return jsonError(error?.message ?? "Could not save attachment.", 400);
  return NextResponse.json({ ok: true, data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  if (!isObject(body)) return jsonError("Invalid JSON body.", 400);
  const attachmentId = typeof body.attachmentId === "string" ? body.attachmentId : "";
  if (!attachmentId) return jsonError("attachmentId is required.", 400);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return jsonError("Authentication required.", 401);
  const { data: attachment } = await supabase.from("attachments").select("id, project_id, storage_path, uploaded_by").eq("id", attachmentId).maybeSingle();
  if (!attachment) return jsonError("Attachment not found.", 404);
  // Validate project membership directly for attachment deletion.
  const { data: projectRow } = await supabase.from("projects").select("id, workspace_id").eq("id", attachment.project_id).maybeSingle();
  if (!projectRow) return jsonError("Attachment not found.", 404);
  const { data: membership } = await supabase.from("workspace_members").select("role").eq("workspace_id", projectRow.workspace_id).eq("user_id", user.id).maybeSingle();
  if (!membership || !["owner", "admin", "member"].includes(membership.role) || (attachment.uploaded_by !== user.id && !["owner", "admin"].includes(membership.role))) {
    return jsonError("You do not have permission to delete this attachment.", 403);
  }
  await supabase.storage.from("project-files").remove([attachment.storage_path]);
  const { error } = await supabase.from("attachments").delete().eq("id", attachmentId);
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ ok: true, data: { id: attachmentId } });
}
