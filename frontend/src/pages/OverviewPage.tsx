import { Bell, CircleCheck, CircleX, Server as ServerIcon } from "lucide-react";
import { Link } from "react-router";
import { ServerTable } from "@/components/dashboard/ServerTable";
import { StatTile } from "@/components/dashboard/StatTile";
import { isOnline } from "@/lib/status";
import { useDashboard } from "@/hooks/useSnapshots";

export function OverviewPage() {
  const { snapshots, openAlerts } = useDashboard();
  const online = snapshots.filter(({ server }) => isOnline(server)).length;
  const offline = snapshots.length - online;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Servers" value={snapshots.length} icon={ServerIcon} />
        <StatTile label="Online" value={online} icon={CircleCheck} tone={online > 0 ? "good" : "default"} />
        <StatTile label="Offline" value={offline} icon={CircleX} tone={offline > 0 ? "bad" : "default"} />
        <Link to="/alerts" className="rounded-xl transition-opacity hover:opacity-80">
          <StatTile
            label="Open alerts"
            value={openAlerts.length}
            icon={Bell}
            tone={openAlerts.length > 0 ? "bad" : "good"}
            hint={openAlerts.length > 0 ? "View alerts →" : "All clear"}
          />
        </Link>
      </div>
      {snapshots.length === 0 ? (
        <p className="text-sm text-muted-foreground">No servers have reported yet.</p>
      ) : (
        <ServerTable snapshots={snapshots} openAlerts={openAlerts} />
      )}
    </div>
  );
}
