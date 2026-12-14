import { useState } from "react";
import { useParams } from "react-router";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  calculateProjectProgress,
  filterTasksByQuery,
} from "@/features/board/board-utils";
import { KanbanBoard } from "@/features/board/kanban-board";
import { ProjectHeader } from "@/features/board/project-header";
import { useProjectTasksQuery } from "@/features/board/use-tasks";
import { useProjectsQuery } from "@/features/projects/use-projects";
import type { Project } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";

function ProjectBoardContent({ project }: { project: Project }) {
  const [searchQuery, setSearchQuery] = useState("");
  const tasksQuery = useProjectTasksQuery(project.id);

  const tasks = tasksQuery.data?.tasks ?? [];
  const progress = calculateProjectProgress(tasks);
  const filteredTasks = filterTasksByQuery(tasks, searchQuery);
  const hasActiveSearch = searchQuery.trim().length > 0;

  return (
    <section className="flex flex-col gap-6">
      <ProjectHeader
        projectName={project.name}
        totalCount={progress.total}
        doneCount={progress.done}
        progressPercent={progress.percentage}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      {tasksQuery.isPending ? (
        <div className="grid gap-5 md:grid-cols-3" aria-busy="true" aria-label="Memuat papan tugas">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : tasksQuery.isError ? (
        <Alert variant="destructive">
          <AlertDescription>
            {tasksQuery.error instanceof PlainApiError
              ? tasksQuery.error.message
              : "Gagal memuat daftar tugas. Coba lagi."}
          </AlertDescription>
        </Alert>
      ) : hasActiveSearch && filteredTasks.length === 0 ? (
        <p className="py-6 text-[14px] text-muted">Tidak ada yang cocok.</p>
      ) : (
        <KanbanBoard
          projectId={project.id}
          allTasks={tasks}
          visibleTasks={filteredTasks}
        />
      )}
    </section>
  );
}

export function ProjectBoardPage() {
  const { projectId } = useParams();
  const projectsQuery = useProjectsQuery();

  if (projectsQuery.isPending) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat proyek">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-44" />
      </div>
    );
  }

  const project = projectsQuery.data?.projects.find((item) => item.id === projectId);
  if (!project) {
    return <p className="text-[15px] text-muted">Proyek tidak ditemukan.</p>;
  }

  return <ProjectBoardContent key={project.id} project={project} />;
}
