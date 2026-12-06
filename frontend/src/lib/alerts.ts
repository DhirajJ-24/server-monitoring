import { Cog, Cpu, HardDrive, type LucideIcon, MemoryStick, WifiOff } from "lucide-react";
import type { Alert, AlertKind } from "@/types/api";
import { parseUtc } from "./status";

export const ALERT_KINDS: Record<AlertKind, { label: string; icon: LucideIcon }> = {
  cpu: { label: "CPU", icon: Cpu },
  memory: { label: "Memory", icon: MemoryStick },
  disk: { label: "Disk", icon: HardDrive },
  service: { label: "Service", icon: Cog },
  offline: { label: "Offline", icon: WifiOff },
};

/** "97.0% / 90%", "25 min / 11 min", or null when there is no number (services). */
export function alertValue(a: Alert): string | null {
  if (a.value === null || a.threshold === null) return null;
  return a.kind === "offline"
    ? `${a.value.toFixed(0)} min / ${a.threshold} min`
    : `${a.value.toFixed(1)}% / ${a.threshold}%`;
}

/** How long the alert lasted (resolved) or has lasted so far (open): "45m", "3h 10m", "2d 4h". */
export function alertDuration(a: Alert, now = Date.now()): string {
  const end = a.resolved_at ? parseUtc(a.resolved_at).getTime() : now;
  const minutes = Math.max(0, Math.round((end - parseUtc(a.started_at).getTime()) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
  return `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`;
}
