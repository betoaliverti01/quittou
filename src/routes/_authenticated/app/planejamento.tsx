import { createFileRoute } from "@tanstack/react-router";
import { addMonths, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { pageHead } from "@/lib/meta";
import { money, useMonthSummary } from "@/lib/quittou";
import { fmtPct, fmtPp, strategyOf } from "@/lib/strategy";
import { GlassCard, MonthSelector, PageHeader, ScopeSelector, SectionHeader } from "@/components/quittou/ui";
import { AxisBar, AxisStatusBadge } from "@/components/quittou/Strategy";

export const Route = createFileRoute("/_authenticated/app/planejamento")({
  head: pageHead("Planejamento 50/30/20", "Compare a distribuição real das dívidas do mês com a referência 50/30/20: necessidades, desejos e investimento."),
  component: PlanningPage,
});

function PlanningPage() {
  const s = useMonthSummary();
  const strat = strategyOf(s.groups, s.inMonth);
  const paidStrat = strategyOf(s.groups, s.inMonth.filter(d => d.paid));
  const months = [-5, -4, -3, -2, -1, 0].map(o => {
    const m = addMonths(s.month, o);
    const key = format(m, "yyyy-MM");
    return { label: format(m, "MMM yy", { locale: ptBR }), ...strategyOf(s.groups, s.all.filter(d => d.due.startsWith(key))) };
  });

  return (
    <div className="page-stack">
      <PageHeader back title="Planejamento 50/30/20" action={<MonthSelector />} />
      <ScopeSelector />

      <div className="plan-charts">
        <GlassCard className="p-5">
          <SectionHeader title="Distribuição atual" />
          <Donut rows={strat.rows} base={strat.base} />
        </GlassCard>
        <GlassCard className="p-5">
          <SectionHeader title="Atual x referência" />
          <div className="grid gap-4">
            {strat.rows.map(g => (
              <div key={g.name} className={g.cls}>
                <div className="flex justify-between text-sm font-bold"><span>{g.name}</span><span className="tabular-nums">{fmtPct(g.real)} <span className="text-muted-foreground font-medium">/ ref. {g.pct}%</span></span></div>
                <div className="cmp-bar"><span className="group-fill" style={{ width: `${Math.min(100, g.real)}%` }} /><i style={{ left: `${g.pct}%` }} title={`Referência ${g.pct}%`} /></div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {strat.rows.map(g => (
          <GlassCard key={g.name} className={`p-6 budget-card ${g.cls}`}>
            <div className="flex items-center justify-between"><span className="budget-pct">{fmtPct(g.real)}</span><span className="group-icon"><g.icon className="size-5" /></span></div>
            <h3 className="budget-name">{g.name}</h3>
            <div className="mt-2"><AxisStatusBadge status={g.status} /></div>
            <AxisBar big real={g.real} ref={g.pct} />
            <dl className="budget-figures">
              <div><dt>Atual</dt><dd>{fmtPct(g.real)}</dd></div>
              <div><dt>Referência</dt><dd>{g.pct}%</dd></div>
              <div><dt>Diferença</dt><dd>{fmtPp(g.diff)}</dd></div>
              <div><dt>Valor</dt><dd>{money(g.used)}</dd></div>
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">{g.cats.join(" · ") || "Nenhuma categoria neste eixo"}</p>
          </GlassCard>
        ))}
      </div>

      <section>
        <SectionHeader title="Evolução do mês" note={`Quitado ${money(paidStrat.base)} de ${money(strat.base)}`} />
        <GlassCard className="p-5 grid gap-4">
          {strat.rows.map((g, i) => {
            const paid = paidStrat.rows[i]!.used;
            return (
              <div key={g.name} className={g.cls}>
                <div className="flex justify-between text-sm"><span className="font-bold">{g.name}</span><span className="tabular-nums">{money(paid)} de {money(g.used)}</span></div>
                <div className="bar"><span className="group-fill" style={{ width: `${g.used ? (paid / g.used) * 100 : 0}%` }} /></div>
              </div>
            );
          })}
        </GlassCard>
      </section>

      <section>
        <SectionHeader title="Evolução do planejamento" note="Últimos 6 meses" />
        <GlassCard className="p-5 overflow-x-auto no-scrollbar"><Evolution months={months} /></GlassCard>
      </section>
    </div>
  );
}

type Row = { name: string; cls: string; real: number; used: number };

function Donut({ rows, base }: { rows: Row[]; base: number }) {
  const r = 52, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 140 140" className="donut" role="img" aria-label="Distribuição atual por eixo">
        <circle cx="70" cy="70" r={r} className="donut-track" />
        {base > 0 && rows.map(g => {
          const len = (g.real / 100) * c; const off = acc; acc += len;
          return <circle key={g.name} cx="70" cy="70" r={r} className={`donut-seg ${g.cls}`} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-off} />;
        })}
      </svg>
      <div className="donut-center"><small>Total analisado</small><strong>{money(base)}</strong></div>
      <ul className="donut-legend">{rows.map(g => <li key={g.name} className={g.cls}><i className="dot group-dot" />{g.name}<strong>{fmtPct(g.real)}</strong></li>)}</ul>
    </div>
  );
}

function Evolution({ months }: { months: { label: string; base: number; rows: Row[] }[] }) {
  const W = 520, H = 180, pad = 24, step = (W - pad * 2) / (months.length - 1);
  const y = (v: number) => H - pad - (v / 100) * (H - pad * 2);
  const names = months[0]?.rows ?? [];
  return (
    <div className="evo">
      <svg viewBox={`0 0 ${W} ${H}`} className="evo-svg" role="img" aria-label="Evolução dos eixos nos últimos 6 meses">
        {[0, 50, 100].map(v => <line key={v} x1={pad} x2={W - pad} y1={y(v)} y2={y(v)} className="evo-grid" />)}
        {names.map((g, i) => (
          <g key={g.name} className={g.cls}>
            <polyline className="evo-line" points={months.map((m, k) => `${pad + k * step},${y(m.base ? m.rows[i]!.real : 0)}`).join(" ")} />
            {months.map((m, k) => <circle key={k} className="evo-pt" cx={pad + k * step} cy={y(m.base ? m.rows[i]!.real : 0)} r="3.5" />)}
          </g>
        ))}
        {months.map((m, k) => <text key={m.label} x={pad + k * step} y={H - 4} textAnchor="middle" className="evo-label">{m.label}</text>)}
      </svg>
      <ul className="donut-legend evo-legend">{names.map(g => <li key={g.name} className={g.cls}><i className="dot group-dot" />{g.name}</li>)}</ul>
    </div>
  );
}
