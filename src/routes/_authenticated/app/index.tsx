import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronRight } from "lucide-react";
import { iconFor, isLate, money, sum, useMonthSummary } from "@/lib/quittou";
import { PersonCard, DebtList, GlassCard, MonthSelector, SectionHeader, shortMonth } from "@/components/quittou/ui";
import { MonthCalendar, useDaySelection } from "@/components/quittou/Calendar";
import { AxisCompact } from "@/components/quittou/Strategy";
import { strategyOf } from "@/lib/strategy";

export const Route = createFileRoute("/_authenticated/app/")({
  head: () => ({
    meta: [
      { title: "Quittou — Dívidas do casal" },
      { name: "description", content: "Organize as dívidas do casal por categoria, responsável e vencimento e veja quanto ainda falta pagar." },
      { property: "og:title", content: "Quittou — Dívidas do casal" },
      { property: "og:description", content: "Organize as dívidas do casal por categoria, responsável e vencimento e veja quanto ainda falta pagar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const s = useMonthSummary();
  const [selected, setSelected] = useState<string | null>(null);
  // Home calendar has its own swipeable view: Juntos, then each person.
  const views = [{ id: "Juntos", label: "Juntos" }, ...s.people.map(p => ({ id: p.id, label: p.nickname || p.name }))];
  const [view, setView] = useState(0);
  const touchX = useRef<number | null>(null);
  const vId = views[view]?.id ?? "Juntos";
  const calAll = vId === "Juntos" ? s.live : s.live.filter(d => d.owner === vId);
  const calMonth = calAll.filter(d => d.due.startsWith(s.monthKey));
  const { selKey, dayDebts } = useDaySelection(calAll, calMonth, s.monthKey, selected);
  const swipe = (dir: number) => setView(v => (v + dir + views.length) % views.length);
  const me = s.people.find(p => p.id === s.currentUserId);

  // The couple block always shows both people together, whatever filter is active below it.
  const joint = s.live.filter(d => d.due.startsWith(s.monthKey));
  const jUnpaid = joint.filter(d => !d.paid);
  const j = { toPay: sum(jUnpaid), paid: sum(joint.filter(d => d.paid)), late: sum(joint.filter(isLate)), pending: sum(jUnpaid.filter(d => !isLate(d))), total: sum(joint) };

  const catTotals = s.cats.map(c => ({ c, total: sum(s.pending.filter(d => d.category === c.name)) })).filter(g => g.total > 0).sort((a, b) => b.total - a.total);
  const topCats = catTotals.slice(0, 4);
  const strat = strategyOf(s.groups, s.inMonth);

  return (
    <div className="page-stack">
      <header className="home-head">
        <p className="page-kicker truncate min-w-0">Olá, {me?.nickname || me?.name}</p>
        <div className="home-controls"><MonthSelector /></div>
      </header>

      <div className="home-dash">
        <section className="hero-card a-total">
          <span className="hero-chip">Juntos</span>
          <p className="hero-label">Total a pagar</p>
          <p className="hero-total">{money(j.toPay)}</p>
          <div className="hero-stats">
            <span><small>Pago</small><strong>{money(j.paid)}</strong></span>
            <span><small>Pendente</small><strong>{money(j.pending)}</strong></span>
            <span><small>Em atraso</small><strong>{money(j.late)}</strong></span>
            <span><small>Total do mês</small><strong>{money(j.total)}</strong></span>
          </div>
        </section>

        <div className="a-people people-pair">
          {s.people.map(p => {
            const st = s.personStats(p.id);
            return <PersonCard key={p.id} person={p} {...st} dim={s.scope !== "Juntos" && s.scope !== p.id} picked={s.scope === p.id} onClick={() => s.setScope(s.scope === p.id ? "Juntos" : p.id)} />;
          })}
        </div>

        <GlassCard className="a-cal p-5 md:p-6">
          <div className="section-head"><h2>Calendário <small className="head-month">{shortMonth(s.month)}</small></h2><Link to="/app/calendario" className="icon-link" aria-label="Abrir calendário"><ChevronRight className="size-5" /></Link></div>
          <div className="home-cal-body">
            <div onTouchStart={e => { touchX.current = e.touches[0]?.clientX ?? null; }}
              onTouchEnd={e => { const x0 = touchX.current; const x1 = e.changedTouches[0]?.clientX; touchX.current = null; if (x0 != null && x1 != null && Math.abs(x1 - x0) > 40) swipe(x1 < x0 ? 1 : -1); }}>
              <p className="cal-view-label">{views[view]?.label}</p>
              <MonthCalendar compact month={s.month} all={calAll} selKey={selKey} onSelect={setSelected} />
              <div className="pager-dots" role="tablist" aria-label="Visualização do calendário">
                {views.map((v, i) => <button key={v.id} type="button" role="tab" aria-selected={i === view} aria-label={v.label} className={i === view ? "is-active" : ""} onClick={() => setView(i)} />)}
              </div>
            </div>
            {dayDebts.length > 0 && (
              <div className="day-panel reveal">
                <div className="day-head">
                  <div><p className="capitalize font-bold">{format(parseISO(selKey), "EEEE, d 'de' MMMM", { locale: ptBR })}</p>
                    <p className="text-sm text-muted-foreground">{dayDebts.length} compromisso{dayDebts.length === 1 ? "" : "s"}</p></div>
                  <p className="day-total">{money(sum(dayDebts))}</p>
                </div>
                <DebtList items={dayDebts.slice(0, 3)} showDate={false} />
                {dayDebts.length > 3 && <p className="text-sm text-muted-foreground mt-2">+ {dayDebts.length - 3} compromisso{dayDebts.length - 3 === 1 ? "" : "s"}</p>}
                {dayDebts.length > 3 && <Link to="/app/calendario" className="text-sm font-semibold text-primary mt-2 inline-block">Ver calendário completo</Link>}
              </div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="a-strat p-5 strategy-card">
          <div className="section-head"><h2>Resumo Estratégico</h2><Link to="/app/planejamento" className="icon-link" aria-label="Abrir planejamento"><ChevronRight className="size-5" /></Link></div>
          <div className="grid gap-4">
            {strat.rows.map(r => <AxisCompact key={r.name} name={r.name} cls={r.cls} real={r.real} pct={r.pct} status={r.status} />)}
          </div>
        </GlassCard>

        <section className="a-next">
          <SectionHeader title="Próximos vencimentos" to="/app/dividas" linkLabel="Ver todas" />
          <DebtList items={s.pending.slice(0, 4)} empty="Tudo quitado neste mês." />
        </section>

        <section className="a-cats">
          <SectionHeader title="Principais categorias" to="/app/categorias" linkLabel="Ver todas" />
          <GlassCard className="p-5 grid gap-4">
            {topCats.length ? topCats.map(g => {
              const Icon = iconFor(g.c);
              const pct = s.toPay ? Math.round((g.total / s.toPay) * 100) : 0;
              return (
                <div key={g.c.id} className={`flex items-center gap-3 cat-tone-${g.c.tone}`}>
                  <span className="cat-icon"><Icon className="size-4" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2 text-sm"><span className="font-semibold">{g.c.name}</span><span><span className="text-muted-foreground mr-2">{pct}%</span><span className="font-bold tabular-nums">{money(g.total)}</span></span></div>
                    <div className="bar"><span className="tone-fill" style={{ width: `${pct}%` }} /></div>
                  </div>
                </div>
              );
            }) : <p className="text-sm text-muted-foreground">Nenhuma conta em aberto.</p>}
          </GlassCard>
        </section>
      </div>
    </div>
  );
}
