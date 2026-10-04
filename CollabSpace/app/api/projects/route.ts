import { NextResponse } from "next/server";
import { getAuthenticatedContext, jsonError } from "@/lib/api";

function keyFromName(name: string) {
  const words = name.toUpperCase().match(/[A-Z0-9]+/g) ?? ["PRJ"];
  const key = words.map((word) => word[0]).join("").slice(0, 6);
  return key.length >= 2 ? key : (name.replace(/[^a-z0-9]/gi, "").slice(0, 6) || "PRJ").toUpperCase();
}

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!user) return jsonError("Authentication required.", 401);

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const workspaceId = typeof body?.workspaceId === "string" ? body.workspaceId : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const description = typeof body?.description === "string" ? body.description.trim() : null;
  if (!workspaceId || !name || name.length > 160) return jsonError("Invalid project payload.", 400);

  const { data: membership } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership || !["owner", "admin", "member"].includes(membership.role)) {
    return jsonError("You do not have permission to create projects here.", 403);
  }

  let key = keyFromName(name);
  const { data: sameKey } = await supabase.from("projects").select("id").eq("workspace_id", workspaceId).eq("key", key).maybeSingle();
  if (sameKey) key = `${key.slice(0, 5)}2`;

  const { data: project, error } = await supabase
    .from("projects")
    .insert({ workspace_id: workspaceId, name, description, key, color: "#111111" })
    .select("id, workspace_id, name, description, key, color, created_at")
    .single();

  if (error || !project) return jsonError(error?.message ?? "Could not create project.", 400);

  return NextResponse.json({ ok: true, data: project }, { status: 201 });
}
