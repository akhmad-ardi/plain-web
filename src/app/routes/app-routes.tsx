import { Navigate, Route, Routes, useParams } from "react-router";
import { AuthLayout } from "@/app/layouts/auth";
import { MainLayout } from "@/app/layouts/main";
import { RootRedirect } from "@/app/routes/root-redirect";

function LoginPlaceholder() {
  return (
    <section className="w-full max-w-sm">
      <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
        Masuk ke Plain
      </h1>
    </section>
  );
}

function RegisterPlaceholder() {
  return (
    <section className="w-full max-w-sm">
      <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
        Buat akun Plain
      </h1>
    </section>
  );
}

function ProjectBoardPlaceholder() {
  const { projectId } = useParams();
  return (
    <section className="px-5 py-6 md:px-8 md:py-7">
      <h1 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-ink">
        Proyek {projectId}
      </h1>
    </section>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPlaceholder />} />
        <Route path="/register" element={<RegisterPlaceholder />} />
      </Route>

      <Route element={<MainLayout />}>
        <Route path="/projects/:projectId" element={<ProjectBoardPlaceholder />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
