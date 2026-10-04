import { NextResponse } from "next/server";
import { getAuthenticatedContext, jsonError } from "@/lib/api";

export async function POST(request: Request) {
  const { supabase, user } = await getAuthenticatedContext();
  if (!user) return jsonError("Authentication required.", 401);

  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > 120) return jsonError("Workspace name must be 1–120 characters.", 400);

  const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "workspace";
  const slug = `${slugBase}-${Math.random().toString(36).slice(2, 7)}`;

  const { data: workspace, error } = await supabase
    .from("workspaces")
    .insert({ name, slug, owner_id: user.id })
    .select("id, name, slug, owner_id")
    .single();

  if (error || !workspace) return jsonError(error?.message ?? "Could not create workspace.", 400);

  const { error: memberError } = await supabase.from("workspace_members").insert({
    workspace_id: workspace.id,
    user_id: user.id,
    role: "owner",
  });

  if (memberError) {
    await supabase.from("workspaces").delete().eq("id", workspace.id);
    return jsonError(memberError.message, 400);
  }

  return NextResponse.json({ ok: true, data: workspace }, { status: 201 });
}
