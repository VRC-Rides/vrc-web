"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { AUTH_EXPIRED_EVENT } from "@/lib/api";
import { setSuspendedText } from "@/lib/suspension";
import { announceAuth, onAuthAnnouncement } from "@/lib/auth-channel";
import { ROUTES, isProtectedPath } from "@/lib/constants";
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
  login: (email: string, password: string, otp?: string) => Promise<UserMe>;
  register: (payload: RegisterPayload) => Promise<UserMe>;
  logout: (next?: string) => Promise<void>;
  /** `quiet`: reload the person without the page-wide loading state (the page keeps what is on screen). */
  refreshUser: (quiet?: boolean) => Promise<void>;
}

/** The answer means "not signed in" only for 401/403; anything else is a busy or unreachable API. */
function isSignedOutAnswer(error: unknown): boolean {
  const status = (error as { status?: number } | null)?.status;
  return status === 401 || status === 403;
}

/**
 * The signed-in person, or an error when signed out. A busy moment (rate limit, server error, no
 * connection) is tried twice more before giving up, so a hiccup never sends someone to the login page.
 */
async function loadCurrentUser(): Promise<UserMe> {
  const waits = [700, 2000];
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await meRequest();
    } catch (error) {
      if (isSignedOutAnswer(error) || attempt >= waits.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, waits[attempt]));
    }
  }
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** How often a tab coming back into view checks that it still shows the signed-in account. */
const RECHECK_MS = 15_000;

/**
 * The account changed in another tab: drop everything this tab shows. A signed-in page goes to the
 * login page (and back here after logging in); any other page loads again as the new visitor.
 */
function leaveOldAccount(): void {
  const { pathname, search } = window.location;
  if (isProtectedPath(pathname)) {
    window.location.replace(`${ROUTES.LOGIN}?next=${encodeURIComponent(pathname + search)}`);
  } else {
    window.location.reload();
  }
}

export function AuthProvider({ children }: { children: ReactNode }): JSX.Element {
  const [user, setUser] = useState<UserMe | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  // The account this tab shows, read by the cross-tab listeners without re-subscribing.
  const shownId = useRef<string | null>(null);
  const checkedAt = useRef<number>(0);
  useEffect(() => {
    shownId.current = user ? String(user.id) : null;
  }, [user]);

  const refreshUser = useCallback(async (quiet = false): Promise<void> => {
    if (!quiet) setLoading(true);
    try {
      const current = await loadCurrentUser();
      checkedAt.current = Date.now();
      setUser(current);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(
    async (email: string, password: string, otp?: string): Promise<UserMe> => {
      setLoading(true);
      try {
        await loginRequest(email, password, otp);
        const currentUser = await meRequest();
        if (!currentUser) {
          throw new Error("Unable to load user profile after login.");
        }
        setUser(currentUser);
        announceAuth({ type: "signed-in", id: String(currentUser.id) });
        return currentUser;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const register = useCallback(async (payload: RegisterPayload): Promise<UserMe> => {
    setLoading(true);
    try {
      const { user: newUser } = await registerRequest(payload);
      if (!newUser) {
        throw new Error("Unable to load user profile after registration.");
      }
      setUser(newUser);
      announceAuth({ type: "signed-in", id: String(newUser.id) });
      return newUser;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Sign out. With `next`, the browser then loads that page fresh: the signed-in pages never see a
   * half-signed-out moment, so their guard cannot send the person to the login page on the way out.
   */
  const logout = useCallback(async (next?: string): Promise<void> => {
    setLoading(true);
    try {
      await logoutRequest();
    } catch {
      // The session may already be gone (e.g. the account was just deleted).
    }
    announceAuth({ type: "signed-out" });
    setSuspendedText(null);
    if (next) {
      window.location.replace(next);
      return;
    }
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  // When the API client detects a failed refresh, clear in-memory user state
  // immediately so consumers stop showing "authenticated" UI. The redirect to
  // /login is handled inside api.ts.
  useEffect(() => {
    function handleExpired(): void {
      const hadUser = shownId.current !== null;
      setUser(null);
      setLoading(false);
      // The cookies are shared, so the other tabs have lost the session too.
      if (hadUser) announceAuth({ type: "signed-out" });
    }
    if (typeof window !== "undefined") {
      window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
      return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    }
    return undefined;
  }, []);

  // Another tab logged out or logged in as someone else: stop showing this person's data.
  useEffect(
    () =>
      onAuthAnnouncement((message) => {
        const shown = shownId.current;
        if (message.type === "signed-out") {
          if (shown !== null || isProtectedPath(window.location.pathname)) leaveOldAccount();
          return;
        }
        if (shown === null) {
          // Signed in elsewhere while this tab was signed out: pick the session up.
          if (isProtectedPath(window.location.pathname)) window.location.reload();
          else void refreshUser(true);
          return;
        }
        if (shown !== message.id) leaveOldAccount();
      }),
    [refreshUser],
  );

  // A tab coming back into view checks it still shows the signed-in account (covers changes the
  // announcement could not reach, such as a log in from another window of an older browser).
  useEffect(() => {
    async function recheck(): Promise<void> {
      const shown = shownId.current;
      if (document.visibilityState !== "visible" || shown === null) return;
      if (Date.now() - checkedAt.current < RECHECK_MS) return;
      checkedAt.current = Date.now();
      try {
        const current = await meRequest();
        if (String(current.id) !== shown) leaveOldAccount();
      } catch {
        // Signed out: api.ts already cleared the session and moved signed-in pages to log in.
      }
    }
    const onVisible = (): void => void recheck();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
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
