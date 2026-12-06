import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function StatusBadge({ online }: { online: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5 font-medium",
        online ? "border-emerald-500/30 text-emerald-400" : "border-red-500/30 text-red-400",
      )}
    >
      <span className={cn("size-1.5 rounded-full", online ? "bg-emerald-400" : "bg-red-400")} />
      {online ? "Online" : "Offline"}
    </Badge>
  );
}
