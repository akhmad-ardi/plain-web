import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getAdjacentStatus } from "@/features/board/board-utils";
import { PriorityBadge } from "@/features/board/priority-badge";
import type { Task } from "@/lib/contracts";

export interface TaskCardProps {
  task: Task;
  onCyclePriority: (task: Task) => void;
  onMoveDirection: (task: Task, direction: "left" | "right") => void;
  onDelete: (taskId: string) => void;
  isDragging?: boolean;
  disabled?: boolean;
}

export function TaskCard({
  task,
  onCyclePriority,
  onMoveDirection,
  onDelete,
  isDragging = false,
  disabled = false,
}: TaskCardProps) {
  const isDone = task.status === "done";
  const canMoveLeft = getAdjacentStatus(task.status, "left") !== null;
  const canMoveRight = getAdjacentStatus(task.status, "right") !== null;

  return (
    <article
      data-slot="task-card"
      className={cn(
        "flex flex-col gap-2.5 rounded-card border border-line bg-surface px-3.5 py-3 shadow-card",
        isDragging && "opacity-40",
      )}
    >
      <p
        className={cn(
          "text-[15px] leading-[1.5] break-words",
          isDone ? "text-muted line-through" : "text-ink",
        )}
      >
        {task.title}
      </p>

      <div
        className="flex items-center justify-between gap-2"
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.stopPropagation();
          }
        }}
      >
        <PriorityBadge
          priority={task.priority}
          onCycle={() => onCyclePriority(task)}
          disabled={disabled}
        />

        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="icon"
                  size="icon"
                  disabled={!canMoveLeft || disabled}
                  aria-label={`Pindah "${task.title}" ke kolom sebelumnya`}
                  onClick={() => onMoveDirection(task, "left")}
                />
              }
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>Pindah ke kolom sebelumnya</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="icon"
                  size="icon"
                  disabled={!canMoveRight || disabled}
                  aria-label={`Pindah "${task.title}" ke kolom berikutnya`}
                  onClick={() => onMoveDirection(task, "right")}
                />
              }
            >
              <ArrowRight className="size-4" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>Pindah ke kolom berikutnya</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="icon"
                  size="icon"
                  disabled={disabled}
                  aria-label={`Hapus tugas "${task.title}"`}
                  onClick={() => onDelete(task.id)}
                />
              }
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>Hapus tugas</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </article>
  );
}
