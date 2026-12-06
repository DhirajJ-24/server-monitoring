import { Link } from "react-router";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ALERT_KINDS, alertDuration, alertValue } from "@/lib/alerts";
import { parseUtc, timeAgo } from "@/lib/status";
import { cn } from "@/lib/utils";
import type { Alert } from "@/types/api";

const fullTime = (ts: string) => parseUtc(ts).toLocaleString();

/** Alerts as a table. `resolved` switches the time columns to "resolved" view. */
export function AlertsTable({ alerts, resolved = false, showServer = true }:
  { alerts: Alert[]; resolved?: boolean; showServer?: boolean }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Type</TableHead>
          {showServer && <TableHead>Server</TableHead>}
          <TableHead>Problem</TableHead>
          <TableHead className="text-right">Value / threshold</TableHead>
          <TableHead className="text-right">Started</TableHead>
          {resolved && <TableHead className="text-right">Resolved</TableHead>}
          <TableHead className="text-right">{resolved ? "Lasted" : "Open for"}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {alerts.map((a) => {
          const { label, icon: Icon } = ALERT_KINDS[a.kind];
          return (
            <TableRow key={a.id}>
              <TableCell>
                <span className={cn("inline-flex items-center gap-2 text-sm font-medium",
                  resolved ? "text-muted-foreground" : "text-red-400")}>
                  <Icon className="size-4" />
                  {label}
                </span>
              </TableCell>
              {showServer && (
                <TableCell>
                  <Link to={`/servers/${encodeURIComponent(a.server_id)}`} className="font-medium hover:underline">
                    {a.server_id}
                  </Link>
                </TableCell>
              )}
              <TableCell className="text-sm">{a.message}</TableCell>
              <TableCell className="text-right font-mono text-sm tabular-nums">
                {alertValue(a) ?? <span className="text-muted-foreground">—</span>}
              </TableCell>
              <TableCell className="text-right text-sm text-muted-foreground" title={fullTime(a.started_at)}>
                {timeAgo(a.started_at)}
              </TableCell>
              {resolved && (
                <TableCell className="text-right text-sm text-muted-foreground" title={fullTime(a.resolved_at!)}>
                  {timeAgo(a.resolved_at!)}
                </TableCell>
              )}
              <TableCell className="text-right text-sm tabular-nums">{alertDuration(a)}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
