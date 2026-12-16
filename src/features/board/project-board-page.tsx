import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router";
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
import { queryKeys } from "@/lib/api/query-keys";
import type { Project } from "@/lib/contracts";
import { PlainApiError } from "@/lib/schemas/api-error";

function ProjectBoardContent({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const tasksQuery = useProjectTasksQuery(project.id);
  const isProjectNotFoundError =
    tasksQuery.isError &&
    tasksQuery.error instanceof PlainApiError &&
    tasksQuery.error.status === 404;

  useEffect(() => {
    if (isProjectNotFoundError) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
    }
  }, [isProjectNotFoundError, queryClient]);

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

  if (projectsQuery.isError) {
    const message =
      projectsQuery.error instanceof PlainApiError
        ? projectsQuery.error.message
        : "Gagal memuat daftar proyek. Coba lagi.";
    return (
      <Alert variant="destructive">
        <AlertDescription>{message}</AlertDescription>
      </Alert>
    );
  }

  const projects = projectsQuery.data?.projects ?? [];
  const project = projects.find((item) => item.id === projectId);
  if (!project) {
    const firstProject = projects[0];
    return (
      <Navigate
        to={firstProject ? `/projects/${firstProject.id}` : "/projects"}
        replace
      />
    );
  }

  return <ProjectBoardContent key={project.id} project={project} />;
}
