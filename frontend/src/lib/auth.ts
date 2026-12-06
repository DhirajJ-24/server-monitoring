// The login token, saved in localStorage so a page reload keeps you logged in.

const KEY = "server-monitor.auth";
export const LOGOUT_EVENT = "auth:logout";

export interface Session {
  token: string;
  username: string;
  expiresAt: string; // ISO time from the backend
}

export function loadSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Session | null;
    if (!s || new Date(s.expiresAt).getTime() <= Date.now()) return null; // missing or expired
    return s;
  } catch {
    return null;
  }
}

export const saveSession = (s: Session) => localStorage.setItem(KEY, JSON.stringify(s));

/** Forget the token and tell the app (AuthProvider) to show the login page. */
export function endSession() {
  localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(LOGOUT_EVENT));
}
