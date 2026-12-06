import { Progress } from "@/components/ui/progress";
import { levelOf } from "@/lib/status";
import { cn } from "@/lib/utils";

const fill = { ok: "bg-emerald-500", warn: "bg-amber-500", crit: "bg-red-500" };
const text = { ok: "text-foreground", warn: "text-amber-400", crit: "text-red-400" };

/** A thin coloured bar with the percentage beside it and optional detail text below. */
interface Props {
  percent: number;
  detail?: string;
  barClassName?: string; // default width suits the table; pass e.g. "flex-1" for wider bars
}

export function UsageBar({ percent, detail, barClassName = "w-20" }: Props) {
  const level = levelOf(percent);
  return (
    <div>
      <div className="flex items-center gap-2">
        <Progress value={Math.min(percent, 100)} className={cn("h-1.5 shrink-0", barClassName)} indicatorClassName={fill[level]} />
        <span className={cn("w-12 text-right text-sm tabular-nums", text[level])}>{percent.toFixed(1)}%</span>
      </div>
      {detail && <div className="mt-0.5 text-xs text-muted-foreground">{detail}</div>}
    </div>
  );
}
