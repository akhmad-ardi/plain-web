import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/app/providers/auth-context";

export function MainLayout() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="mx-auto min-h-screen max-w-[1280px] bg-bg text-ink">
      <Outlet />
    </div>
  );
}
