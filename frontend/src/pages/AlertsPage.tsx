import { CircleCheck } from "lucide-react";
import { useCallback } from "react";
import { useSearchParams } from "react-router";
import { AlertsTable } from "@/components/alerts/AlertsTable";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePolling } from "@/hooks/usePolling";
import { useOpenAlerts } from "@/hooks/useSnapshots";
import { getAlerts } from "@/services/api";

type Tab = "open" | "resolved";

export function AlertsPage() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get("tab") === "resolved" ? "resolved" : "open";
  const openAlerts = useOpenAlerts(); // already polled by the layout

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alerts</CardTitle>
        <CardDescription>
          {tab === "open"
            ? `${openAlerts.length} open · thresholds are set on the backend (deployment/.env)`
            : "Most recently resolved first (last 200)"}
        </CardDescription>
        <CardAction>
          <ToggleGroup type="single" variant="outline" size="sm" value={tab}
            onValueChange={(v) => v && setParams(v === "open" ? {} : { tab: v }, { replace: true })}>
            <ToggleGroupItem value="open" className="px-3">Open ({openAlerts.length})</ToggleGroupItem>
            <ToggleGroupItem value="resolved" className="px-3">Resolved</ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent>
        {tab === "open" ? (
          openAlerts.length === 0 ? <AllClear /> : <AlertsTable alerts={openAlerts} />
        ) : (
          <ResolvedAlerts />
        )}
      </CardContent>
    </Card>
  );
}

function ResolvedAlerts() {
  const fetchResolved = useCallback(() => getAlerts("resolved", 200), []);
  const { data, error } = usePolling(fetchResolved, 60_000);
  if (error && !data) return <p className="text-sm text-red-400">Could not load resolved alerts: {error}</p>;
  if (!data) return <Skeleton className="h-40" />;
  if (data.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No resolved alerts yet.</p>;
  return <AlertsTable alerts={data} resolved />;
}

function AllClear() {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <CircleCheck className="size-8 text-emerald-400" />
      <p className="font-medium">All clear</p>
      <p className="text-sm text-muted-foreground">No open alerts on any server.</p>
    </div>
  );
}
