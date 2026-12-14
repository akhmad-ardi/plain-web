import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { CSSProperties } from "react";
import { TaskCard, type TaskCardProps } from "@/features/board/task-card";

export type SortableTaskCardProps = Omit<TaskCardProps, "isDragging">;

export function SortableTaskCard(props: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.task.id });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="cursor-grab rounded-card active:cursor-grabbing"
    >
      <TaskCard {...props} isDragging={isDragging} />
    </div>
  );
}
