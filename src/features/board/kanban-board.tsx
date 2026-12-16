import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { X } from "lucide-react";
import { useState } from "react";
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-manager";
import {
  BOARD_COLUMNS,
  PRIORITY_META,
  getAdjacentStatus,
  getAppendNeighbors,
  groupTasksByColumn,
} from "@/features/board/board-utils";
import { BoardColumn } from "@/features/board/board-column";
import { findDropColumnStatus, resolveDropTarget } from "@/features/board/dnd-utils";
import { TaskCard } from "@/features/board/task-card";
import {
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useMoveTaskMutation,
  useUpdateTaskMutation,
} from "@/features/board/use-tasks";
import type { CreateTaskInput, Task, TaskStatus } from "@/lib/contracts";
import { MoveTaskInputSchema } from "@/lib/schemas/task";

export interface KanbanBoardProps {
  projectId: string;
  allTasks: readonly Task[];
  visibleTasks: readonly Task[];
}

const NOOP = () => {};

export function KanbanBoard({ projectId, allTasks, visibleTasks }: KanbanBoardProps) {
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [overColumnStatus, setOverColumnStatus] = useState<TaskStatus | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const createTaskMutation = useCreateTaskMutation(projectId);
  const updateTaskMutation = useUpdateTaskMutation(projectId);
  const moveTaskMutation = useMoveTaskMutation(projectId, {
    onErrorMessage: (message) => {
      setMoveError(message);
    },
  });
  const deleteTaskMutation = useDeleteTaskMutation(projectId);

  const visibleByColumn = groupTasksByColumn(visibleTasks);
  const allByColumn = groupTasksByColumn(allTasks);
  const activeTask = activeTaskId
    ? allTasks.find((task) => task.id === activeTaskId) ?? null
    : null;

  const handleCreateTask = async (input: CreateTaskInput) => {
    await createTaskMutation.mutateAsync(input);
    toast.add({ title: "Tugas ditambahkan", type: "success" });
  };

  const handleCyclePriority = (task: Task) => {
    const nextPriority = PRIORITY_META[task.priority].next;
    updateTaskMutation.mutate({
      taskId: task.id,
      input: { priority: nextPriority },
    });
  };

  const executeMove = (taskId: string, rawInput: unknown) => {
    const parsed = MoveTaskInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      setMoveError(parsed.error.issues[0]?.message ?? "Tugas gagal dipindah. Coba lagi.");
      return;
    }

    if (parsed.data.after_id === taskId || parsed.data.before_id === taskId) {
      setMoveError("Posisi tujuan tidak valid");
      return;
    }

    setMoveError(null);
    moveTaskMutation.mutate({
      taskId,
      input: parsed.data,
    });
  };

  const handleMoveDirection = (task: Task, direction: "left" | "right") => {
    const targetStatus = getAdjacentStatus(task.status, direction);
    if (!targetStatus) {
      return;
    }

    const neighbors = getAppendNeighbors(allByColumn[targetStatus]);
    executeMove(task.id, {
      status: targetStatus,
      after_id: neighbors.after_id,
      before_id: neighbors.before_id,
    });
  };

  const handleDeleteTask = (taskId: string) => {
    deleteTaskMutation.mutate(taskId, {
      onSuccess: () => {
        toast.add({ title: "Tugas dihapus", type: "info" });
      },
    });
  };

  const handleDragStart = (event: DragStartEvent) => {
    const taskId = String(event.active.id);
    setActiveTaskId(taskId);
    setOverColumnStatus(findDropColumnStatus(taskId, allTasks));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const overId = event.over ? String(event.over.id) : null;
    setOverColumnStatus(findDropColumnStatus(overId, allTasks));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id);
    const overId = event.over ? String(event.over.id) : null;

    setActiveTaskId(null);
    setOverColumnStatus(null);

    if (!overId) {
      return;
    }

    const movePayload = resolveDropTarget(activeId, overId, allTasks);
    if (!movePayload) {
      return;
    }

    executeMove(activeId, movePayload);
  };

  const handleDragCancel = () => {
    setActiveTaskId(null);
    setOverColumnStatus(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {moveError ? (
        <Alert variant="destructive">
          <AlertDescription>{moveError}</AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="icon"
              size="icon-sm"
              aria-label="Tutup pesan galat"
              onClick={() => setMoveError(null)}
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          </AlertAction>
        </Alert>
      ) : null}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {BOARD_COLUMNS.map((column) => (
            <BoardColumn
              key={column.status}
              status={column.status}
              title={column.title}
              tasks={visibleByColumn[column.status]}
              isDropTarget={
                activeTaskId !== null && overColumnStatus === column.status
              }
              onCreateTask={handleCreateTask}
              onCyclePriority={handleCyclePriority}
              onMoveDirection={handleMoveDirection}
              onDeleteTask={handleDeleteTask}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTask ? (
            <div className="cursor-grabbing opacity-95">
              <TaskCard
                task={activeTask}
                onCyclePriority={NOOP}
                onMoveDirection={NOOP}
                onDelete={NOOP}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
