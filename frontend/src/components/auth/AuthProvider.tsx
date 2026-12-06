import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { endSession, loadSession, LOGOUT_EVENT, saveSession, type Session } from "@/lib/auth";
import { login as apiLogin } from "@/services/api";

interface AuthContextValue {
  session: Session | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);

  // Any 401 from the API calls endSession(), which fires this event.
  useEffect(() => {
    const onLogout = () => setSession(null);
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  // Log out when the token expires, even if no request happens at that moment.
  useEffect(() => {
    if (!session) return;
    const ms = new Date(session.expiresAt).getTime() - Date.now();
    const id = setTimeout(endSession, Math.max(0, Math.min(ms, 2 ** 31 - 1)));
    return () => clearTimeout(id);
  }, [session]);

  const login = useCallback(async (username: string, password: string) => {
    const s = await apiLogin(username, password);
    saveSession(s);
    setSession(s);
  }, []);

  return <AuthContext.Provider value={{ session, login, logout: endSession }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
