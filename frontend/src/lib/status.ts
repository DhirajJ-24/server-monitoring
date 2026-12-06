import type { Metric, Server } from "@/types/api";

// Agents report every 5 min (agent_interval_minutes); offline = 2 missed reports + slack.
export const OFFLINE_AFTER_MS = 11 * 60 * 1000;

// Colour thresholds for usage bars. Real alert thresholds arrive with the backend in step 4.
export const WARN_PERCENT = 75;
export const CRIT_PERCENT = 90;

export type Level = "ok" | "warn" | "crit";

/** Timestamps come with an offset (timestamptz); if one ever lacks it, treat it as UTC. */
export const parseUtc = (ts: string) =>
  new Date(/[zZ]|[+-]\d\d:\d\d$/.test(ts) ? ts : ts + "Z");

export const isOnline = (server: Server, now = Date.now()) =>
  now - parseUtc(server.last_seen).getTime() < OFFLINE_AFTER_MS;

export const levelOf = (percent: number): Level =>
  percent >= CRIT_PERCENT ? "crit" : percent >= WARN_PERCENT ? "warn" : "ok";

export const worstDisk = (metric: Metric) =>
  metric.disks.reduce<Metric["disks"][number] | null>(
    (worst, d) => (!worst || d.usage_percent > worst.usage_percent ? d : worst),
    null,
  );

export const servicesDown = (metric: Metric) =>
  Object.entries(metric.services).filter(([, status]) => status !== "active");

/** True if a server is offline, any usage is at "crit", or a service isn't active. */
export function needsAttention(server: Server, metric: Metric | null): boolean {
  if (!isOnline(server)) return true;
  if (!metric) return false;
  const disk = worstDisk(metric);
  return (
    levelOf(metric.cpu_percent) === "crit" ||
    levelOf(metric.mem_percent) === "crit" ||
    (disk !== null && levelOf(disk.usage_percent) === "crit") ||
    servicesDown(metric).length > 0
  );
}

export function formatUptime(seconds: number) {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return d > 0 ? `${d}d ${h}h` : `${h}h ${m}m`;
}

/** "just now", "4m ago", "2h ago", "3d ago" */
export function timeAgo(ts: string, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - parseUtc(ts).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
