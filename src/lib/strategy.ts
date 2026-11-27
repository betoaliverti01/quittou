import { sum, type Debt } from "@/lib/quittou";

export type AxisStatus = "below" | "near" | "on" | "above";
export const statusText: Record<AxisStatus, string> = {
  below: "Abaixo da referência", near: "Próximo da referência", on: "Na referência", above: "Acima da referência",
};

export function axisStatus(diff: number): AxisStatus {
  if (diff > 1) return "above";
  if (diff >= -1) return "on";
  if (diff >= -5) return "near";
  return "below";
}

type G = { name: string; pct: number; cls: string };

/** Real share of each 50/30/20 axis, computed from each debt's own strategic axis (50/30/20 are only references). */
export function strategyOf<T extends G>(groups: T[], debts: Debt[]) {
  const rows = groups.map(g => ({ g, used: sum(debts.filter(d => d.axis === g.name)) }));
  const base = rows.reduce((a, r) => a + r.used, 0);
  return {
    base,
    rows: rows.map(({ g, used }) => {
      const real = base ? (used / base) * 100 : 0;
      const diff = real - g.pct;
      return { ...g, used, real, diff, status: base ? axisStatus(diff) : ("below" as AxisStatus) };
    }),
  };
}

export const fmtPct = (n: number) => `${Math.round(n)}%`;
export const fmtPp = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(Math.round(n))} p.p.`;
