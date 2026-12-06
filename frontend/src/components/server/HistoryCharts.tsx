import { useCallback } from "react";
import { useSearchParams } from "react-router";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePolling } from "@/hooks/usePolling";
import { CRIT_PERCENT, OFFLINE_AFTER_MS, parseUtc } from "@/lib/status";
import { getHistory } from "@/services/api";

const HOUR = 3600_000;
// length of each range, and the spacing of its time-axis labels
const RANGES = {
  "1h": { span: HOUR, tick: 10 * 60_000 },
  "6h": { span: 6 * HOUR, tick: HOUR },
  "24h": { span: 24 * HOUR, tick: 4 * HOUR },
  "7d": { span: 7 * 24 * HOUR, tick: 24 * HOUR },
} as const;
type Range = keyof typeof RANGES;
const isRange = (v: string | null): v is Range => v !== null && v in RANGES;

const REFRESH_MS = 60_000;

const config = {
  cpu: { label: "CPU", color: "oklch(0.72 0.15 235)" },
  mem: { label: "Memory", color: "oklch(0.70 0.17 300)" },
  load_1: { label: "1 min", color: "oklch(0.78 0.15 75)" },
  load_5: { label: "5 min", color: "oklch(0.70 0.14 160)" },
  load_15: { label: "15 min", color: "oklch(0.65 0.02 260)" },
} satisfies ChartConfig;

interface Point {
  ts: number; // ms since epoch, for the time axis
  // null = no data (server offline); the chart draws a break there
  cpu: number | null;
  mem: number | null;
  load_1: number | null;
  load_5: number | null;
  load_15: number | null;
}

const GAP: Omit<Point, "ts"> = { cpu: null, mem: null, load_1: null, load_5: null, load_15: null };

/** Tick positions on round times (local clock), e.g. every full hour. */
function roundTicks(from: number, to: number, step: number): number[] {
  const offset = new Date(from).getTimezoneOffset() * 60_000; // so days start at local midnight
  const ticks: number[] = [];
  for (let t = Math.ceil((from - offset) / step) * step + offset; t <= to; t += step) ticks.push(t);
  return ticks;
}

const fmtTick = (range: Range) => (ts: number) =>
  new Date(ts).toLocaleString(
    undefined,
    range === "7d" ? { day: "numeric", month: "short" } : { hour: "2-digit", minute: "2-digit" },
  );

const fmtFull = (ts: number) =>
  new Date(ts).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** CPU, memory and load average over a chosen time range, for one server. */
export function HistoryCharts({ serverId }: { serverId: string }) {
  // Kept in the URL (?range=7d) so a link or a reload shows the same view.
  const [params, setParams] = useSearchParams();
  const range: Range = isRange(params.get("range")) ? (params.get("range") as Range) : "6h";
  const setRange = (r: Range) => setParams({ range: r }, { replace: true });

  const fetchHistory = useCallback(async (): Promise<{ points: Point[]; from: number; to: number; reports: number }> => {
    const to = Date.now();
    const from = to - RANGES[range].span;
    const rows = await getHistory(serverId, new Date(from));
    const points: Point[] = [];
    for (const m of rows) {
      const ts = parseUtc(m.timestamp).getTime();
      const prev = points.at(-1);
      // Reports more than OFFLINE_AFTER_MS apart: insert an empty point so the line breaks.
      if (prev && ts - prev.ts > OFFLINE_AFTER_MS) points.push({ ts: prev.ts + 1, ...GAP });
      points.push({
        ts,
        cpu: m.cpu_percent,
        mem: m.mem_percent,
        load_1: m.load_1,
        load_5: m.load_5,
        load_15: m.load_15,
      });
    }
    return { points, from, to, reports: rows.length };
  }, [serverId, range]);

  const { data, error } = usePolling(fetchHistory, REFRESH_MS);

  // Shared x axis: always the full selected range, so gaps (server offline) are visible.
  const xAxis = data && (
    <XAxis
      dataKey="ts"
      type="number"
      scale="time"
      domain={[data.from, data.to]}
      ticks={roundTicks(data.from, data.to, RANGES[range].tick)}
      tickFormatter={fmtTick(range)}
      tickLine={false}
      axisLine={false}
      minTickGap={24}
    />
  );
  const tooltip = (unit: string) => (
    <ChartTooltip
      content={
        <ChartTooltipContent
          labelFormatter={(_, payload) => fmtFull(payload?.[0]?.payload?.ts)}
          formatter={(value, name) => (
            <div className="flex w-full justify-between gap-4">
              <span className="text-muted-foreground">{config[name as keyof typeof config]?.label ?? name}</span>
              <span className="font-mono tabular-nums">{Number(value).toFixed(unit === "%" ? 1 : 2)}{unit}</span>
            </div>
          )}
        />
      }
    />
  );

  const percentChart = (key: "cpu" | "mem", title: string) => (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <AreaChart data={data?.points} margin={{ left: 0, right: 12, top: 12 }}>
        <defs>
          <linearGradient id={`fill-${key}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.35} />
            <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        {xAxis}
        <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} width={40} tickLine={false} axisLine={false}
          tickFormatter={(v) => `${v}%`} />
        <ReferenceLine y={CRIT_PERCENT} stroke="var(--color-red-500)" strokeDasharray="4 4" strokeOpacity={0.6} />
        {tooltip("%")}
        <Area dataKey={key} name={key} type="monotone" stroke={`var(--color-${key})`} strokeWidth={2}
          fill={`url(#fill-${key})`} isAnimationActive={false} aria-label={title} />
      </AreaChart>
    </ChartContainer>
  );

  const empty = data && data.reports === 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>History</CardTitle>
        <CardDescription>
          {data ? `${data.reports} reports in the last ${range}` : "Loading…"}
          {error && <span className="text-red-400"> · could not refresh: {error}</span>}
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={range}
            onValueChange={(v) => isRange(v) && setRange(v)}
          >
            {Object.keys(RANGES).map((r) => (
              <ToggleGroupItem key={r} value={r} className="px-3">{r}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent>
        {!data ? (
          <Skeleton className="h-56" />
        ) : empty ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            No reports in the last {range}.
          </p>
        ) : (
          <div className="grid gap-6 xl:grid-cols-2">
            <ChartSection title="CPU usage">{percentChart("cpu", "CPU usage")}</ChartSection>
            <ChartSection title="Memory usage">{percentChart("mem", "Memory usage")}</ChartSection>
            <ChartSection title="Load average" className="xl:col-span-2">
              <ChartContainer config={config} className="aspect-auto h-56 w-full">
                <LineChart data={data.points} margin={{ left: 0, right: 12, top: 12 }}>
                  <CartesianGrid vertical={false} />
                  {xAxis}
                  <YAxis width={40} tickLine={false} axisLine={false} />
                  {tooltip("")}
                  {(["load_1", "load_5", "load_15"] as const).map((k) => (
                    <Line key={k} dataKey={k} name={k} type="monotone" stroke={`var(--color-${k})`}
                      strokeWidth={k === "load_1" ? 2 : 1.5} dot={false} isAnimationActive={false} />
                  ))}
                </LineChart>
              </ChartContainer>
              <Legend />
            </ChartSection>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ChartSection({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <h4 className="mb-2 text-sm font-medium text-muted-foreground">{title}</h4>
      {children}
    </div>
  );
}

function Legend() {
  return (
    <div className="mt-2 flex justify-center gap-4 text-xs text-muted-foreground">
      {(["load_1", "load_5", "load_15"] as const).map((k) => (
        <span key={k} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ background: config[k].color }} />
          {config[k].label}
        </span>
      ))}
    </div>
  );
}
