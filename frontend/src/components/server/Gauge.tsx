import { levelOf } from "@/lib/status";

const stroke = { ok: "stroke-emerald-500", warn: "stroke-amber-500", crit: "stroke-red-500" };

/** A 270° arc gauge for a percentage, with the value in the middle. */
export function Gauge({ percent, label }: { percent: number; label: string }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  const arc = circumference * 0.75; // 270° of the circle
  const filled = arc * (Math.min(Math.max(percent, 0), 100) / 100);

  return (
    <div className="relative size-36">
      {/* rotate so the 90° gap sits at the bottom */}
      <svg viewBox="0 0 120 120" className="size-full rotate-[135deg]">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round"
          className="stroke-muted" strokeDasharray={`${arc} ${circumference}`} />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round"
          className={`${stroke[levelOf(percent)]} transition-all duration-500`}
          strokeDasharray={`${filled} ${circumference}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tabular-nums">{percent.toFixed(1)}%</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
    </div>
  );
}
