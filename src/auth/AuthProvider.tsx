import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, type Session } from "@/data/api";
import { SIGNED_OUT_EVENT } from "@/data/httpApi";
import type { StaffMember } from "@/types";
import { can, type Permission } from "./permissions";

const KEY = "ymr-session";
/** Set when the portal signed someone out on its own; the sign-in page explains why. */
export const FORCED_SIGN_OUT_KEY = "ymr-signed-out";
const RECHECK_MS = 60_000;

interface AuthValue {
  user: StaffMember | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<StaffMember>;
  /** Start a session from a token the API already issued (e.g. after setting a password from a link). */
  adoptSession: (s: Session) => void;
  logout: () => void;
  can: (p: Permission) => boolean;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    return s.expiresAt > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StaffMember | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();

  /** End the session in this browser and forget every record it loaded. */
  const endSession = useCallback(
    (forced: boolean) => {
      try {
        localStorage.removeItem(KEY);
        if (forced) sessionStorage.setItem(FORCED_SIGN_OUT_KEY, "1");
      } catch {
        /* ignore */
      }
      qc.clear();
      setUser(null);
    },
    [qc],
  );

  useEffect(() => {
    const s = readSession();
    if (!s) {
      setReady(true);
      return;
    }
    // Re-read the user so role changes made by a super admin apply on reload
    api.auth.me(s.user.id).then((u) => {
      setUser(u && u.status === "active" ? u : null);
      setReady(true);
    });
  }, []);

  const adoptSession = useCallback((s: Session) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* private mode — session lasts for this tab only */
    }
    setUser(s.user);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const s = await api.auth.login(email, password);
      adoptSession(s);
      return s.user;
    },
    [adoptSession],
  );

  const logout = useCallback(() => endSession(false), [endSession]);

  // The API refused this session (e.g. the account was deactivated): sign out now
  useEffect(() => {
    const onSignedOut = () => endSession(true);
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, [endSession]);

  // Re-check the account every minute and when the tab comes back, so someone
  // deactivated is signed out even if they're just looking at a page
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let stopped = false;
    const check = async () => {
      if (stopped || document.visibilityState === "hidden") return;
      try {
        const u = await api.auth.me(userId);
        if (stopped) return;
        if (!u || u.status !== "active") endSession(true);
        else setUser((prev) => (prev && (prev.role !== u.role || prev.name !== u.name) ? u : prev));
      } catch {
        /* offline or server error: try again next time */
      }
    };
    const timer = window.setInterval(check, RECHECK_MS);
    const onFocus = () => void check();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [userId, endSession]);

  const refresh = useCallback(async () => {
    if (!user) return;
    const u = await api.auth.me(user.id);
    if (u) setUser(u);
  }, [user]);

  const value = useMemo<AuthValue>(
    () => ({ user, ready, login, adoptSession, logout, refresh, can: (p) => can(user?.role, p) }),
    [user, ready, login, adoptSession, logout, refresh],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
