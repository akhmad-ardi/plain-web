import { Navigate, Outlet } from "react-router";
import { useAuth } from "@/app/providers/auth-context";
import { SessionBootstrapFallback } from "@/app/routes/session-bootstrap-fallback";
import { ThemeToggleButton } from "@/components/theme-toggle-button";

export function AuthLayout() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) {
    return <SessionBootstrapFallback />;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-bg px-5 py-8 text-ink">
      <div className="fixed top-5 right-5 md:top-7 md:right-7">
        <ThemeToggleButton />
      </div>
      <Outlet />
    </main>
  );
}
