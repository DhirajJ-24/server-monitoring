import { useOutletContext } from "react-router";
import type { Alert, ServerSnapshot } from "@/types/api";

/** What DashboardLayout shares with the page rendered in its <Outlet />. */
export interface DashboardContext {
  snapshots: ServerSnapshot[];
  openAlerts: Alert[];
}

export const useDashboard = () => useOutletContext<DashboardContext>();
export const useSnapshots = () => useDashboard().snapshots;
export const useOpenAlerts = () => useDashboard().openAlerts;
