import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/meta";
import { groupNames, iconChoices, iconFor, isLate, money, statusOf, sum, toneCount, useMonthSummary, type Category } from "@/lib/quittou";
import { DebtList, GlassCard, MonthSelector, PageHeader, ScopeSelector } from "@/components/quittou/ui";
import { Sheet } from "@/components/quittou/Sheet";

export const Route = createFileRoute("/_authenticated/app/categorias")({
  head: pageHead("Categorias", "Painel das categorias do casal: valores em aberto, pagos, participação no total e grupo estratégico."),
  component: CategoriesPage,
});

type Mode = { kind: "detail"; id: string } | { kind: "form"; cat: Category; isNew: boolean } | { kind: "delete"; id: string } | null;

function CategoriesPage() {
  const s = useMonthSummary();
  const [mode, setMode] = useState<Mode>(null);
  const rows = s.cats.map(c => {
    const items = s.inMonth.filter(d => d.category === c.name);
    return { c, items, open: sum(items.filter(d => !d.paid)), paid: sum(items.filter(d => d.paid)) };
  }).sort((a, b) => b.open - a.open || b.items.length - a.items.length);
  const top = rows[0] && rows[0].open > 0 ? rows[0] : null;
  const newCat = (): Category => ({ id: crypto.randomUUID(), name: "", icon: "Shapes", tone: 0, group: "Sem grupo" });

  return (
    <div className="page-stack">
      <PageHeader back title="Categorias" subtitle="Onde estão as dívidas do mês" action={<div className="flex flex-wrap gap-2"><MonthSelector /><button type="button" className="btn-primary px-5 inline-flex items-center gap-2" onClick={() => setMode({ kind: "form", cat: newCat(), isNew: true })}><Plus className="size-4" />Nova categoria</button></div>} />
      <ScopeSelector />
      <div className="kpi-grid">
        <div className="kpi kpi-pending"><small>Total em aberto</small><strong>{money(s.toPay)}</strong></div>
        <div className="kpi kpi-info"><small>Categorias</small><strong>{s.cats.length}</strong></div>
        <div className="kpi kpi-debt"><small>Maior gasto</small><strong>{top ? top.c.name : "—"}</strong></div>
        <div className="kpi kpi-plan"><small>Compromissos</small><strong>{s.inMonth.length}</strong></div>
      </div>
      <div className="cat-grid">
        {rows.map(({ c, items, open, paid }) => {
          const Icon = iconFor(c);
          const pct = s.toPay ? Math.round((open / s.toPay) * 100) : 0;
          return (
            <button key={c.id} type="button" className={`glass-md cat-tile cat-tone-${c.tone}`} onClick={() => setMode({ kind: "detail", id: c.id })}>
              <div className="flex items-center gap-3"><span className="cat-icon cat-icon-lg"><Icon className="size-5" /></span>
                <div className="min-w-0 text-left"><strong className="block truncate">{c.name}</strong><small className="text-muted-foreground">{c.group}</small></div>
                <span className="ml-auto text-sm font-bold text-muted-foreground">{pct}%</span></div>
              <p className="cat-open">{money(open)} <small>em aberto</small></p>
              <div className="bar"><span className="tone-fill" style={{ width: `${pct}%` }} /></div>
              <div className="flex justify-between text-sm text-muted-foreground mt-2"><span>{items.length} compromisso{items.length === 1 ? "" : "s"}</span><span>Pago {money(paid)}</span></div>
            </button>
          );
        })}
      </div>
      {mode?.kind === "detail" && <CategoryDetail id={mode.id} onClose={() => setMode(null)} onEdit={c => setMode({ kind: "form", cat: c, isNew: false })} onDelete={id => setMode({ kind: "delete", id })} />}
      {mode?.kind === "form" && <CategoryForm initial={mode.cat} isNew={mode.isNew} onClose={() => setMode(null)} />}
      {mode?.kind === "delete" && <CategoryDelete id={mode.id} onClose={() => setMode(null)} />}
    </div>
  );
}

function CategoryDetail({ id, onClose, onEdit, onDelete }: { id: string; onClose: () => void; onEdit: (c: Category) => void; onDelete: (id: string) => void }) {
  const s = useMonthSummary();
  const [f, setF] = useState("Todos");
  const c = s.cats.find(x => x.id === id);
  if (!c) return null;
  const items = s.inMonth.filter(d => d.category === c.name);
  const shown = items.filter(d => f === "Todos" || { Pago: "paid", Pendente: "pending", Atrasado: "late" }[f] === statusOf(d));
  return (
    <Sheet title={c.name} onClose={onClose}>
      <div className="mini-kpis">
        <div><small>Total</small><strong>{money(sum(items))}</strong></div>
        <div className="text-paid"><small>Pago</small><strong>{money(sum(items.filter(d => d.paid)))}</strong></div>
        <div className="text-pending"><small>Pendente</small><strong>{money(sum(items.filter(d => !d.paid && !isLate(d))))}</strong></div>
        <div className="text-late"><small>Atrasado</small><strong>{money(sum(items.filter(isLate)))}</strong></div>
      </div>
      <div className="chips my-4">{["Todos", "Pago", "Pendente", "Atrasado"].map(o => <button key={o} type="button" className={`chip ${f === o ? "is-active" : ""}`} onClick={() => setF(o)}>{o}</button>)}</div>
      <DebtList items={shown} empty="Nenhuma dívida aqui." />
      <div className="grid grid-cols-2 gap-2 mt-5">
        <button type="button" className="btn-glass inline-flex items-center justify-center gap-2" onClick={() => onEdit(c)}><Pencil className="size-4" />Editar</button>
        <button type="button" className="btn-glass inline-flex items-center justify-center gap-2 text-late" onClick={() => onDelete(c.id)}><Trash2 className="size-4" />Excluir categoria</button>
      </div>
    </Sheet>
  );
}

function CategoryForm({ initial, isNew, onClose }: { initial: Category; isNew: boolean; onClose: () => void }) {
  const { cats, saveCat } = useMonthSummary();
  const [c, setC] = useState(initial);
  const clash = cats.some(x => x.id !== c.id && x.name.trim().toLowerCase() === c.name.trim().toLowerCase());
  const ok = c.name.trim().length > 0 && !clash;
  return (
    <Sheet title={isNew ? "Nova categoria" : "Editar categoria"} onClose={onClose}>
      <div className="grid gap-4">
        <label className="flow-label">Nome<input className="field" autoFocus value={c.name} onChange={e => setC({ ...c, name: e.target.value })} placeholder="Ex.: Pets" /></label>
        {clash && <p className="text-sm text-late">Já existe uma categoria com esse nome.</p>}
        <div className="flow-label">Ícone<div className="icon-pick">{Object.entries(iconChoices).map(([k, Icon]) => <button key={k} type="button" aria-label={k} aria-pressed={c.icon === k} className={c.icon === k ? "is-active" : ""} onClick={() => setC({ ...c, icon: k })}><Icon className="size-5" /></button>)}</div></div>
        <div className="flow-label">Cor<div className="tone-pick">{Array.from({ length: toneCount }, (_, i) => <button key={i} type="button" aria-label={`Cor ${i + 1}`} aria-pressed={c.tone === i} className={`cat-tone-${i} ${c.tone === i ? "is-active" : ""}`} onClick={() => setC({ ...c, tone: i })} />)}</div></div>
        <div className="flow-label">Grupo estratégico<div className="chips">{groupNames.map(g => <button key={g} type="button" className={`chip ${c.group === g ? "is-active" : ""}`} onClick={() => setC({ ...c, group: g })}>{g}</button>)}</div></div>
        <button type="button" className="btn-primary" disabled={!ok} onClick={() => { saveCat({ ...c, name: c.name.trim() }); toast.success(isNew ? "Categoria criada" : "Categoria atualizada"); onClose(); }}>Salvar</button>
      </div>
    </Sheet>
  );
}

function CategoryDelete({ id, onClose }: { id: string; onClose: () => void }) {
  const { cats, debts, removeCat } = useMonthSummary();
  const c = cats.find(x => x.id === id);
  const others = cats.filter(x => x.id !== id);
  const [target, setTarget] = useState(others[0]?.name ?? "");
  if (!c) return null;
  const linked = debts.filter(d => d.category === c.name).length;
  const done = (moveTo?: string) => { removeCat(id, moveTo); toast.success("Categoria excluída"); onClose(); };
  return (
    <Sheet title="Excluir categoria" onClose={onClose}>
      {linked ? (
        <div className="grid gap-4">
          <p className="confirm-box">Esta categoria possui {linked} dívida{linked === 1 ? "" : "s"} vinculada{linked === 1 ? "" : "s"}. Mova-as para outra categoria antes de excluir.</p>
          <label className="flow-label">Mover para<select className="field" value={target} onChange={e => setTarget(e.target.value)}>{others.map(o => <option key={o.id}>{o.name}</option>)}</select></label>
          <button type="button" className="btn-danger" disabled={!target} onClick={() => done(target)}>Mover e excluir</button>
          <button type="button" className="btn-glass" onClick={onClose}>Cancelar exclusão</button>
        </div>
      ) : (
        <div className="grid gap-4">
          <p>Excluir “{c.name}”? Nenhuma dívida está vinculada a ela.</p>
          <button type="button" className="btn-danger" onClick={() => done()}>Excluir</button>
          <button type="button" className="btn-glass" onClick={onClose}>Cancelar</button>
        </div>
      )}
    </Sheet>
  );
}
