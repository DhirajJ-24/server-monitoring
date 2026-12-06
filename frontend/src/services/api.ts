import type { Alert, Metric, Server, ServerSnapshot } from "@/types/api";
import { endSession, loadSession, type Session } from "@/lib/auth";

/** GET with the login token. A 401 (expired/invalid token) logs out and shows the login page. */
async function getJson<T>(path: string): Promise<T> {
  const session = loadSession();
  const res = await fetch(path, {
    headers: session ? { Authorization: `Bearer ${session.token}` } : {},
  });
  if (res.status === 401) {
    endSession();
    throw new Error("Session expired, please log in again");
  }
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/** Exchange username + password for a token. Throws with the API's message on failure. */
export async function login(username: string, password: string): Promise<Session> {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const detail =
      res.status === 401 ? "Wrong username or password"
      : res.status === 429 ? "Too many attempts. Wait a minute and try again."
      : `Login failed (HTTP ${res.status})`;
    throw new Error(detail);
  }
  const body = (await res.json()) as { access_token: string; username: string; expires_at: string };
  return { token: body.access_token, username: body.username, expiresAt: body.expires_at };
}

export const getServers = () => getJson<Server[]>("/api/servers");

/** Newest first, `limit` rows. */
export const getMetrics = (serverId: string, limit = 1) =>
  getJson<Metric[]>(`/api/servers/${encodeURIComponent(serverId)}/metrics?limit=${limit}`);

/** Every server with its latest metric: 1 request for the list + 1 per server. */
export async function getSnapshots(): Promise<ServerSnapshot[]> {
  const servers = await getServers();
  const latest = await Promise.all(servers.map((s) => getMetrics(s.id, 1)));
  return servers.map((server, i) => ({ server, metric: latest[i][0] ?? null }));
}

/** All reports since `since`, oldest first (ready for a chart's time axis). */
export async function getHistory(serverId: string, since: Date): Promise<Metric[]> {
  const params = new URLSearchParams({ since: since.toISOString(), limit: "5000" });
  const rows = await getJson<Metric[]>(`/api/servers/${encodeURIComponent(serverId)}/metrics?${params}`);
  return rows.reverse(); // the API returns newest first
}

export const getAlerts = (status: "open" | "resolved" | "all", limit = 100) =>
  getJson<Alert[]>(`/api/alerts?status=${status}&limit=${limit}`);

/** Everything the layout polls: servers with their latest metric, plus all open alerts. */
export async function getDashboard() {
  const [snapshots, openAlerts] = await Promise.all([getSnapshots(), getAlerts("open", 1000)]);
  return { snapshots, openAlerts };
}
