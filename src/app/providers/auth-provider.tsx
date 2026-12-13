import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { AuthContext } from "@/app/providers/auth-context";
import { apiClient } from "@/lib/api/client";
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

  const login = async (input: LoginInput) => {
    const response = await client.login(input);
    queryClient.clear();
    setUser(response.user);
    return response;
  };

  const register = async (input: RegisterInput) => {
    const response = await client.register(input);
    queryClient.clear();
    setUser(response.user);
    return response;
  };

  const logout = async () => {
    await client.logout();
    queryClient.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        client,
        user,
        isAuthenticated: user !== null,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
