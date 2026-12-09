import { createContext } from "react";
import type { HealthStatus, UserProfile } from "../types/brief";

export interface AuthContextValue {
  user: UserProfile | null;
  isAuthLoading: boolean;
  justLoggedOut: boolean;
  health: HealthStatus | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (input: {
    name: string;
    email: string;
    password: string;
    role?: string;
  }) => Promise<void>;
  logout: () => void;
  setUser: (user: UserProfile | null) => void;
  refreshHealth: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
