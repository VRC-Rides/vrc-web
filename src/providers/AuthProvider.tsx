"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { AUTH_EXPIRED_EVENT } from "@/lib/api";
import {
  login as loginRequest,
  logout as logoutRequest,
  me as meRequest,
  register as registerRequest,
} from "@/lib/auth";
import type { RegisterPayload } from "@/lib/auth";
import type { UserMe } from "@/types/user";

interface AuthContextValue {
  user: UserMe | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserMe>;
  register: (payload: RegisterPayload) => Promise<UserMe>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [user, setUser] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const currentUser = await meRequest();
      setUser(currentUser);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<UserMe> => {
    setLoading(true);
    try {
      await loginRequest(email, password);
      const currentUser = await meRequest();
      if (!currentUser) {
        throw new Error("Unable to load user profile after login.");
      }
      setUser(currentUser);
      return currentUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<UserMe> => {
    setLoading(true);
    try {
      const { user: newUser } = await registerRequest(payload);
      if (!newUser) {
        throw new Error("Unable to load user profile after registration.");
      }
      setUser(newUser);
      return newUser;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      await logoutRequest();
    } finally {
      setUser(null);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // When the API client detects a failed refresh, clear in-memory user state
  // immediately so consumers stop showing "authenticated" UI. The redirect to
  // /login is handled inside api.ts.
  useEffect(() => {
    function handleExpired(): void {
      setUser(null);
      setLoading(false);
    }
    if (typeof window !== "undefined") {
      window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
      return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    }
    return undefined;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [loading, login, register, logout, refreshUser, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
