import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ACCESS_STORAGE_KEY,
  authApi,
  REFRESH_STORAGE_KEY,
  SESSION_EXPIRED_EVENT,
  USER_STORAGE_KEY,
} from "@/lib/api";
import type { AuthResponse, AuthUser } from "@/types/api";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  register: (username: string, email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredUser(): AuthUser | null {
  try {
    const rawUser = localStorage.getItem(USER_STORAGE_KEY);
    const access = localStorage.getItem(ACCESS_STORAGE_KEY);
    if (!rawUser || !access) return null;
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(loadStoredUser);

  const persistSession = useCallback((auth: AuthResponse) => {
    localStorage.setItem(ACCESS_STORAGE_KEY, auth.access);
    localStorage.setItem(REFRESH_STORAGE_KEY, auth.refresh);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(auth.user));
    setUser(auth.user);
    return auth.user;
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      const response = await authApi.login(username, password);
      return persistSession(response);
    },
    [persistSession]
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const response = await authApi.register(username, email, password);
      return persistSession(response);
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    localStorage.removeItem(ACCESS_STORAGE_KEY);
    localStorage.removeItem(REFRESH_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      logout();
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    };
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: Boolean(user?.is_admin),
      login,
      register,
      logout,
    }),
    [user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
