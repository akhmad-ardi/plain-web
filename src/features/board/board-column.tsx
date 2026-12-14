import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { cn } from "cn";
import { AddTaskInline } from "@/features/board/add-task-inline";
import { getColumnDroppableId } from "@/features/board/dnd-utils";
import { SortableTaskCard } from "@/features/board/sortable-task-card";
import type { CreateTaskInput, Task, TaskStatus } from "@/lib/contracts";

export interface BoardColumnProps {
  status: TaskStatus;
  title: string;
  tasks: readonly Task[];
  isDropTarget?: boolean;
  onCreateTask: (input: CreateTaskInput) => Promise<void>;
  onCyclePriority: (task: Task) => void;
  onMoveDirection: (task: Task, direction: "left" | "right") => void;
  onDeleteTask: (taskId: string) => void;
}

export function BoardColumn({
  status,
  title,
  tasks,
  isDropTarget = false,
  onCreateTask,
  onCyclePriority,
  onMoveDirection,
  onDeleteTask,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: getColumnDroppableId(status),
  });

  const taskIds = tasks.map((task) => task.id);
  const highlighted = isDropTarget || isOver;

  return (
    <section
      ref={setNodeRef}
      aria-label={title}
      data-column-status={status}
      className={cn(
        "flex flex-col gap-2.5 rounded-col p-3 transition-colors duration-150",
        highlighted && "bg-line",
      )}
    >
      <header className="flex items-center justify-between px-1 py-1">
        <h2 className="text-[14px] leading-[1.4] font-semibold text-muted">{title}</h2>
        <span className="text-[13px] leading-[1.4] font-normal text-muted tabular-nums">
          {tasks.length}
        </span>
      </header>

      <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
        {tasks.length === 0 ? (
          <p className="px-1 py-2 text-[14px] leading-[1.4] text-muted">Belum ada tugas.</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                onCyclePriority={onCyclePriority}
                onMoveDirection={onMoveDirection}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        )}
      </SortableContext>

      <AddTaskInline status={status} columnTitle={title} onCreate={onCreateTask} />
    </section>
  );
}
