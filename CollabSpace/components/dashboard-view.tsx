"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, Clock3, FolderKanban, ListChecks, Plus, AlertTriangle, Activity as ActivityIcon, ArrowRight, Check } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Avatar } from "@/components/ui";
import type { DashboardData } from "@/lib/types";
import { formatDate, formatRelative, isOverdue } from "@/lib/utils";

export function DashboardView({ data }: { data: DashboardData }) {
  const [dashboard, setDashboard] = useState(data);
  const [projectOpen, setProjectOpen] = useState(false);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [workspaceName, setWorkspaceName] = useState("Northstar Studio");
  const [workspaceId, setWorkspaceId] = useState<string | null>(data.demo ? null : data.projects[0]?.workspace_id ?? null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [flowOpen, setFlowOpen] = useState(false);

  const rate = useMemo(() => dashboard.taskCounts.total ? Math.round((dashboard.taskCounts.completed / dashboard.taskCounts.total) * 100) : 0, [dashboard]);

  async function createProject() {
    if (dashboard.demo) {
      setMessage("Project creation is available after connecting Supabase. Open the sample project to explore the collaboration loop.");
      setProjectOpen(false);
      return;
    }
    if (!projectName.trim()) return setMessage("Add a project name.");
    setBusy(true); setMessage("");
    let targetWorkspace = workspaceId;
    if (!targetWorkspace) {
      setWorkspaceOpen(true);
      setBusy(false);
      setMessage("Create a workspace first, then add your first project.");
      return;
    }
    const response = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ workspaceId: targetWorkspace, name: projectName, description: projectDescription }) });
    const json = await response.json();
    if (!response.ok) setMessage(json.error ?? "Could not create project.");
    else window.location.href = `/project/${json.data.id}`;
    setBusy(false);
  }

  async function createWorkspace() {
    if (dashboard.demo) return setWorkspaceOpen(false);
    if (!workspaceName.trim()) return setMessage("Add a workspace name.");
    setBusy(true); setMessage("");
    const response = await fetch("/api/workspaces", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: workspaceName }) });
    const json = await response.json();
    if (!response.ok) setMessage(json.error ?? "Could not create workspace.");
    else { setWorkspaceId(json.data.id); setWorkspaceOpen(false); setProjectOpen(true); }
    setBusy(false);
  }

  return (
    <AppShell user={dashboard.user} demo={dashboard.demo} title="Overview" onCreateProject={() => setProjectOpen(true)}>
      <div className="mx-auto max-w-[1450px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-[.22em] text-zinc-400">Today · team overview</div>
            <h1 className="text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Good morning, {dashboard.user.full_name.split(" ")[0]}.</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">A calm view of what is moving, what is finished, and what needs attention next.</p>
          </div>
          <div className="grid w-full gap-2 sm:flex sm:w-auto">
            <button className="btn-secondary w-full sm:w-auto" onClick={() => setFlowOpen(true)}>How it works</button>
            <button className="btn-secondary w-full sm:w-auto" onClick={() => dashboard.demo ? (window.location.href = "/project/demo-project") : setWorkspaceOpen(true)}><Plus className="size-4" />{dashboard.demo ? "Explore sample" : "New workspace"}</button>
            <button className="btn-primary w-full sm:w-auto" onClick={() => setProjectOpen(true)}><Plus className="size-4" />New project</button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div className="rounded-2xl border border-black/8 bg-zinc-950 p-5 text-white shadow-[0_12px_40px_rgba(0,0,0,.08)] xl:col-span-1">
            <div className="mb-7 flex items-center justify-between"><span className="text-sm text-zinc-300">Completion rate</span><CheckCircle2 className="size-4 text-zinc-500" /></div>
            <div className="text-4xl font-semibold tracking-[-.06em]">{rate}%</div>
            <div className="mt-3 h-1.5 rounded-full bg-white/10"><div className="h-1.5 rounded-full bg-white" style={{ width: `${Math.max(rate, 2)}%` }} /></div>
            <div className="mt-2 text-xs text-zinc-400">{dashboard.taskCounts.completed} of {dashboard.taskCounts.total} tasks complete</div>
          </div>
          <Metric label="Active projects" value={dashboard.projects.length} hint="Across your workspaces" icon={<FolderKanban className="size-4" />} />
          <Metric label="Total tasks" value={dashboard.taskCounts.total} hint="Everything in scope" icon={<ListChecks className="size-4" />} />
          <Metric label="Completed" value={dashboard.taskCounts.completed} hint="Ready to ship" icon={<CheckCircle2 className="size-4" />} />
          <Metric label="Overdue" value={dashboard.taskCounts.overdue} hint="Needs a decision" icon={<AlertTriangle className="size-4" />} />
        </div>

        <div className="mt-8 grid gap-8 xl:grid-cols-[1.45fr_.85fr]">
          <section>
            <div className="mb-4 flex items-end justify-between"><div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Workspaces</div><h2 className="mt-2 text-2xl font-semibold tracking-[-.04em]">Active projects</h2></div><span className="text-xs text-zinc-400">Click into a project to collaborate</span></div>
            <div className="grid gap-4 md:grid-cols-2">
              {dashboard.projects.map((project) => {
                const projectRate = project.taskCount ? Math.round((project.completedCount / project.taskCount) * 100) : 0;
                return <Link key={project.id} href={`/project/${project.id}`} className="group rounded-2xl border border-black/8 bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,.025)] transition hover:-translate-y-0.5 hover:border-black/15 hover:shadow-[0_14px_35px_rgba(0,0,0,.05)]">
                  <div className="flex items-start justify-between"><div className="grid size-10 place-items-center rounded-xl bg-zinc-950 text-xs font-bold text-white">{project.key}</div><ArrowUpRight className="size-4 text-zinc-300 transition group-hover:-translate-y-0.5 group-hover:text-zinc-800" /></div>
                  <h3 className="mt-5 text-lg font-semibold tracking-[-.03em]">{project.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-500">{project.description}</p>
                  <div className="mt-6 flex items-center justify-between text-xs"><span className="text-zinc-400">{project.taskCount} tasks</span><span className="font-semibold text-zinc-700">{projectRate}% complete</span></div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100"><div className="h-full rounded-full bg-zinc-950" style={{ width: `${Math.max(projectRate, projectRate ? 2 : 0)}%` }} /></div>
                  {project.overdueCount > 0 && <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700"><AlertTriangle className="size-3" />{project.overdueCount} overdue</div>}
                </Link>;
              })}
            </div>
          </section>

          <aside className="space-y-8">
            <section className="rounded-2xl border border-black/8 bg-white p-5">
              <div className="flex items-center justify-between"><div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Upcoming</div><h2 className="mt-2 text-lg font-semibold">Work to protect</h2></div><Clock3 className="size-4 text-zinc-400" /></div>
              <div className="mt-5 space-y-1">
                {dashboard.upcoming.map((task) => <Link key={task.id} href={`/project/${dashboard.demo ? "demo-project" : task.project_id}/tasks/${task.id}`} className="flex gap-3 rounded-xl p-2.5 hover:bg-zinc-50">
                  <div className="mt-1.5 size-2 shrink-0 rounded-full bg-zinc-950" />
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{task.title}</div><div className="mt-1 text-xs text-zinc-400">{task.deadline ? formatDate(task.deadline) : "No deadline"}{isOverdue(task) ? " · Overdue" : ""}</div></div>
                </Link>)}
                {!dashboard.upcoming.length && <div className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-500">Nothing urgent is scheduled.</div>}
              </div>
            </section>

            <section className="rounded-2xl border border-black/8 bg-white p-5">
              <div className="flex items-center justify-between"><div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Recent activity</div><h2 className="mt-2 text-lg font-semibold">Team pulse</h2></div><ActivityIcon className="size-4 text-zinc-400" /></div>
              <div className="mt-5 space-y-4">
                {dashboard.activity.slice(0, 6).map((item) => <div key={item.id} className="flex gap-3"><Avatar profile={item.actor} size="sm" /><div className="min-w-0 flex-1"><div className="text-sm leading-5"><span className="font-semibold">{item.actor?.full_name ?? "Teammate"}</span>{" "}<span className="text-zinc-500">{activityLabel(item.action)}</span></div><div className="mt-1 text-xs text-zinc-400">{formatRelative(item.created_at)}</div></div></div>)}
                {!dashboard.activity.length && <div className="text-sm text-zinc-500">Activity will appear as your team works.</div>}
              </div>
            </section>
          </aside>
        </div>
      </div>

      {(projectOpen || workspaceOpen) && <Modal title={workspaceOpen ? "Create workspace" : "Create project"} onClose={() => { setProjectOpen(false); setWorkspaceOpen(false); setMessage(""); }}>
        {workspaceOpen ? <>
          <p className="mb-5 text-sm leading-6 text-zinc-500">Create a private workspace for your team. You become the owner automatically.</p>
          <label className="block"><span className="mb-2 block text-sm font-medium">Workspace name</span><input autoFocus className="input" value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} placeholder="Northstar Studio" /></label>
          <button className="btn-primary mt-5 w-full" onClick={createWorkspace} disabled={busy}>{busy ? "Creating…" : "Create workspace"}</button>
        </> : <>
          <p className="mb-5 text-sm leading-6 text-zinc-500">Keep scope clear. Add tasks, files, comments, and teammates inside the project.</p>
          <div className="space-y-4"><label className="block"><span className="mb-2 block text-sm font-medium">Project name</span><input autoFocus className="input" value={projectName} onChange={e => setProjectName(e.target.value)} placeholder="Website refresh" /></label><label className="block"><span className="mb-2 block text-sm font-medium">Description</span><textarea className="input min-h-24 resize-y" value={projectDescription} onChange={e => setProjectDescription(e.target.value)} placeholder="What are we shipping?" /></label></div>
          {dashboard.demo && <div className="mt-4 rounded-xl bg-zinc-50 p-3 text-xs leading-5 text-zinc-500">Sample projects are ready to explore. Connect Supabase to persist your own workspace data.</div>}
          {message && <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{message}</div>}
          <button className="btn-primary mt-5 w-full" onClick={() => dashboard.demo ? (window.location.href = "/project/demo-project") : createProject()} disabled={busy}>{busy ? "Creating…" : dashboard.demo ? "Open sample workspace" : "Create project"}</button>
        </>}
      </Modal>}

      {flowOpen && <Modal title="How CollabSpace works" onClose={() => setFlowOpen(false)}>
        <div className="space-y-3">
          {[
            ["Dashboard", "Start from active projects, deadlines and team activity."],
            ["Project", "Open Board, List, Timeline or Activity and choose a task."],
            ["Task", "Edit, comment, attach a file and see who is viewing or editing."],
            ["Realtime", "Other collaborators’ changes appear without refreshing the page."],
            ["Conflict", "A stale save gets HTTP 409; Keep Mine, Keep Latest or Merge resolves it deliberately."],
          ].map(([title, text]) => <div key={title} className="flex gap-3 rounded-xl border border-black/7 bg-zinc-50 p-3"><div className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-zinc-700 ring-1 ring-black/5"><Check className="size-3.5" /></div><div><div className="text-sm font-semibold">{title}</div><div className="mt-0.5 text-xs leading-5 text-zinc-500">{text}</div></div></div>)}
        </div>
        <Link href="/project/demo-project" onClick={() => setFlowOpen(false)} className="btn-primary mt-5 w-full"><ArrowRight className="size-4" />Open sample workspace</Link>
      </Modal>}
    </AppShell>
  );
}

function Metric({ label, value, hint, icon }: { label: string; value: number; hint: string; icon: React.ReactNode }) {
  return <div className="rounded-2xl border border-black/8 bg-white p-5"><div className="mb-7 flex items-center justify-between"><span className="text-sm text-zinc-500">{label}</span><span className="grid size-8 place-items-center rounded-lg bg-zinc-50 text-zinc-500">{icon}</span></div><div className="text-3xl font-semibold tracking-[-.04em]">{value}</div><div className="mt-1 text-xs text-zinc-400">{hint}</div></div>;
}

function activityLabel(action: string) {
  const labels: Record<string, string> = { "task.created": "created a task", "task.updated": "updated a task", "task.completed": "completed a task", "task.deleted": "deleted a task", "comment.created": "commented", "attachment.created": "uploaded a file", "project.created": "created a project", "project.updated": "updated a project" };
  return labels[action] ?? action.replaceAll(".", " ");
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-[100] grid place-items-center bg-black/25 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={title}>
    <div className="w-full max-w-md rounded-[1.5rem] border border-black/10 bg-white p-6 shadow-[0_25px_100px_rgba(0,0,0,.18)]">
      <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-semibold tracking-[-.03em]">{title}</h2><button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-50 hover:text-zinc-950">×</button></div>
      {children}
    </div>
  </div>;
}
