import type { MoveTaskInput, Task, TaskStatus } from "@/lib/contracts";
import { calculateMovePosition, rebalanceColumnTasks } from "@/lib/position";

export const COLUMN_DROPPABLE_PREFIX = "column:";

export function getColumnDroppableId(status: TaskStatus): string {
  return `${COLUMN_DROPPABLE_PREFIX}${status}`;
}

export function parseColumnDroppableId(id: string): TaskStatus | null {
  if (!id.startsWith(COLUMN_DROPPABLE_PREFIX)) {
    return null;
  }
  const value = id.slice(COLUMN_DROPPABLE_PREFIX.length);
  if (value === "todo" || value === "doing" || value === "done") {
    return value;
  }
  return null;
}

export function findDropColumnStatus(
  overId: string | null,
  allTasks: readonly Task[],
): TaskStatus | null {
  if (!overId) {
    return null;
  }
  const columnStatus = parseColumnDroppableId(overId);
  if (columnStatus) {
    return columnStatus;
  }
  const overTask = allTasks.find((task) => task.id === overId);
  return overTask ? overTask.status : null;
}

export function resolveDropTarget(
  activeTaskId: string,
  overId: string,
  allTasks: readonly Task[],
): MoveTaskInput | null {
  if (activeTaskId === overId) {
    return null;
  }

  const activeTask = allTasks.find((task) => task.id === activeTaskId);
  if (!activeTask) {
    return null;
  }

  const columnDropStatus = parseColumnDroppableId(overId);
  if (columnDropStatus) {
    const peers = allTasks
      .filter((task) => task.status === columnDropStatus && task.id !== activeTaskId)
      .sort((a, b) => a.position - b.position);

    if (activeTask.status === columnDropStatus) {
      const sameColumnSorted = allTasks
        .filter((task) => task.status === columnDropStatus)
        .sort((a, b) => a.position - b.position);
      const isAlreadyLast = sameColumnSorted[sameColumnSorted.length - 1]?.id === activeTaskId;
      if (isAlreadyLast) {
        return null;
      }
    }

    const lastPeer = peers[peers.length - 1];
    return {
      status: columnDropStatus,
      after_id: lastPeer ? lastPeer.id : null,
      before_id: null,
    };
  }

  const overTask = allTasks.find((task) => task.id === overId);
  if (!overTask) {
    return null;
  }

  const targetStatus = overTask.status;
  const peers = allTasks
    .filter((task) => task.status === targetStatus && task.id !== activeTaskId)
    .sort((a, b) => a.position - b.position);

  const overPeerIndex = peers.findIndex((task) => task.id === overTask.id);
  if (overPeerIndex === -1) {
    return null;
  }

  if (activeTask.status === targetStatus) {
    const currentSorted = allTasks
      .filter((task) => task.status === targetStatus)
      .sort((a, b) => a.position - b.position);
    const oldIndex = currentSorted.findIndex((task) => task.id === activeTaskId);
    const overIndex = currentSorted.findIndex((task) => task.id === overTask.id);

    if (oldIndex < overIndex) {
      const nextPeer = peers[overPeerIndex + 1];
      return {
        status: targetStatus,
        after_id: overTask.id,
        before_id: nextPeer ? nextPeer.id : null,
      };
    }
  }

  const prevPeer = peers[overPeerIndex - 1];
  return {
    status: targetStatus,
    after_id: prevPeer ? prevPeer.id : null,
    before_id: overTask.id,
  };
}

export function applyOptimisticMove(
  tasks: readonly Task[],
  taskId: string,
  input: MoveTaskInput,
): Task[] {
  const existing = tasks.find((task) => task.id === taskId);
  if (!existing) {
    return [...tasks];
  }

  const peers = tasks
    .filter((task) => task.status === input.status && task.id !== taskId)
    .sort((a, b) => a.position - b.position);

  const afterTask = input.after_id ? peers.find((task) => task.id === input.after_id) : null;
  const beforeTask = input.before_id ? peers.find((task) => task.id === input.before_id) : null;

  const { position, needsRebalance } = calculateMovePosition(
    afterTask ? afterTask.position : null,
    beforeTask ? beforeTask.position : null,
  );

  const movedTask: Task = {
    ...existing,
    status: input.status,
    position,
  };

  if (!needsRebalance) {
    return tasks.map((task) => (task.id === taskId ? movedTask : task));
  }

  const orderedColumn = [...peers, movedTask].sort((a, b) => a.position - b.position);
  const rebalanced = rebalanceColumnTasks(orderedColumn);
  const rebalancedMap = new Map(rebalanced.map((task) => [task.id, task]));

  return tasks.map((task) => rebalancedMap.get(task.id) ?? task);
}
