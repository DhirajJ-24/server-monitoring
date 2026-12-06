import { useOutletContext } from "react-router";
import type { ServerSnapshot } from "@/types/api";

/** What DashboardLayout shares with the page rendered in its <Outlet />. */
export interface DashboardContext {
  snapshots: ServerSnapshot[];
}

export const useSnapshots = () => useOutletContext<DashboardContext>().snapshots;
