import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/meta";
import { isLate, kinds, strategicAxes, money, statusOf, sum, useMonthSummary } from "@/lib/quittou";
import { DebtList, MetricCard, PageHeader, ScopeSelector } from "@/components/quittou/ui";

export const Route = createFileRoute("/_authenticated/app/dividas")({
  head: pageHead("Dívidas", "Todas as dívidas do casal com busca, filtros por pessoa, status, categoria e período."),
  component: DebtsPage,
});

function DebtsPage() {
  const s = useMonthSummary();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("Todos");
  const [cat, setCat] = useState("Todas");
  const [kind, setKind] = useState("Todos");
  const [axis, setAxisF] = useState("Todos");
  const [period, setPeriod] = useState("Este mês");
  const [order, setOrder] = useState("Vencimento");
  const [more, setMore] = useState(false);

  const base = period === "Este mês" ? s.inMonth : s.all;
  const list = base
    .filter(d => !q || d.title.toLowerCase().includes(q.toLowerCase()))
    .filter(d => status === "Todos" || { Pendente: "pending", Pago: "paid", Atrasado: "late" }[status] === statusOf(d))
    .filter(d => cat === "Todas" || d.category === cat)
    .filter(d => kind === "Todos" || d.kind === kind)
    .filter(d => axis === "Todos" || d.axis === axis)
    .sort((a, b) => (order === "Valor" ? b.amount - a.amount : a.due.localeCompare(b.due)));
  const open = base.filter(d => !d.paid);

  return (
    <div className="page-stack">
      <PageHeader title="Dívidas" subtitle={<>Total a pagar <strong className="text-foreground">{money(sum(open))}</strong></>} />
      <div className="metrics-3 metrics-glass max-md:!hidden">
        <MetricCard label="Em aberto" value={money(sum(open))} tone="pending" />
        <MetricCard label="Pago" value={money(sum(base.filter(d => d.paid)))} tone="paid" />
        <MetricCard label="Atrasado" value={money(sum(base.filter(isLate)))} tone="late" />
      </div>
      <div className="glass-md debt-filters">
        <div className="search"><Search className="size-4" /><Input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar dívida" aria-label="Buscar dívida" /></div>
        <ScopeSelector />
        <button type="button" className="section-link justify-self-start" aria-expanded={more} onClick={() => setMore(m => !m)}><SlidersHorizontal className="size-4" />{more ? "Ocultar filtros" : "Mostrar filtros"}</button>
        {more && (
          <div className="filters reveal">
            <select className="field" aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}>{["Todos", "Pendente", "Atrasado", "Pago"].map(o => <option key={o}>{o}</option>)}</select>
            <select className="field" aria-label="Categoria" value={cat} onChange={e => setCat(e.target.value)}><option>Todas</option>{s.cats.map(o => <option key={o.id}>{o.name}</option>)}</select>
            <select className="field" aria-label="Tipo" value={kind} onChange={e => setKind(e.target.value)}><option>Todos</option>{kinds.map(k => <option key={k.kind}>{k.kind}</option>)}</select>
            <select className="field" aria-label="Eixo estratégico" value={axis} onChange={e => setAxisF(e.target.value)}><option value="Todos">Todos os eixos</option>{strategicAxes.map(a => <option key={a}>{a}</option>)}</select>
            <select className="field" aria-label="Período" value={period} onChange={e => setPeriod(e.target.value)}>{["Este mês", "Todos os meses"].map(o => <option key={o}>{o}</option>)}</select>
            <select className="field" aria-label="Ordenar por" value={order} onChange={e => setOrder(e.target.value)}>{["Vencimento", "Valor"].map(o => <option key={o}>{o}</option>)}</select>
          </div>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{list.length} dívida{list.length === 1 ? "" : "s"}</p>
      <DebtList items={list} empty="Nenhuma dívida encontrada com esses filtros." />
    </div>
  );
}
