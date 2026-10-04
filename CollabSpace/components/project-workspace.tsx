"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity as ActivityIcon,
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Clock3,
  FileText,
  Filter,
  GitMerge,
  LayoutList,
  MoreHorizontal,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  UserRound,
  Users,
  X,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { AppShell } from "@/components/app-shell";
import { Avatar, AvatarStack } from "@/components/ui";
import { cn, completionRate, draftFromTask, formatDate, formatRelative, getFieldLabel, isOverdue, priorityClasses, statusClasses, statusLabels } from "@/lib/utils";
import { isSupabaseConfigured } from "@/lib/config";
import type { Activity, Attachment, Comment, Profile, ProjectData, Task, TaskDraft, TaskStatus } from "@/lib/types";

const columns: Array<{ status: TaskStatus; label: string; description: string }> = [
  { status: "todo", label: "Todo", description: "Queued work" },
  { status: "in_progress", label: "In progress", description: "Actively moving" },
  { status: "review", label: "Review", description: "Needs a second look" },
  { status: "done", label: "Done", description: "Closed work" },
];

const conflictFields: Array<keyof TaskDraft> = ["title", "description", "status", "priority", "assignee_id", "deadline"];

export function ProjectWorkspace({ data: initialData, initialTab = "board", initialTaskId = null }: { data: ProjectData; initialTab?: "board" | "list" | "timeline" | "activity"; initialTaskId?: string | null }) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [tasks, setTasks] = useState(initialData.tasks);
  const [comments, setComments] = useState(initialData.comments);
  const [attachments, setAttachments] = useState(initialData.attachments);
  const [activities, setActivities] = useState(initialData.activities);
  const [tab, setTab] = useState(initialTab);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(initialTaskId);
  const [creatingTask, setCreatingTask] = useState(false);
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [connection, setConnection] = useState<"live" | "connecting" | "offline">(isSupabaseConfigured() ? "connecting" : "live");
  const [presence, setPresence] = useState<PresenceUser[]>([]);
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const taskIdsRef = useRef<Set<string>>(new Set(initialData.tasks.map((task) => task.id)));
  const selectedTaskIdRef = useRef<string | null>(initialTaskId);

  useEffect(() => {
    setData(initialData);
    setTasks(initialData.tasks);
    taskIdsRef.current = new Set(initialData.tasks.map((task) => task.id));
    setComments(initialData.comments);
    setAttachments(initialData.attachments);
    setActivities(initialData.activities);
  }, [initialData]);

  useEffect(() => {
    taskIdsRef.current = new Set(tasks.map((task) => task.id));
  }, [tasks]);

  const filteredTasks = useMemo(() => tasks.filter((task) => {
    const needle = search.trim().toLowerCase();
    const textMatch = !needle || `${task.title} ${task.description}`.toLowerCase().includes(needle);
    const priorityMatch = priorityFilter === "all" || task.priority === priorityFilter;
    return textMatch && priorityMatch;
  }), [tasks, search, priorityFilter]);

  const selectedTask = tasks.find((task) => task.id === selectedTaskId) ?? null;
  const commentsForTask = selectedTaskId ? comments.filter((comment) => comment.task_id === selectedTaskId) : [];
  const attachmentsForTask = selectedTaskId ? attachments.filter((attachment) => attachment.task_id === selectedTaskId) : [];

  const updatePresence = useCallback(async (taskId: string | null, activity: "viewing" | "editing" | "idle") => {
    const channel = channelRef.current;
    if (!channel || !data.currentUser) return;
    try {
      await channel.track({ userId: data.currentUser.id, name: data.currentUser.full_name, taskId, activity });
    } catch {
      // Presence is non-authoritative and best-effort.
    }
  }, [data.currentUser]);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const channel = supabase.channel(`project:${data.project.id}:collab`, {
      config: { presence: { key: data.currentUser.id } },
    });
    channelRef.current = channel;
    setConnection("connecting");

    const normalizePresence = () => {
      const state = channel.presenceState<PresencePayload>();
      const users = Object.values(state).flatMap((entries) => entries as PresencePayload[])
        .filter((value) => value.userId !== data.currentUser.id)
        .map((value): PresenceUser => ({
          userId: value.userId,
          name: value.name,
          taskId: value.taskId ?? null,
          activity: value.activity ?? "idle",
        }));
      setPresence(users);
    };

    channel.on("presence", { event: "sync" }, normalizePresence);
    channel.on("presence", { event: "join" }, normalizePresence);
    channel.on("presence", { event: "leave" }, normalizePresence);

    channel.on("postgres_changes", { event: "*", schema: "public", table: "tasks", filter: `project_id=eq.${data.project.id}` }, (payload) => {
      if (payload.eventType === "DELETE") {
        setTasks((current) => current.filter((task) => task.id !== String(payload.old.id)));
        return;
      }
      const incoming = payload.new as Task;
      setTasks((current) => {
        const exists = current.some((task) => task.id === incoming.id);
        if (!exists) return [...current, enrichTask(incoming, data.members)];
        return current.map((task) => task.id === incoming.id ? enrichTask(incoming, data.members) : task);
      });
    });

    channel.on("postgres_changes", { event: "*", schema: "public", table: "comments" }, (payload) => {
      if (payload.eventType === "DELETE") {
        setComments((current) => current.filter((comment) => comment.id !== String(payload.old.id)));
        return;
      }
      const incoming = payload.new as Comment;
      if (!taskIdsRef.current.has(incoming.task_id)) return;
      setComments((current) => upsertById(current, { ...incoming, author: data.members.find((member) => member.id === incoming.created_by) ?? null }));
    });

    channel.on("postgres_changes", { event: "*", schema: "public", table: "attachments", filter: `project_id=eq.${data.project.id}` }, (payload) => {
      if (payload.eventType === "DELETE") {
        setAttachments((current) => current.filter((attachment) => attachment.id !== String(payload.old.id)));
        return;
      }
      setAttachments((current) => upsertById(current, payload.new as Attachment));
    });

    channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "activity_logs", filter: `project_id=eq.${data.project.id}` }, (payload) => {
      const incoming = payload.new as Activity;
      setActivities((current) => upsertById(current, { ...incoming, actor: data.members.find((member) => member.id === incoming.actor_id) ?? null }).sort((a, b) => b.created_at.localeCompare(a.created_at)));
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        setConnection("live");
        await updatePresence(selectedTaskIdRef.current, selectedTaskIdRef.current ? "viewing" : "idle");
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        setConnection("offline");
        router.refresh();
      }
    });

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [data.project.id, data.currentUser.id, data.members, router, updatePresence]);

  useEffect(() => {
    selectedTaskIdRef.current = selectedTaskId;
    if (!selectedTaskId) updatePresence(null, "idle");
    else updatePresence(selectedTaskId, "viewing");
  }, [selectedTaskId, updatePresence]);

  function openTask(taskId: string) {
    setCreatingTask(false);
    setSelectedTaskId(taskId);
  }

  function openCreateTask() {
    setCreatingTask(true);
    setSelectedTaskId(null);
  }

  async function createTask(draft: TaskDraft) {
    if (!isSupabaseConfigured()) {
      const newTask = enrichTask({
        id: `demo-task-${Date.now()}`,
        project_id: data.project.id,
        ...draft,
        position: tasks.filter(t => t.status === draft.status).length + 1,
        version: 1,
        created_by: data.currentUser.id,
        updated_by: data.currentUser.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, data.members);
      setTasks((current) => [...current, newTask]);
      setCreatingTask(false);
      setSelectedTaskId(newTask.id);
      return { ok: true as const, task: newTask };
    }

    const response = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ projectId: data.project.id, ...draft }) });
    const json = await response.json();
    if (!response.ok) return { ok: false as const, error: json.error ?? "Could not create task." };
    const created = enrichTask(json.data as Task, data.members);
    setTasks((current) => upsertById(current, created));
    setCreatingTask(false);
    setSelectedTaskId(created.id);
    return { ok: true as const, task: created };
  }

  async function saveTask(taskId: string, draft: TaskDraft, expectedVersion: number) {
    if (!isSupabaseConfigured()) {
      const local = tasks.find((task) => task.id === taskId);
      if (!local) return { ok: false as const, error: "Task not found." };
      if (local.version !== expectedVersion) return { ok: false as const, error: "This task changed while you were editing.", conflict: true, latestTask: local };
      const updated = enrichTask({ ...local, ...draft, version: local.version + 1, updated_by: data.currentUser.id, updated_at: new Date().toISOString() }, data.members);
      setTasks((current) => current.map((task) => task.id === taskId ? updated : task));
      return { ok: true as const, task: updated };
    }

    const response = await fetch(`/api/tasks/${taskId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expectedVersion, draft }) });
    const json = await response.json();
    if (response.status === 409) return { ok: false as const, error: json.error ?? "Conflict detected.", conflict: true, latestTask: enrichTask(json.latestTask as Task, data.members) };
    if (!response.ok) return { ok: false as const, error: json.error ?? "Could not save task." };
    const saved = enrichTask(json.data as Task, data.members);
    setTasks((current) => current.map((task) => task.id === taskId ? saved : task));
    return { ok: true as const, task: saved };
  }

  async function deleteTask(taskId: string) {
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    if (isSupabaseConfigured()) {
      const response = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (!response.ok) return;
    }
    setTasks((current) => current.filter((task) => task.id !== taskId));
    setSelectedTaskId(null);
  }

  async function addComment(taskId: string, body: string) {
    if (!isSupabaseConfigured()) {
      const comment: Comment = { id: `demo-comment-${Date.now()}`, task_id: taskId, body, created_by: data.currentUser.id, created_at: new Date().toISOString(), author: data.currentUser };
      setComments((current) => [...current, comment]);
      return { ok: true as const, comment };
    }
    const response = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taskId, body }) });
    const json = await response.json();
    if (!response.ok) return { ok: false as const, error: json.error ?? "Could not add comment." };
    const comment = { ...(json.data as Comment), author: data.currentUser };
    setComments((current) => upsertById(current, comment));
    return { ok: true as const, comment };
  }

  async function addAttachment(taskId: string, file: File) {
    if (!isSupabaseConfigured()) {
      const attachment: Attachment = { id: `demo-attachment-${Date.now()}`, task_id: taskId, project_id: data.project.id, storage_path: `demo/${file.name}`, file_name: file.name, file_size: file.size, mime_type: file.type || null, uploaded_by: data.currentUser.id, created_at: new Date().toISOString() };
      setAttachments((current) => [attachment, ...current]);
      return { ok: true as const, attachment };
    }
    if (file.size > 25_000_000) return { ok: false as const, error: "Files must be 25 MB or smaller." };
    const supabase = createClient();
    const path = `${data.workspace.id}/${data.project.id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const upload = await supabase.storage.from("project-files").upload(path, file, { upsert: false, contentType: file.type || undefined });
    if (upload.error) return { ok: false as const, error: upload.error.message };
    const response = await fetch("/api/attachments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taskId, storagePath: path, fileName: file.name, fileSize: file.size, mimeType: file.type || null }) });
    const json = await response.json();
    if (!response.ok) {
      await supabase.storage.from("project-files").remove([path]);
      return { ok: false as const, error: json.error ?? "Could not save attachment metadata." };
    }
    const attachment = json.data as Attachment;
    setAttachments((current) => [attachment, ...current]);
    return { ok: true as const, attachment };
  }

  const closeTaskDrawer = useCallback(() => {
    setSelectedTaskId(null);
    setCreatingTask(false);
    void updatePresence(null, "idle");
  }, [updatePresence]);

  async function openAttachment(attachment: Attachment) {
    if (!isSupabaseConfigured()) {
      alert("Demo attachment: sample metadata only.");
      return;
    }
    const supabase = createClient();
    const { data: signed, error } = await supabase.storage.from("project-files").createSignedUrl(attachment.storage_path, 60 * 10);
    if (error || !signed?.signedUrl) return alert(error?.message ?? "Could not create a secure download link.");
    window.open(signed.signedUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <AppShell user={data.currentUser} demo={!isSupabaseConfigured()} title={data.project.name} onCreateProject={openCreateTask} createActionLabel="New task">
      <div className="mx-auto max-w-[1550px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-zinc-400"><Link href="/dashboard" className="hover:text-zinc-950">Projects</Link><span>/</span><span>{data.project.key}</span></div>
            <div className="flex items-center gap-3"><h1 className="truncate text-3xl font-semibold tracking-[-.05em] sm:text-4xl">{data.project.name}</h1><span className="hidden rounded-full bg-zinc-100 px-2 py-1 text-[11px] font-bold text-zinc-500 sm:inline-flex">{completionRate(tasks)}% complete</span></div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-500">{data.project.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className={cn("flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold", connection === "live" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : connection === "connecting" ? "border-zinc-200 bg-white text-zinc-500" : "border-amber-200 bg-amber-50 text-amber-700")}>
              <span className={cn("size-1.5 rounded-full", connection === "live" ? "bg-emerald-500" : connection === "connecting" ? "animate-pulse-soft bg-zinc-400" : "bg-amber-500")} />
              {connection === "live" ? "Realtime live" : connection === "connecting" ? "Connecting" : "Reconnecting"}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-black/8 bg-white px-3 py-2 text-xs font-semibold text-zinc-600"><Users className="size-3.5" />{presence.length + 1} online</div>
            <button className="btn-primary" onClick={openCreateTask}><Plus className="size-4" />New task</button>
          </div>
        </div>

        <div className="mt-7 border-b border-black/8">
          <div className="flex min-w-max gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Project views">
            {(["board", "list", "timeline", "activity"] as const).map((item) => <button key={item} role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={cn("relative min-h-11 whitespace-nowrap rounded-t-xl px-3 text-sm font-semibold transition", tab === item ? "bg-white text-zinc-950" : "text-zinc-400 hover:bg-white/70 hover:text-zinc-700")}>{item[0].toUpperCase() + item.slice(1)}{tab === item && <span className="absolute -bottom-px inset-x-2 h-0.5 rounded-full bg-zinc-950" />}</button>)}
          </div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <div className="relative min-w-0"><input aria-label="Search tasks" className="input py-2.5 pl-9 text-sm" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tasks…" /><Filter className="pointer-events-none absolute left-3 top-3.5 size-4 text-zinc-300" /></div>
            <div className="relative"><select aria-label="Filter by priority" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="input min-h-11 w-full min-w-0 appearance-none pr-8 py-2.5 text-sm sm:min-w-32"><option value="all">All priority</option><option value="urgent">Urgent</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select><ChevronDown className="pointer-events-none absolute right-2.5 top-3.5 size-3.5 text-zinc-400" /></div>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-2 text-xs text-zinc-400 sm:justify-end"><AvatarStack profiles={data.members} />{presence.length > 0 && <span className="truncate">{presence[0].name} {presence[0].activity === "editing" ? "is editing" : "is viewing"}</span>}</div>
        </div>

        <div className="mt-5">
          {tab === "board" && <BoardView tasks={filteredTasks} onOpenTask={openTask} onNewTask={openCreateTask} presence={presence} />}
          {tab === "list" && <ListView tasks={filteredTasks} onOpenTask={openTask} />}
          {tab === "timeline" && <TimelineView tasks={filteredTasks} onOpenTask={openTask} />}
          {tab === "activity" && <ActivityView activities={activities} />}
        </div>
      </div>

      {(selectedTask || creatingTask) && <TaskDrawer
        task={selectedTask}
        projectId={data.project.id}
        workspaceId={data.workspace.id}
        comments={commentsForTask}
        attachments={attachmentsForTask}
        members={data.members}
        currentUser={data.currentUser}
        presence={presence}
        creating={creatingTask}
        onClose={closeTaskDrawer}
        onCreate={createTask}
        onSave={saveTask}
        onDelete={deleteTask}
        onComment={addComment}
        onAttachment={addAttachment}
        onOpenAttachment={openAttachment}
        onPresence={(mode, taskId) => updatePresence(taskId, mode)}
      />}
    </AppShell>
  );
}

function BoardView({ tasks, onOpenTask, onNewTask, presence }: { tasks: Task[]; onOpenTask: (id: string) => void; onNewTask: () => void; presence: PresenceUser[] }) {
  return <div className="overflow-x-hidden pb-3"><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
    {columns.map((column) => {
      const columnTasks = tasks.filter((task) => task.status === column.status).sort((a, b) => a.position - b.position);
      return <section key={column.status} className="rounded-2xl border border-black/8 bg-[#f1f0ec]/70 p-3">
        <div className="flex items-center justify-between px-2 pb-3"><div><div className="flex items-center gap-2 text-sm font-semibold"><span className={cn("size-2 rounded-full", column.status === "done" ? "bg-emerald-500" : column.status === "review" ? "bg-amber-500" : column.status === "in_progress" ? "bg-sky-500" : "bg-zinc-400")} />{column.label}<span className="text-xs font-normal text-zinc-400">{columnTasks.length}</span></div><div className="mt-1 text-[11px] text-zinc-400">{column.description}</div></div><button aria-label={`Add task to ${column.label}`} onClick={onNewTask} className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white hover:text-zinc-950"><Plus className="size-4" /></button></div>
        <div className="space-y-2.5">
          {columnTasks.map((task) => <TaskCard key={task.id} task={task} onOpen={onOpenTask} presence={presence} />)}
          {!columnTasks.length && <button onClick={onNewTask} className="w-full rounded-xl border border-dashed border-black/10 bg-white/60 px-3 py-6 text-center text-xs font-semibold text-zinc-400 hover:bg-white hover:text-zinc-700">Add task</button>}
        </div>
      </section>;
    })}
  </div></div>;
}

function TaskCard({ task, onOpen, presence }: { task: Task; onOpen: (id: string) => void; presence: PresenceUser[] }) {
  const other = presence.find((person) => person.taskId === task.id);
  return <button onClick={() => onOpen(task.id)} className="group w-full rounded-xl border border-black/8 bg-white p-4 text-left shadow-[0_3px_15px_rgba(0,0,0,.02)] transition hover:-translate-y-0.5 hover:border-black/15 hover:shadow-[0_12px_28px_rgba(0,0,0,.05)]">
    <div className="flex items-start justify-between gap-3"><div className="flex flex-wrap gap-1.5"><span className={cn("rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[.08em]", priorityClasses[task.priority])}>{task.priority}</span>{isOverdue(task) && <span className="rounded-full bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700">Overdue</span>}</div><MoreHorizontal className="size-4 text-zinc-300 group-hover:text-zinc-500" /></div>
    <div className="mt-3 text-sm font-semibold leading-5 text-zinc-900">{task.title}</div>
    <div className="mt-2 line-clamp-2 text-xs leading-5 text-zinc-400">{task.description || "No description"}</div>
    <div className="mt-4 flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Avatar profile={task.assignee} size="sm" />{task.deadline && <span className={cn("text-[11px] font-medium", isOverdue(task) ? "text-rose-600" : "text-zinc-400")}>{formatDate(task.deadline)}</span>}</div><span className="rounded-md bg-zinc-50 px-1.5 py-1 text-[10px] font-bold text-zinc-400">v{task.version}</span></div>
    {other && <div className="mt-3 flex items-center gap-1.5 border-t border-zinc-100 pt-2.5 text-[10px] font-semibold text-zinc-400"><span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />{other.name} {other.activity === "editing" ? "is editing" : "is viewing"}</div>}
  </button>;
}

function ListView({ tasks, onOpenTask }: { tasks: Task[]; onOpenTask: (id: string) => void }) {
  return <div className="rounded-2xl border border-black/8 bg-white">
    <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[820px] text-left text-sm"><thead className="border-b border-black/8 bg-zinc-50/80 text-[11px] uppercase tracking-[.12em] text-zinc-400"><tr><th className="px-5 py-3 font-semibold">Task</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Priority</th><th className="px-5 py-3 font-semibold">Assignee</th><th className="px-5 py-3 font-semibold">Deadline</th><th className="px-5 py-3 font-semibold">Version</th></tr></thead><tbody>{tasks.map(task => <tr key={task.id} onClick={() => onOpenTask(task.id)} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpenTask(task.id); } }} tabIndex={0} role="button" className="cursor-pointer border-b border-black/5 last:border-0 hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none"><td className="max-w-[420px] px-5 py-4"><div className="font-semibold">{task.title}</div><div className="mt-1 line-clamp-1 text-xs text-zinc-400">{task.description}</div></td><td className="px-5 py-4"><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusClasses[task.status])}>{statusLabels[task.status]}</span></td><td className="px-5 py-4"><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", priorityClasses[task.priority])}>{task.priority}</span></td><td className="px-5 py-4"><div className="flex items-center gap-2"><Avatar profile={task.assignee} size="sm" />{task.assignee?.full_name ?? "Unassigned"}</div></td><td className={cn("px-5 py-4 text-xs", isOverdue(task) ? "font-semibold text-rose-600" : "text-zinc-500")}>{formatDate(task.deadline)}</td><td className="px-5 py-4 font-mono text-xs text-zinc-400">v{task.version}</td></tr>)}</tbody></table>
    </div>
    <div className="divide-y divide-black/5 md:hidden">{tasks.map(task => <button key={task.id} onClick={() => onOpenTask(task.id)} className="w-full p-4 text-left hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-zinc-950"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><div className="truncate text-sm font-semibold">{task.title}</div><div className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-400">{task.description}</div></div><span className="shrink-0 font-mono text-[10px] font-bold text-zinc-400">v{task.version}</span></div><div className="mt-3 flex flex-wrap items-center gap-2"><span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold", statusClasses[task.status])}>{statusLabels[task.status]}</span><span className={cn("rounded-full px-2.5 py-1 text-[10px] font-semibold", priorityClasses[task.priority])}>{task.priority}</span>{task.deadline && <span className={cn("text-[10px] font-semibold", isOverdue(task) ? "text-rose-600" : "text-zinc-400")}>{formatDate(task.deadline)}</span>}</div><div className="mt-3 flex items-center gap-2 text-[11px] text-zinc-400"><Avatar profile={task.assignee} size="sm" />{task.assignee?.full_name ?? "Unassigned"}</div></button>)}{!tasks.length && <div className="p-8"><EmptyState title="No tasks match" description="Try another search or priority filter." /></div>}</div>
    {!tasks.length && <div className="hidden md:block"><EmptyState title="No tasks match" description="Try another search or priority filter." /></div>}
  </div>;
}

function TimelineView({ tasks, onOpenTask }: { tasks: Task[]; onOpenTask: (id: string) => void }) {
  const sorted = [...tasks].sort((a, b) => new Date(a.deadline ?? "9999-01-01").getTime() - new Date(b.deadline ?? "9999-01-01").getTime());
  return <div className="rounded-2xl border border-black/8 bg-white p-5 sm:p-7"><div className="mb-7 flex items-center justify-between"><div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Timeline</div><h2 className="mt-2 text-lg font-semibold">Deadline view</h2></div><CalendarDays className="size-4 text-zinc-400" /></div><div className="space-y-0">{sorted.map((task, index) => <button key={task.id} onClick={() => onOpenTask(task.id)} className="group flex w-full gap-5 text-left"><div className="flex w-8 flex-col items-center"><div className={cn("mt-1.5 size-3 rounded-full ring-4 ring-white", task.status === "done" ? "bg-emerald-500" : isOverdue(task) ? "bg-rose-500" : "bg-zinc-900")} />{index !== sorted.length - 1 && <div className="w-px flex-1 bg-zinc-100" />}</div><div className="mb-6 flex-1 rounded-xl border border-black/7 p-4 transition group-hover:border-black/15 group-hover:bg-zinc-50"><div className="flex flex-wrap items-center justify-between gap-2"><div className="font-semibold">{task.title}</div><span className="text-xs text-zinc-400">{formatDate(task.deadline)}</span></div><div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400"><span className={cn("rounded-full px-2 py-1 font-semibold", statusClasses[task.status])}>{statusLabels[task.status]}</span><span>v{task.version}</span></div></div></button>)}{!sorted.length && <EmptyState title="No timeline items" description="Give a task a deadline to see it here." />}</div></div>;
}

function ActivityView({ activities }: { activities: Activity[] }) {
  return <div className="rounded-2xl border border-black/8 bg-white p-5 sm:p-7"><div className="mb-7 flex items-center justify-between"><div><div className="text-[11px] font-bold uppercase tracking-[.2em] text-zinc-400">Audit trail</div><h2 className="mt-2 text-lg font-semibold">Recent activity</h2></div><ActivityIcon className="size-4 text-zinc-400" /></div><div className="space-y-5">{activities.map(activity => <div key={activity.id} className="flex gap-3"><Avatar profile={activity.actor} size="sm" /><div className="min-w-0 flex-1"><div className="text-sm"><span className="font-semibold">{activity.actor?.full_name ?? "Teammate"}</span>{" "}<span className="text-zinc-500">{humanizeActivity(activity)}</span></div><div className="mt-1 flex flex-wrap gap-2 text-[11px] text-zinc-400"><span>{formatRelative(activity.created_at)}</span>{typeof activity.metadata?.version === "number" && <span>v{activity.metadata.version}</span>}</div></div></div>)}{!activities.length && <EmptyState title="No activity yet" description="Changes, comments, and uploads will appear here." />}</div></div>;
}

function TaskDrawer({ task, projectId, workspaceId, comments, attachments, members, currentUser, presence, creating, onClose, onCreate, onSave, onDelete, onComment, onAttachment, onOpenAttachment, onPresence }: {
  task: Task | null;
  projectId: string;
  workspaceId: string;
  comments: Comment[];
  attachments: Attachment[];
  members: Profile[];
  currentUser: Profile;
  presence: PresenceUser[];
  creating: boolean;
  onClose: () => void;
  onCreate: (draft: TaskDraft) => Promise<{ ok: true; task: Task } | { ok: false; error: string }>;
  onSave: (taskId: string, draft: TaskDraft, expectedVersion: number) => Promise<{ ok: true; task: Task } | { ok: false; error: string; conflict?: boolean; latestTask?: Task }>;
  onDelete: (taskId: string) => Promise<void>;
  onComment: (taskId: string, body: string) => Promise<{ ok: true; comment: Comment } | { ok: false; error: string }>;
  onAttachment: (taskId: string, file: File) => Promise<{ ok: true; attachment: Attachment } | { ok: false; error: string }>;
  onOpenAttachment: (attachment: Attachment) => Promise<void>;
  onPresence: (mode: "viewing" | "editing" | "idle", taskId: string | null) => Promise<void>;
}) {
  const [isEditing, setIsEditing] = useState(creating);
  const [draft, setDraft] = useState<TaskDraft>(() => task ? draftFromTask(task) : { title: "", description: "", status: "todo", priority: "medium", assignee_id: null, deadline: null });
  const [baseTask, setBaseTask] = useState<Task | null>(task);
  const [latestTask, setLatestTask] = useState<Task | null>(null);
  const [conflict, setConflict] = useState(false);
  const [choices, setChoices] = useState<Partial<Record<keyof TaskDraft, "mine" | "latest">>>({});
  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving" | "conflict" | "error">(creating ? "unsaved" : "saved");
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [commentBusy, setCommentBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener("keydown", onKeyDown); };
  }, [onClose]);

  useEffect(() => {
    if (!creating && task && !isEditing) {
      setBaseTask(task);
      setDraft(draftFromTask(task));
      setSaveState("saved");
    }
  }, [creating, task, isEditing]);

  useEffect(() => {
    if (!creating && isEditing && task && baseTask && task.id === baseTask.id && task.version > baseTask.version) {
      setLatestTask(task);
      setConflict(true);
      setSaveState("conflict");
    }
  }, [creating, isEditing, task, baseTask]);

  const dirty = useMemo(() => baseTask ? JSON.stringify(draft) !== JSON.stringify(draftFromTask(baseTask)) : true, [draft, baseTask]);
  const sameFieldConflicts = useMemo(() => {
    if (!baseTask || !latestTask) return [] as Array<keyof TaskDraft>;
    return conflictFields.filter((field) => {
      const mineChanged = draft[field] !== draftFromTask(baseTask)[field];
      const latestChanged = latestTask[field] !== baseTask[field];
      return mineChanged && latestChanged && draft[field] !== latestTask[field];
    });
  }, [baseTask, latestTask, draft]);

  function startEditing() {
    if (!task) return;
    setIsEditing(true);
    setBaseTask(task);
    setDraft(draftFromTask(task));
    setSaveState("saved");
    void onPresence("editing", task.id);
  }

  function changeDraft<K extends keyof TaskDraft>(field: K, value: TaskDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    setSaveState("unsaved");
    setError("");
  }

  async function submitCreate() {
    if (!draft.title.trim()) return setError("Add a task title.");
    setSaving(true); setSaveState("saving"); setError("");
    const result = await onCreate(draft);
    if (!result.ok) { setError(result.error); setSaveState("error"); setSaving(false); return; }
    setSaving(false); setSaveState("saved");
    onClose();
  }

  async function submitSave(nextDraft = draft, expected = baseTask?.version ?? 1) {
    if (!task || !baseTask) return;
    setSaving(true); setSaveState("saving"); setError("");
    const result = await onSave(task.id, nextDraft, expected);
    if (!result.ok) {
      setSaving(false);
      setError(result.error);
      if (result.conflict && result.latestTask) {
        setLatestTask(result.latestTask);
        setConflict(true);
        setSaveState("conflict");
        setChoices({});
      } else {
        setSaveState("error");
      }
      return;
    }
    setSaving(false);
    setBaseTask(result.task);
    setDraft(draftFromTask(result.task));
    setLatestTask(null);
    setConflict(false);
    setChoices({});
    setIsEditing(false);
    setSaveState("saved");
    await onPresence("viewing", result.task.id);
  }

  function keepLatest() {
    if (!latestTask) return;
    setBaseTask(latestTask);
    setDraft(draftFromTask(latestTask));
    setLatestTask(null);
    setConflict(false);
    setChoices({});
    setSaveState("saved");
    setError("");
  }

  async function keepMine() {
    if (!latestTask) return;
    await submitSave(draft, latestTask.version);
  }

  async function mergeChanges() {
    if (!latestTask || !baseTask) return;
    if (sameFieldConflicts.some((field) => !choices[field])) return;
    const base = draftFromTask(baseTask);
    const merged: TaskDraft = { ...draft };
    const setMergedField = <K extends keyof TaskDraft>(field: K, value: TaskDraft[K]) => {
      Object.assign(merged, { [field]: value });
    };
    conflictFields.forEach((field) => {
      const mineChanged = draft[field] !== base[field];
      const latestChanged = latestTask[field] !== base[field];
      if (!mineChanged && latestChanged) setMergedField(field, latestTask[field]);
      if (mineChanged && latestChanged && draft[field] !== latestTask[field]) {
        setMergedField(field, choices[field] === "mine" ? draft[field] : latestTask[field]);
      }
    });
    await submitSave(merged, latestTask.version);
  }

  async function submitComment() {
    if (!task || !comment.trim()) return;
    setCommentBusy(true);
    const result = await onComment(task.id, comment.trim());
    if (result.ok) setComment(""); else setError(result.error);
    setCommentBusy(false);
  }

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !task) return;
    setUploadBusy(true);
    const result = await onAttachment(task.id, file);
    if (!result.ok) setError(result.error);
    setUploadBusy(false);
    event.target.value = "";
  }

  const taskView = task;
  return <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={creating ? "Create task" : "Task details"}>
    <button className="absolute inset-0 bg-black/20 backdrop-blur-[2px]" aria-label="Close task panel" onClick={onClose} />
    <aside className="absolute inset-x-0 bottom-0 flex h-[94dvh] w-full flex-col rounded-t-3xl border-t border-black/8 bg-white shadow-[0_-20px_70px_rgba(0,0,0,.12)] animate-slide-in sm:inset-y-0 sm:left-auto sm:right-0 sm:h-full sm:max-w-[610px] sm:rounded-none sm:border-l sm:border-t-0 sm:shadow-[-20px_0_70px_rgba(0,0,0,.12)]">
      <div className="flex shrink-0 items-center justify-between border-b border-black/8 px-4 py-3 sm:px-6 sm:py-4">
        <div className="flex items-center gap-3 text-xs font-semibold text-zinc-400">{creating ? "New task" : <>Task detail <span className="font-mono text-[10px]">v{taskView?.version}</span></>}</div>
        <div className="flex items-center gap-1"><button aria-label="Close task panel" className="grid size-10 place-items-center rounded-xl text-zinc-400 hover:bg-zinc-50 hover:text-zinc-950" onClick={onClose}><X className="size-4" /></button></div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6 sm:py-6">
        {conflict && latestTask && baseTask && <ConflictResolver base={baseTask} mine={draft} latest={latestTask} choices={choices} onChoice={(field, choice) => setChoices(current => ({ ...current, [field]: choice }))} sameFieldConflicts={sameFieldConflicts} onKeepMine={keepMine} onKeepLatest={keepLatest} onMerge={mergeChanges} saving={saving} />}

        {!creating && taskView && !isEditing ? <>
          <div className="flex items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap gap-2"><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", statusClasses[taskView.status])}>{statusLabels[taskView.status]}</span><span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", priorityClasses[taskView.priority])}>{taskView.priority}</span>{isOverdue(taskView) && <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">Overdue</span>}</div><h2 className="mt-4 text-2xl font-semibold tracking-[-.04em] sm:text-3xl">{taskView.title}</h2></div><button className="btn-secondary shrink-0" onClick={startEditing}>Edit</button></div>
          <div className="mt-6 grid gap-2 rounded-2xl border border-black/8 bg-zinc-50/60 p-3 text-sm sm:grid-cols-2"><Meta label="Assignee"><Avatar profile={taskView.assignee} size="sm" /><span>{taskView.assignee?.full_name ?? "Unassigned"}</span></Meta><Meta label="Deadline"><CalendarDays className="size-4 text-zinc-400" /><span>{formatDate(taskView.deadline)}</span></Meta><Meta label="Updated"><Clock3 className="size-4 text-zinc-400" /><span>{formatRelative(taskView.updated_at)}</span></Meta><Meta label="Version"><Zap className="size-4 text-zinc-400" /><span className="font-mono">v{taskView.version}</span></Meta></div>
          {presence.filter(person => person.taskId === taskView.id).map(person => <div key={person.userId} className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700"><span className="size-1.5 rounded-full bg-emerald-500" />{person.name} is {person.activity === "editing" ? "editing this task" : "viewing this task"}</div>)}
          <section className="mt-7"><div className="mb-3 text-[11px] font-bold uppercase tracking-[.18em] text-zinc-400">Description</div><p className="whitespace-pre-wrap text-sm leading-7 text-zinc-600">{taskView.description || "No description yet."}</p></section>
          <Comments comments={comments} comment={comment} setComment={setComment} onSubmit={submitComment} busy={commentBusy} />
          <Attachments attachments={attachments} onUpload={handleUpload} uploadBusy={uploadBusy} onOpen={onOpenAttachment} />
          <div className="mt-8 rounded-2xl border border-black/8 p-4"><div className="flex items-center justify-between"><div className="text-[11px] font-bold uppercase tracking-[.18em] text-zinc-400">Save integrity</div><div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600"><CheckCircle2 className="size-3.5" />Safe to continue</div></div><p className="mt-2 text-xs leading-5 text-zinc-500">Every edit writes against the version you opened. A stale save returns 409 and never overwrites the newer task.</p></div>
          {error && <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          <button className="mt-4 flex items-center gap-2 text-sm font-semibold text-zinc-400 hover:text-rose-600" onClick={() => onDelete(taskView.id)}><Trash2 className="size-4" />Delete task</button>
        </> : <>
          <div className="flex items-start justify-between gap-4"><div><div className="text-[11px] font-bold uppercase tracking-[.18em] text-zinc-400">{creating ? "Create" : "Editing"}</div><h2 className="mt-2 text-2xl font-semibold tracking-[-.04em]">{creating ? "Add a focused task" : "Make the change, then save."}</h2><p className="mt-2 max-w-lg text-sm leading-6 text-zinc-500">{creating ? "Keep scope specific. Your team will see the task immediately after creation." : "CollabSpace will protect your draft if somebody changes the same task before you save."}</p></div></div>
          <div className="mt-7 space-y-5">
            <Field label="Title"><input autoFocus className="input" value={draft.title} onChange={e => changeDraft("title", e.target.value)} placeholder="e.g. Finalize hero CTA" /></Field>
            <Field label="Description"><textarea className="input min-h-32 resize-y" value={draft.description} onChange={e => changeDraft("description", e.target.value)} placeholder="What does done look like?" /></Field>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Status"><Select value={draft.status} onChange={value => changeDraft("status", value as TaskStatus)} options={columns.map(c => [c.status, c.label] as const)} /></Field><Field label="Priority"><Select value={draft.priority} onChange={value => changeDraft("priority", value as TaskDraft["priority"])} options={[["urgent","Urgent"],["high","High"],["medium","Medium"],["low","Low"]] as const} /></Field></div>
            <div className="grid gap-4 sm:grid-cols-2"><Field label="Assignee"><Select value={draft.assignee_id ?? ""} onChange={value => changeDraft("assignee_id", value || null)} options={[["","Unassigned"], ...members.map(member => [member.id, member.full_name] as const)]} /></Field><Field label="Deadline"><input className="input" type="date" value={draft.deadline ? draft.deadline.slice(0,10) : ""} onChange={e => changeDraft("deadline", e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null)} /></Field></div>
          </div>
          {error && <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
          <div className="mt-6 grid gap-3 border-t border-black/8 pt-4 sm:flex sm:items-center sm:justify-between"><div className={cn("text-xs font-semibold", saveState === "error" || saveState === "conflict" ? "text-rose-600" : "text-zinc-400")}>{saveStateLabel(saveState, dirty)}</div><div className="grid grid-cols-2 gap-2 sm:flex"><button className="btn-secondary" onClick={() => creating ? onClose() : setIsEditing(false)}>Cancel</button><button className="btn-primary" disabled={saving || (!creating && !dirty)} onClick={() => creating ? submitCreate() : submitSave()}>{saving ? "Saving…" : creating ? "Create task" : "Save changes"}</button></div></div>
          {!creating && <div className="mt-5 rounded-xl bg-zinc-50 p-3 text-xs leading-5 text-zinc-500"><strong className="text-zinc-800">Current save target:</strong> v{baseTask?.version}. A successful write advances it to v{(baseTask?.version ?? 0)+1}.</div>}
        </>}
      </div>
    </aside>
  </div>;
}

function ConflictResolver({ base, mine, latest, choices, onChoice, sameFieldConflicts, onKeepMine, onKeepLatest, onMerge, saving }: { base: Task; mine: TaskDraft; latest: Task; choices: Partial<Record<keyof TaskDraft, "mine" | "latest">>; onChoice: (field: keyof TaskDraft, choice: "mine" | "latest") => void; sameFieldConflicts: Array<keyof TaskDraft>; onKeepMine: () => Promise<void>; onKeepLatest: () => void; onMerge: () => Promise<void>; saving: boolean }) {
  return <section className="mb-6 overflow-hidden rounded-2xl border border-rose-200 bg-rose-50"><div className="border-b border-rose-200 p-4"><div className="flex items-center gap-2 text-sm font-bold text-rose-800"><AlertTriangle className="size-4" />This task changed while you were editing.</div><p className="mt-1.5 text-xs leading-5 text-rose-700">Your draft is preserved. PostgreSQL rejected the stale write instead of overwriting the newer version.</p></div><div className="space-y-3 p-4">{conflictFields.filter(field => mine[field] !== latest[field] || latest[field] !== base[field]).map(field => <div key={field} className="rounded-xl border border-black/8 bg-white p-3"><div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-bold text-zinc-700">{getFieldLabel(field)}</span>{sameFieldConflicts.includes(field) ? <span className="rounded-full bg-rose-100 px-2 py-1 text-[10px] font-bold text-rose-700">Same-field conflict</span> : <span className="text-[10px] font-semibold text-zinc-400">Non-overlapping</span>}</div><div className="grid gap-2 sm:grid-cols-2"><ConflictValue title="Your version" value={formatConflictValue(field, mine[field])} active={choices[field] === "mine" || (!sameFieldConflicts.includes(field) && mine[field] !== base[field])} onClick={() => onChoice(field, "mine")} /><ConflictValue title="Latest version" value={formatConflictValue(field, latest[field])} active={choices[field] === "latest" || (!sameFieldConflicts.includes(field) && latest[field] !== base[field])} onClick={() => onChoice(field, "latest")} /></div></div>)}</div><div className="grid gap-2 border-t border-rose-200 p-4 sm:grid-cols-3"><button disabled={saving} className="btn-secondary" onClick={onKeepLatest}>Keep Latest</button><button disabled={saving} className="btn-secondary" onClick={onKeepMine}>Keep Mine</button><button disabled={saving || sameFieldConflicts.some(field => !choices[field])} className="btn-primary" onClick={onMerge}><GitMerge className="size-4" />Merge Changes</button></div></section>;
}

function ConflictValue({ title, value, active, onClick }: { title: string; value: string; active: boolean; onClick: () => void }) { return <button onClick={onClick} className={cn("rounded-lg border p-3 text-left transition", active ? "border-zinc-950 bg-zinc-950 text-white" : "border-black/8 bg-zinc-50 text-zinc-600 hover:border-black/15") }><div className={cn("text-[10px] font-bold uppercase tracking-[.1em]", active ? "text-zinc-300" : "text-zinc-400")}>{title}</div><div className="mt-1.5 line-clamp-3 text-xs leading-5">{value}</div></button>; }

function Comments({ comments, comment, setComment, onSubmit, busy }: { comments: Comment[]; comment: string; setComment: (value: string) => void; onSubmit: () => Promise<void>; busy: boolean }) {
  return <section className="mt-8"><div className="mb-3 flex items-center justify-between"><div className="text-[11px] font-bold uppercase tracking-[.18em] text-zinc-400">Comments <span className="normal-case tracking-normal">· {comments.length}</span></div></div><div className="space-y-4">{comments.map(item => <div key={item.id} className="flex gap-3"><Avatar profile={item.author} size="sm" /><div className="min-w-0 flex-1 rounded-2xl bg-zinc-50 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold">{item.author?.full_name ?? "Teammate"}</span><span className="text-[10px] text-zinc-400">{formatRelative(item.created_at)}</span></div><div className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-600">{item.body}</div></div></div>)}{!comments.length && <div className="rounded-xl border border-dashed border-black/10 p-4 text-xs text-zinc-400">No comments yet. Start the conversation.</div>}</div><div className="mt-4 grid gap-2 sm:flex"><textarea className="input min-h-20 min-w-0 flex-1 resize-none" value={comment} onChange={e => setComment(e.target.value)} placeholder="Add context, a decision, or a question…" /><button className="btn-primary w-full sm:w-auto" onClick={onSubmit} disabled={busy || !comment.trim()}><Send className="size-4" />{busy ? "" : "Send"}</button></div></section>;
}

function Attachments({ attachments, onUpload, uploadBusy, onOpen }: { attachments: Attachment[]; onUpload: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>; uploadBusy: boolean; onOpen: (attachment: Attachment) => Promise<void> }) { return <section className="mt-8"><div className="mb-3 flex items-center justify-between"><div className="text-[11px] font-bold uppercase tracking-[.18em] text-zinc-400">Attachments <span className="normal-case tracking-normal">· {attachments.length}</span></div><label className="btn-secondary cursor-pointer px-3 py-2 text-xs"><Paperclip className="size-3.5" />{uploadBusy ? "Uploading…" : "Attach"}<input type="file" className="hidden" onChange={onUpload} disabled={uploadBusy} /></label></div><div className="space-y-2">{attachments.map(item => <button key={item.id} onClick={() => onOpen(item)} className="flex w-full items-center gap-3 rounded-xl border border-black/8 p-3 text-left hover:bg-zinc-50"><div className="grid size-9 place-items-center rounded-lg bg-zinc-100"><FileText className="size-4 text-zinc-500" /></div><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{item.file_name}</div><div className="mt-0.5 text-[11px] text-zinc-400">{formatBytes(item.file_size)}</div></div><span className="text-xs font-semibold text-zinc-400">Open</span></button>)}{!attachments.length && <div className="rounded-xl border border-dashed border-black/10 p-4 text-xs text-zinc-400">No files attached yet.</div>}</div></section>; }

function Meta({ label, children }: { label: string; children: React.ReactNode }) { return <div className="flex min-w-0 items-center gap-2 rounded-xl bg-white px-3 py-2.5"><span className="text-[10px] font-bold uppercase tracking-[.1em] text-zinc-400">{label}</span><div className="ml-auto flex min-w-0 items-center gap-2 text-xs font-semibold text-zinc-700">{children}</div></div>; }
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-[.12em] text-zinc-400">{label}</span>{children}</label>; }
function Select({ value, onChange, options }: { value: string; onChange: (value: string) => void; options: readonly (readonly [string, string])[] }) { return <div className="relative"><select className="input appearance-none pr-8" value={value} onChange={e => onChange(e.target.value)}>{options.map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-3.5 size-4 text-zinc-400" /></div>; }
function EmptyState({ title, description }: { title: string; description: string }) { return <div className="grid place-items-center rounded-2xl border border-dashed border-black/10 bg-white p-12 text-center"><div className="grid size-11 place-items-center rounded-2xl bg-zinc-100"><LayoutList className="size-5 text-zinc-500" /></div><div className="mt-4 text-sm font-semibold">{title}</div><div className="mt-1 text-xs text-zinc-400">{description}</div></div>; }
function enrichTask(task: Task, members: Profile[]): Task { return { ...task, assignee: task.assignee_id ? members.find(member => member.id === task.assignee_id) ?? null : null, updatedBy: members.find(member => member.id === task.updated_by) ?? null }; }
function upsertById<T extends { id: string }>(items: T[], item: T) { const found = items.some(existing => existing.id === item.id); return found ? items.map(existing => existing.id === item.id ? item : existing) : [...items, item]; }
function saveStateLabel(state: string, dirty: boolean) { if (state === "saving") return "Saving…"; if (state === "conflict") return "Conflict needs a decision"; if (state === "error") return "Save failed"; if (dirty) return "Unsaved changes"; return "All changes saved"; }
function formatConflictValue(field: keyof TaskDraft, value: unknown) { if (field === "deadline") return value ? formatDate(String(value)) : "No deadline"; if (field === "assignee_id") return value ? String(value).slice(0, 8) : "Unassigned"; return String(value ?? "—"); }
function formatBytes(bytes: number) { if (bytes < 1024) return `${bytes} B`; if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`; return `${(bytes / (1024*1024)).toFixed(1)} MB`; }
function humanizeActivity(activity: Activity) { const actionMap: Record<string,string> = { "task.created":"created a task", "task.updated":"updated a task", "task.completed":"completed a task", "task.deleted":"deleted a task", "comment.created":"commented", "attachment.created":"uploaded a file", "attachment.deleted":"removed a file", "project.created":"created this project", "project.updated":"updated this project" }; return actionMap[activity.action] ?? activity.action.replaceAll(".", " "); }

type PresencePayload = { userId: string; name: string; taskId?: string | null; activity?: "viewing" | "editing" | "idle" };
type PresenceUser = { userId: string; name: string; taskId: string | null; activity: "viewing" | "editing" | "idle" };
