import { fmtPct, statusText, type AxisStatus } from "@/lib/strategy";

export function AxisBar({ real, ref, big }: { real: number; ref: number; big?: boolean }) {
  return (
    <div className={`axis-bar ${big ? "axis-bar-lg" : ""}`}>
      <span className="group-fill" style={{ width: `${Math.min(100, real)}%` }} />
      <i className="axis-ref" style={{ left: `${ref}%` }} aria-label={`Referência ${ref}%`} />
    </div>
  );
}

export function AxisStatusBadge({ status }: { status: AxisStatus }) {
  return <em className={`axis-status axis-${status}`}>{statusText[status]}</em>;
}

export function AxisCompact({ name, cls, real, pct, status }: { name: string; cls: string; real: number; pct: number; status: AxisStatus }) {
  return (
    <div className={`strategy-row ${cls}`}>
      <span className="strategy-pct">{fmtPct(real)}</span>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center gap-2 flex-wrap">
          <span className="font-bold">{name}</span>
          <AxisStatusBadge status={status} />
        </div>
        <AxisBar real={real} ref={pct} />
        <p className="text-xs text-muted-foreground mt-1">Referência {pct}%</p>
      </div>
    </div>
  );
}
