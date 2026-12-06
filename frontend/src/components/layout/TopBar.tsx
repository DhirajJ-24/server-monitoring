import { ChevronRight, RefreshCw } from "lucide-react";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

interface Props {
  crumbs: string[]; // e.g. ["Servers", "worker-ubuntu"]
  lastUpdated: Date | null;
  onRefresh: () => void;
  refreshing: boolean;
}

export function TopBar({ crumbs, lastUpdated, onRefresh, refreshing }: Props) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <nav className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, i) => (
          <Fragment key={i}>
            {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground" />}
            <span className={i === crumbs.length - 1 ? "font-medium" : "text-muted-foreground"}>{crumb}</span>
          </Fragment>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        <span className="text-xs text-muted-foreground">
          {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Not updated yet"}
        </span>
        <Button variant="outline" size="sm" onClick={onRefresh}>
          <RefreshCw className={cn(refreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>
    </header>
  );
}
