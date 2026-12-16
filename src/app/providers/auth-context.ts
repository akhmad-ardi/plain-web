import { createContext, useContext } from "react";
import type {
  AuthSessionResponse,
  LoginInput,
  PlainApiClient,
  RegisterInput,
  User,
} from "@/lib/contracts";

export interface AuthContextValue {
  client: PlainApiClient;
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (input: LoginInput) => Promise<AuthSessionResponse>;
  register: (input: RegisterInput) => Promise<AuthSessionResponse>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth harus dipanggil di dalam AuthProvider");
  }
  return ctx;
}
