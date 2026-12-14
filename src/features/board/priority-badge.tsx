import { cn } from "cn";
import { PRIORITY_META } from "@/features/board/board-utils";
import type { TaskPriority } from "@/lib/contracts";

export interface PriorityBadgeProps {
  priority: TaskPriority;
  onCycle: () => void;
  disabled?: boolean;
}

export function PriorityBadge({ priority, onCycle, disabled = false }: PriorityBadgeProps) {
  const meta = PRIORITY_META[priority];
  const nextMeta = PRIORITY_META[meta.next];

  return (
    <button
      type="button"
      onClick={onCycle}
      disabled={disabled}
      aria-label={`Prioritas ${meta.label}. Klik untuk ubah ke ${nextMeta.label}`}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-btn-sm px-1 py-0.5 text-[13px] leading-[1.4] text-muted transition-colors hover:bg-line hover:text-ink disabled:pointer-events-none disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", meta.dotClass)}
      />
      <span>{meta.label}</span>
    </button>
  );
}
