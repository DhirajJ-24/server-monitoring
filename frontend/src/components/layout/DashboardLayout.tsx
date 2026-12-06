import { CircleAlert } from "lucide-react";
import { Outlet, useMatch } from "react-router";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardContext } from "@/hooks/useSnapshots";
import { usePolling } from "@/hooks/usePolling";
import { getDashboard } from "@/services/api";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";

const REFRESH_MS = 30_000;

/**
 * Shell shared by every page: sidebar, top bar, error banner.
 * Fetches all servers + their latest metric + open alerts, and hands them to the page via <Outlet context>.
 */
export function DashboardLayout() {
  const { data, error, loading, lastUpdated, refresh } = usePolling(getDashboard, REFRESH_MS);
  const snapshots = data?.snapshots ?? [];
  const openAlerts = data?.openAlerts ?? [];
  const serverMatch = useMatch("/servers/:id");
  const alertsMatch = useMatch("/alerts");
  const context: DashboardContext = { snapshots, openAlerts };

  return (
    <SidebarProvider>
      <AppSidebar snapshots={snapshots} openAlertCount={openAlerts.length} />
      <SidebarInset className="min-w-0">
        <TopBar
          crumbs={serverMatch ? ["Servers", serverMatch.params.id ?? ""] : alertsMatch ? ["Alerts"] : ["Overview"]}
          lastUpdated={lastUpdated}
          onRefresh={refresh}
          refreshing={loading}
        />
        <div className="space-y-4 p-6">
          {error && (
            <div className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              <CircleAlert className="size-4" />
              Could not reach the API: {error}
              {data && <span className="text-red-300/70">(showing last known data)</span>}
            </div>
          )}
          {loading && !data ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
              </div>
              <Skeleton className="h-64" />
            </div>
          ) : (
            data && <Outlet context={context} />
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
