import { Search, X } from "lucide-react";
import type { KeyboardEvent } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface ProjectHeaderProps {
  projectName: string;
  totalCount: number;
  doneCount: number;
  progressPercent: number;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export function ProjectHeader({
  projectName,
  totalCount,
  doneCount,
  progressPercent,
  searchQuery,
  onSearchChange,
}: ProjectHeaderProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape" && searchQuery.length > 0) {
      event.preventDefault();
      onSearchChange("");
    }
  };

  return (
    <header className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-col gap-2.5">
        <h1 className="truncate text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
          {projectName}
        </h1>
        <Progress value={progressPercent} aria-label="Progres proyek">
          <span className="text-[13px] leading-[1.4] text-muted tabular-nums">
            {doneCount} dari {totalCount} tugas selesai
          </span>
        </Progress>
      </div>

      <InputGroup className="w-full md:w-[220px] md:shrink-0">
        <InputGroupAddon align="inline-start">
          <Search className="size-4" aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Cari tugas"
          aria-label="Cari tugas"
        />
        {searchQuery.length > 0 ? (
          <InputGroupAddon align="inline-end">
            <Tooltip>
              <TooltipTrigger
                render={
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Hapus pencarian"
                    onClick={() => onSearchChange("")}
                  />
                }
              >
                <X className="size-3.5" aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>Hapus pencarian</TooltipContent>
            </Tooltip>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
    </header>
  );
}
