import { AlertTriangle, CircleCheck, CircleX, Server as ServerIcon } from "lucide-react";
import { ServerTable } from "@/components/dashboard/ServerTable";
import { StatTile } from "@/components/dashboard/StatTile";
import { isOnline, needsAttention } from "@/lib/status";
import { useSnapshots } from "@/hooks/useSnapshots";

export function OverviewPage() {
  const snapshots = useSnapshots();
  const online = snapshots.filter(({ server }) => isOnline(server)).length;
  const offline = snapshots.length - online;
  const attention = snapshots.filter(({ server, metric }) => needsAttention(server, metric)).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Servers" value={snapshots.length} icon={ServerIcon} />
        <StatTile label="Online" value={online} icon={CircleCheck} tone={online > 0 ? "good" : "default"} />
        <StatTile label="Offline" value={offline} icon={CircleX} tone={offline > 0 ? "bad" : "default"} />
        <StatTile
          label="Need attention"
          value={attention}
          icon={AlertTriangle}
          tone={attention > 0 ? "bad" : "good"}
          hint="Offline, ≥90% usage, or a service down"
        />
      </div>
      {snapshots.length === 0 ? (
        <p className="text-sm text-muted-foreground">No servers have reported yet.</p>
      ) : (
        <ServerTable snapshots={snapshots} />
      )}
    </div>
  );
}
