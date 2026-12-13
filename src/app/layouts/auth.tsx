import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/app/providers/auth-context";

export function AuthLayout() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-5 py-8 text-ink">
      <Outlet />
    </main>
  );
}
