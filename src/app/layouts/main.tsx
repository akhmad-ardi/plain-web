import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/app/providers/auth-context";
import { SessionBootstrapFallback } from "@/app/routes/session-bootstrap-fallback";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ProjectNavigation } from "@/features/projects/project-navigation";

export function MainLayout() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <SessionBootstrapFallback />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <SidebarProvider>
      <ProjectNavigation />
      <SidebarInset>
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  );
}
