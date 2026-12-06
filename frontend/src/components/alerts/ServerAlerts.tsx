import { TriangleAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Alert } from "@/types/api";
import { AlertsTable } from "./AlertsTable";

/** Open alerts for one server, shown at the top of its detail page. Renders nothing if none. */
export function ServerAlerts({ alerts }: { alerts: Alert[] }) {
  if (alerts.length === 0) return null;
  return (
    <Card className="border-red-500/30 bg-red-500/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-300">
          <TriangleAlert className="size-4" />
          {alerts.length} open alert{alerts.length > 1 ? "s" : ""}
        </CardTitle>
        <CardDescription>These resolve on their own once the server is healthy again.</CardDescription>
      </CardHeader>
      <CardContent>
        <AlertsTable alerts={alerts} showServer={false} />
      </CardContent>
    </Card>
  );
}
