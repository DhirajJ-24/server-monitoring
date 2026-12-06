import type { Alert, Metric, Server, ServerSnapshot } from "@/types/api";

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
  return res.json() as Promise<T>;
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
