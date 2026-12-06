import { CircleAlert } from "lucide-react";
import { Outlet, useMatch } from "react-router";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardContext } from "@/hooks/useSnapshots";
import { usePolling } from "@/hooks/usePolling";
import { getSnapshots } from "@/services/api";
import { AppSidebar } from "./AppSidebar";
import { TopBar } from "./TopBar";

const REFRESH_MS = 30_000;

/**
 * Shell shared by every page: sidebar, top bar, error banner.
 * Fetches all servers + their latest metric once and hands them to the page via <Outlet context>.
 */
export function DashboardLayout() {
  const { data, error, loading, lastUpdated, refresh } = usePolling(getSnapshots, REFRESH_MS);
  const snapshots = data ?? [];
  const serverMatch = useMatch("/servers/:id");
  const context: DashboardContext = { snapshots };

  return (
    <SidebarProvider>
      <AppSidebar snapshots={snapshots} />
      <SidebarInset className="min-w-0">
        <TopBar
          crumbs={serverMatch ? ["Servers", serverMatch.params.id ?? ""] : ["Overview"]}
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
