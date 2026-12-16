import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { AuthProvider } from "@/app/providers/auth-provider";
import { createAppQueryClient } from "@/app/providers/query-client";
import { ThemeProvider } from "@/app/providers/theme-provider";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { PlainApiClient, User } from "@/lib/contracts";
import type { ThemePreference } from "@/lib/schemas/theme";

export interface AppProvidersProps {
  children: ReactNode;
  client?: PlainApiClient;
  queryClient?: QueryClient;
  initialUser?: User | null;
  initialTheme?: ThemePreference;
}

export function AppProviders({
  children,
  client,
  queryClient,
  initialUser,
  initialTheme,
}: AppProvidersProps) {
  const [defaultQueryClient] = useState<QueryClient>(() => queryClient ?? createAppQueryClient());

  return (
    <QueryClientProvider client={defaultQueryClient}>
      <ThemeProvider initialPreference={initialTheme}>
        <AuthProvider client={client} initialUser={initialUser}>
          <TooltipProvider delay={300}>
            <Toaster>{children}</Toaster>
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
