import { Navigate, Route, Routes, useParams } from "react-router";
import { AuthLayout } from "@/app/layouts/auth";
import { MainLayout } from "@/app/layouts/main";
import { RootRedirect } from "@/app/routes/root-redirect";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginPage } from "@/features/auth/login-page";
import { RegisterPage } from "@/features/auth/register-page";
import { useProjectsQuery } from "@/features/projects/use-projects";

function EmptyProjectsPlaceholder() {
  return (
    <section className="flex min-h-[240px] items-center justify-center">
      <p className="text-[15px] text-muted">Belum ada proyek.</p>
    </section>
  );
}

function ProjectBoardPlaceholder() {
  const { projectId } = useParams();
  const projectsQuery = useProjectsQuery();

  if (projectsQuery.isPending) {
    return (
      <div aria-busy="true" aria-label="Memuat proyek">
        <Skeleton className="h-8 w-56" />
      </div>
    );
  }

  const project = projectsQuery.data?.projects.find((item) => item.id === projectId);
  if (!project) {
    return <p className="text-[15px] text-muted">Proyek tidak ditemukan.</p>;
  }

  return (
    <section>
      <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
        {project.name}
      </h1>
    </section>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/projects" element={<EmptyProjectsPlaceholder />} />
        <Route path="/projects/:projectId" element={<ProjectBoardPlaceholder />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
