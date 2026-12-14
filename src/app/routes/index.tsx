import { BrowserRouter } from "react-router";
import { AppProviders } from "@/app/providers/app-providers";
import { AppRoutes } from "@/app/routes/app-routes";

export function Router() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
}
