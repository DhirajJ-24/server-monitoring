import type { ReactNode } from "react";

/** A small label/value pair used in the server header. */
export function InfoItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm font-medium tabular-nums">{children}</div>
    </div>
  );
}
