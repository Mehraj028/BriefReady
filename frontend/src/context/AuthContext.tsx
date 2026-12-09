import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  checkBackendHealth,
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  setStoredToken,
  signupUser,
} from "../services/api";
import type { HealthStatus, UserProfile } from "../types/brief";
import { AuthContext } from "./authContextValue";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const status = await checkBackendHealth();
      setHealth(status);
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await refreshHealth();
      const token = getStoredToken();
      if (!token) {
        if (active) setIsAuthLoading(false);
        return;
      }
      try {
        const res = await fetchCurrentUser();
        if (active) setUser(res.user);
      } catch {
        setStoredToken(null);
        if (active) setUser(null);
      } finally {
        if (active) setIsAuthLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await loginUser({ email, password });
    try {
      sessionStorage.removeItem("briefready_manual_logout");
    } catch {
      // Ignore sessionStorage errors
    }
    setJustLoggedOut(false);
    setUser(res.user);
  }, []);

  const signup = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      role?: string;
    }) => {
      const res = await signupUser(input);
      try {
        sessionStorage.removeItem("briefready_manual_logout");
      } catch {
        // Ignore sessionStorage errors
      }
      setJustLoggedOut(false);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    try {
      sessionStorage.setItem("briefready_manual_logout", "1");
    } catch {
      // Ignore sessionStorage errors
    }
    setJustLoggedOut(true);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthLoading,
        justLoggedOut,
        health,
        login,
        signup,
        logout,
        setUser,
        refreshHealth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
