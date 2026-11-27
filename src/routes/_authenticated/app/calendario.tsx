import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { pageHead } from "@/lib/meta";
import { money, sum, useMonthSummary } from "@/lib/quittou";
import { DebtList, GlassCard, MonthSelector, PageHeader, ScopeSelector, SectionHeader } from "@/components/quittou/ui";
import { MonthCalendar, useDaySelection } from "@/components/quittou/Calendar";

export const Route = createFileRoute("/_authenticated/app/calendario")({
  head: pageHead("Calendário", "Veja os vencimentos das dívidas do casal dia a dia, com status de pago, pendente e atrasado."),
  component: CalendarPage,
});

function CalendarPage() {
  const s = useMonthSummary();
  const [selected, setSelected] = useState<string | null>(null);
  const { selKey, dayDebts } = useDaySelection(s.all, s.inMonth, s.monthKey, selected);

  return (
    <div className="page-stack">
      <PageHeader title="Calendário" subtitle="Vencimentos do mês" action={<MonthSelector />} />
      <ScopeSelector />
      <div className="cal-layout">
        <GlassCard className="p-5 md:p-7">
          <MonthCalendar month={s.month} all={s.all} selKey={selKey} onSelect={setSelected} />
        </GlassCard>
        <div className="grid gap-5 content-start">
          {dayDebts.length > 0 && (
            <section className="day-panel reveal">
              <div className="day-head"><p className="capitalize font-bold">{format(parseISO(selKey), "EEEE, d 'de' MMMM", { locale: ptBR })}</p><p className="day-total">{money(sum(dayDebts))}</p></div>
              <DebtList items={dayDebts} showDate={false} />
            </section>
          )}
          <section>
            <SectionHeader title="Próximos vencimentos" note={`${s.pending.length} pendente${s.pending.length === 1 ? "" : "s"}`} />
            <DebtList items={s.pending.filter(d => !selKey || d.due >= selKey).slice(0, 4)} empty="Nada mais a vencer neste mês." />
          </section>
        </div>
      </div>
    </div>
  );
}
