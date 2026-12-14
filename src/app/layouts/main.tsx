import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/app/providers/auth-context";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { ProjectNavigation } from "@/features/projects/project-navigation";

export function MainLayout() {
  const { isAuthenticated } = useAuth();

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
