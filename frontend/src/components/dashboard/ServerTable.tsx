import { Link, useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatUptime, isOnline, servicesDown, timeAgo, worstDisk } from "@/lib/status";
import type { Alert, ServerSnapshot } from "@/types/api";
import { StatusBadge } from "./StatusBadge";
import { UsageBar } from "./UsageBar";

const dash = <span className="text-muted-foreground">—</span>;

export function ServerTable({ snapshots, openAlerts }: { snapshots: ServerSnapshot[]; openAlerts: Alert[] }) {
  const navigate = useNavigate();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Servers</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Server</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>CPU</TableHead>
              <TableHead>Memory</TableHead>
              <TableHead>Disk (fullest)</TableHead>
              <TableHead className="text-right">Load 1m</TableHead>
              <TableHead>Services</TableHead>
              <TableHead className="text-right">Uptime</TableHead>
              <TableHead className="text-right">Last report</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {snapshots.map(({ server, metric }) => {
              const disk = metric && worstDisk(metric);
              const down = metric ? servicesDown(metric) : [];
              const total = metric ? Object.keys(metric.services).length : 0;
              const to = `/servers/${encodeURIComponent(server.id)}`;
              const alertCount = openAlerts.filter((a) => a.server_id === server.id).length;
              return (
                <TableRow key={server.id} className="cursor-pointer" onClick={() => navigate(to)}>
                  <TableCell>
                    <Link to={to} className="font-medium hover:underline">{server.id}</Link>
                    <div className="text-xs text-muted-foreground">{server.os}</div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge online={isOnline(server)} />
                    {alertCount > 0 && (
                      <div className="mt-1 text-xs text-red-400">
                        {alertCount} alert{alertCount > 1 ? "s" : ""}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{metric ? <UsageBar percent={metric.cpu_percent} /> : dash}</TableCell>
                  <TableCell>
                    {metric ? (
                      <UsageBar
                        percent={metric.mem_percent}
                        detail={`${(metric.mem_used_mb / 1024).toFixed(1)} / ${(metric.mem_total_mb / 1024).toFixed(1)} GB`}
                      />
                    ) : dash}
                  </TableCell>
                  <TableCell>
                    {disk ? <UsageBar percent={disk.usage_percent} detail={`mount ${disk.mount}`} /> : dash}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {metric ? metric.load_1.toFixed(2) : dash}
                  </TableCell>
                  <TableCell>
                    {!metric ? dash : down.length === 0 ? (
                      <span className="text-sm text-emerald-400">{total}/{total} active</span>
                    ) : (
                      <span className="text-sm text-red-400" title={down.map(([n, s]) => `${n}: ${s}`).join(", ")}>
                        {down.length} down: {down.map(([n]) => n).join(", ")}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {metric ? formatUptime(metric.uptime_seconds) : dash}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {timeAgo(server.last_seen)}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
