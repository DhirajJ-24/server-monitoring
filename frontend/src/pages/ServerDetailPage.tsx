import { ArrowLeft } from "lucide-react";
import { Link, useParams } from "react-router";
import { ServerAlerts } from "@/components/alerts/ServerAlerts";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { UsageBar } from "@/components/dashboard/UsageBar";
import { Gauge } from "@/components/server/Gauge";
import { HistoryCharts } from "@/components/server/HistoryCharts";
import { InfoItem } from "@/components/server/InfoItem";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDashboard } from "@/hooks/useSnapshots";
import { formatUptime, isOnline, parseUtc, timeAgo } from "@/lib/status";
import { cn } from "@/lib/utils";

const gb = (mb: number) => (mb / 1024).toFixed(1);

export function ServerDetailPage() {
  const { id } = useParams();
  const { snapshots, openAlerts } = useDashboard();
  const snapshot = snapshots.find(({ server }) => server.id === id);

  if (!snapshot) {
    return (
      <div className="space-y-3">
        <p>
          No server called <span className="font-mono">{id}</span> has reported to the API.
        </p>
        <BackLink />
      </div>
    );
  }

  const { server, metric } = snapshot;

  return (
    <div className="space-y-6">
      <BackLink />

      {/* Header */}
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-semibold">{server.id}</h2>
            <StatusBadge online={isOnline(server)} />
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <InfoItem label="Operating system">{server.os}</InfoItem>
            <InfoItem label="Uptime">{metric ? formatUptime(metric.uptime_seconds) : "—"}</InfoItem>
            <InfoItem label="CPU cores">{metric ? metric.cpu_cores : "—"}</InfoItem>
            <InfoItem label="Memory">{metric ? `${gb(metric.mem_total_mb)} GB` : "—"}</InfoItem>
            <InfoItem label="Last report">
              <span title={parseUtc(server.last_seen).toLocaleString()}>{timeAgo(server.last_seen)}</span>
            </InfoItem>
            <InfoItem label="First seen">{parseUtc(server.first_seen).toLocaleDateString()}</InfoItem>
          </div>
        </CardContent>
      </Card>

      <ServerAlerts alerts={openAlerts.filter((a) => a.server_id === server.id)} />

      {!metric ? (
        <p className="text-sm text-muted-foreground">This server has not sent any metrics yet.</p>
      ) : (
        <>
          {/* Current usage */}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>CPU</CardTitle>
                <CardDescription>{metric.cpu_cores} cores</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4">
                <Gauge percent={metric.cpu_percent} label="used" />
                <div className="grid w-full grid-cols-3 text-center">
                  <InfoItem label="Load 1m">{metric.load_1.toFixed(2)}</InfoItem>
                  <InfoItem label="Load 5m">{metric.load_5.toFixed(2)}</InfoItem>
                  <InfoItem label="Load 15m">{metric.load_15.toFixed(2)}</InfoItem>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Memory</CardTitle>
                <CardDescription>{gb(metric.mem_total_mb)} GB total</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col items-center gap-4">
                <Gauge percent={metric.mem_percent} label="used" />
                <div className="grid w-full grid-cols-2 text-center">
                  <InfoItem label="Used">{gb(metric.mem_used_mb)} GB</InfoItem>
                  <InfoItem label="Free">{gb(metric.mem_total_mb - metric.mem_used_mb)} GB</InfoItem>
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2 xl:col-span-1">
              <CardHeader>
                <CardTitle>Disks</CardTitle>
                <CardDescription>{metric.disks.length} mounted filesystems</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {metric.disks.map((disk) => (
                  <div key={disk.mount}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-mono">{disk.mount}</span>
                      <span className="text-xs text-muted-foreground">{disk.fstype}</span>
                    </div>
                    <UsageBar percent={disk.usage_percent} barClassName="flex-1" />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* History (key: start fresh when switching to another server) */}
          <HistoryCharts key={server.id} serverId={server.id} />

          {/* Services */}
          <Card>
            <CardHeader>
              <CardTitle>Services</CardTitle>
              <CardDescription>As of the last report ({timeAgo(metric.timestamp)})</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(metric.services).map(([name, status]) => {
                    const ok = status === "active";
                    return (
                      <TableRow key={name}>
                        <TableCell className="font-mono">{name}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(ok ? "border-emerald-500/30 text-emerald-400" : "border-red-500/30 text-red-400")}
                          >
                            {status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function BackLink() {
  return (
    <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> Overview
    </Link>
  );
}
