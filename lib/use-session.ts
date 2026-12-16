"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** The signed-in customer or admin, as /api/auth/me reports it. Null when signed out. */
export type SessionUser = { uid: string; email: string; name: string | null; isAdmin: boolean } | null;

export type Session = {
  user: SessionUser;
  /** False until the first check of /api/auth/me has returned, so callers can avoid flashing a guest state. */
  checked: boolean;
  /** Re-reads /api/auth/me. Call after anything that could change who is signed in. */
  refresh: () => Promise<void>;
  /** Clears the session cookies, then updates this hook's state immediately. */
  logout: () => Promise<void>;
};

/**
 * One shared way to read "who is signed in" on the client. Every component that needs the
 * session calls this; each call checks independently (no fetch result is shared between
 * components), but the same /api/auth/me and /api/auth/session routes back every call, so the
 * header, the login page and the account page never disagree about who is signed in.
 */
export function useSession(): Session {
  const [user, setUser] = useState<SessionUser>(null);
  const [checked, setChecked] = useState(false);
  const active = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const data = res.ok ? await res.json() : { user: null };
      if (active.current) setUser(data.user ?? null);
    } catch {
      if (active.current) setUser(null);
    } finally {
      if (active.current) setChecked(true);
    }
  }, []);

  useEffect(() => {
    active.current = true;
    refresh();
    return () => {
      active.current = false;
    };
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
    } catch {
      // Even if the request fails, clear the local state: a stale "signed in" is worse than
      // a page reload fixing it, and the cookies are short-lived in any case.
    }
    if (active.current) setUser(null);
  }, []);

  return { user, checked, refresh, logout };
}
