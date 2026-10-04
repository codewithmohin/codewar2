import type { Priority, TaskStatus } from "@/lib/types";

const statusValues = new Set<TaskStatus>(["todo", "in_progress", "review", "done"]);
const priorityValues = new Set<Priority>(["low", "medium", "high", "urgent"]);

export const taskFields = ["title", "description", "status", "priority", "assignee_id", "deadline"] as const;

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateTaskDraft(input: unknown) {
  if (!isObject(input)) return { ok: false as const, error: "Invalid JSON body." };

  const title = input.title;
  const description = input.description;
  const status = input.status;
  const priority = input.priority;
  const assigneeId = input.assignee_id;
  const deadline = input.deadline;

  if (typeof title !== "string" || title.trim().length < 1 || title.trim().length > 180) {
    return { ok: false as const, error: "Title must be 1–180 characters." };
  }
  if (typeof description !== "string" || description.length > 5000) {
    return { ok: false as const, error: "Description must be 5,000 characters or fewer." };
  }
  if (typeof status !== "string" || !statusValues.has(status as TaskStatus)) {
    return { ok: false as const, error: "Invalid status." };
  }
  if (typeof priority !== "string" || !priorityValues.has(priority as Priority)) {
    return { ok: false as const, error: "Invalid priority." };
  }
  if (assigneeId !== null && assigneeId !== undefined && typeof assigneeId !== "string") {
    return { ok: false as const, error: "Invalid assignee." };
  }
  if (deadline !== null && deadline !== undefined) {
    if (typeof deadline !== "string" || Number.isNaN(new Date(deadline).getTime())) {
      return { ok: false as const, error: "Invalid deadline." };
    }
  }

  return {
    ok: true as const,
    value: {
      title: title.trim(),
      description,
      status: status as TaskStatus,
      priority: priority as Priority,
      assignee_id: (assigneeId ?? null) as string | null,
      deadline: (deadline ?? null) as string | null,
    },
  };
}

export function parseExpectedVersion(input: Record<string, unknown>) {
  const value = input.expectedVersion;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    return { ok: false as const, error: "expectedVersion must be a positive integer." };
  }
  return { ok: true as const, value };
}
