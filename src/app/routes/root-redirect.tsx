import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router";
import { useAuth } from "@/app/providers/auth-context";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { queryKeys } from "@/lib/api/query-keys";
import { PlainApiError } from "@/lib/schemas/api-error";

export function RootRedirect() {
  const { client, isAuthenticated } = useAuth();

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects,
    queryFn: () => client.listProjects(),
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (projectsQuery.isPending) {
    return (
      <div className="mx-auto max-w-[1280px] p-7" aria-busy="true" aria-label="Memuat proyek">
        <Skeleton className="mb-4 h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
    );
  }

  if (projectsQuery.isError) {
    const message =
      projectsQuery.error instanceof PlainApiError
        ? projectsQuery.error.message
        : "Gagal memuat daftar proyek. Coba lagi.";
    return (
      <div className="mx-auto max-w-md p-7">
        <Alert variant="destructive">
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const firstProject = projectsQuery.data.projects[0];
  if (firstProject) {
    return <Navigate to={`/projects/${firstProject.id}`} replace />;
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[1280px] items-center justify-center p-7">
      <p className="text-[15px] text-muted">Belum ada proyek.</p>
    </main>
  );
}
