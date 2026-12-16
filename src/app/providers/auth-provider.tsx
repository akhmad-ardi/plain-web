import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "@/app/providers/auth-context";
import { apiClient } from "@/lib/api/client";
import { HttpPlainApiClient } from "@/lib/api/http-client";
import type {
  LoginInput,
  PlainApiClient,
  RegisterInput,
  User,
} from "@/lib/contracts";
import { MockPlainApiClient } from "@/lib/mock/mock-client";

function resolveInitialUser(client: PlainApiClient, initialUser?: User | null): User | null {
  if (initialUser !== undefined) {
    return initialUser;
  }
  if (client instanceof MockPlainApiClient) {
    return client.getCurrentUser();
  }
  return null;
}

function shouldBootstrapSession(client: PlainApiClient, initialUser?: User | null): boolean {
  return initialUser === undefined && !(client instanceof MockPlainApiClient);
}

export interface AuthProviderProps {
  children: ReactNode;
  client?: PlainApiClient;
  initialUser?: User | null;
}

export function AuthProvider({
  children,
  client = apiClient,
  initialUser,
}: AuthProviderProps) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => resolveInitialUser(client, initialUser));
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() =>
    shouldBootstrapSession(client, initialUser),
  );

  useEffect(() => {
    if (!shouldBootstrapSession(client, initialUser)) {
      return;
    }

    let active = true;

    void client
      .refresh()
      .then((response) => {
        if (!active) {
          return;
        }
        setUser(response.user);
        setIsBootstrapping(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        setUser(null);
        setIsBootstrapping(false);
      });

    return () => {
      active = false;
    };
  }, [client, initialUser]);

  useEffect(() => {
    if (!(client instanceof HttpPlainApiClient)) {
      return;
    }

    return client.onSessionExpired(() => {
      queryClient.clear();
      setUser(null);
      setIsBootstrapping(false);
    });
  }, [client, queryClient]);

  const login = async (input: LoginInput) => {
    const response = await client.login(input);
    queryClient.clear();
    setUser(response.user);
    setIsBootstrapping(false);
    return response;
  };

  const register = async (input: RegisterInput) => {
    const response = await client.register(input);
    queryClient.clear();
    setUser(response.user);
    setIsBootstrapping(false);
    return response;
  };

  const logout = async () => {
    try {
      await client.logout();
    } catch {
      // Tetap bersihkan sesi lokal meskipun request logout gagal jaringan
    } finally {
      queryClient.clear();
      setUser(null);
      setIsBootstrapping(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        client,
        user,
        isAuthenticated: user !== null,
        isBootstrapping,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
