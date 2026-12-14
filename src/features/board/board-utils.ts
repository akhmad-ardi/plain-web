import type { Task, TaskPriority, TaskStatus } from "@/lib/contracts";

export interface BoardColumnMeta {
  status: TaskStatus;
  title: string;
}

export const BOARD_COLUMNS: readonly BoardColumnMeta[] = [
  { status: "todo", title: "Akan dikerjakan" },
  { status: "doing", title: "Sedang berjalan" },
  { status: "done", title: "Selesai" },
];

export interface PriorityMeta {
  label: string;
  dotClass: string;
  next: TaskPriority;
}

export const PRIORITY_META: Record<TaskPriority, PriorityMeta> = {
  low: { label: "Rendah", dotClass: "bg-pri-low", next: "medium" },
  medium: { label: "Sedang", dotClass: "bg-pri-medium", next: "high" },
  high: { label: "Tinggi", dotClass: "bg-pri-high", next: "low" },
};

export interface ProjectProgressSummary {
  total: number;
  done: number;
  percentage: number;
}

export function calculateProjectProgress(tasks: readonly Task[]): ProjectProgressSummary {
  const total = tasks.length;
  if (total === 0) {
    return { total: 0, done: 0, percentage: 0 };
  }

  let done = 0;
  for (const task of tasks) {
    if (task.status === "done") {
      done += 1;
    }
  }

  return {
    total,
    done,
    percentage: Math.round((done / total) * 100),
  };
}

export function filterTasksByQuery(tasks: readonly Task[], query: string): Task[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...tasks];
  }

  return tasks.filter((task) => task.title.toLowerCase().includes(normalized));
}

export function getAdjacentStatus(
  status: TaskStatus,
  direction: "left" | "right",
): TaskStatus | null {
  if (direction === "left") {
    if (status === "doing") return "todo";
    if (status === "done") return "doing";
    return null;
  }

  if (status === "todo") return "doing";
  if (status === "doing") return "done";
  return null;
}

export function groupTasksByColumn(tasks: readonly Task[]): Record<TaskStatus, Task[]> {
  const grouped: Record<TaskStatus, Task[]> = {
    todo: [],
    doing: [],
    done: [],
  };

  for (const task of tasks) {
    grouped[task.status].push(task);
  }

  grouped.todo.sort((a, b) => a.position - b.position);
  grouped.doing.sort((a, b) => a.position - b.position);
  grouped.done.sort((a, b) => a.position - b.position);

  return grouped;
}

export function getAppendNeighbors(targetColumnTasks: readonly Task[]): {
  after_id: string | null;
  before_id: string | null;
} {
  const lastTask = targetColumnTasks[targetColumnTasks.length - 1];
  return {
    after_id: lastTask ? lastTask.id : null,
    before_id: null,
  };
}
