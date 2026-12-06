// Shapes returned by the FastAPI backend (see backend/app/schemas/metrics.py).

export interface Server {
  id: string;
  os: string;
  first_seen: string; // ISO timestamp with offset
  last_seen: string;
}

export interface Disk {
  mount: string;
  fstype: string;
  usage_percent: number;
}

export interface Metric {
  id: number;
  timestamp: string;
  cpu_cores: number;
  cpu_percent: number;
  load_1: number;
  load_5: number;
  load_15: number;
  mem_total_mb: number;
  mem_used_mb: number;
  mem_percent: number;
  uptime_seconds: number;
  disks: Disk[];
  services: Record<string, string>; // {"cron": "active"}
}

/** A server paired with its newest metric (null if it has none yet). */
export interface ServerSnapshot {
  server: Server;
  metric: Metric | null;
}
