import { Navigate, Route, Routes } from "react-router";
import { AuthLayout } from "@/app/layouts/auth";
import { MainLayout } from "@/app/layouts/main";
import { RootRedirect } from "@/app/routes/root-redirect";
import { LoginPage } from "@/features/auth/login-page";
import { RegisterPage } from "@/features/auth/register-page";
import { ProjectBoardPage } from "@/features/board/project-board-page";

function EmptyProjectsPlaceholder() {
  return (
    <section className="flex min-h-[240px] items-center justify-center">
      <p className="text-[15px] text-muted">Belum ada proyek.</p>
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
        <Route path="/projects/:projectId" element={<ProjectBoardPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
