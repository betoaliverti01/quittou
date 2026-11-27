import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/meta";
import { brands, cardTones, money, sum, useMonthSummary, type Card } from "@/lib/quittou";
import { DebtList, EmptyState, MonthSelector, PageHeader, SectionHeader } from "@/components/quittou/ui";
import { Sheet } from "@/components/quittou/Sheet";

export const Route = createFileRoute("/_authenticated/app/cartoes")({
  head: pageHead("Cartões", "Cartões do casal com limite, fatura, fechamento e vencimento, sem contar nenhum valor duas vezes."),
  component: CardsPage,
});

function CardsPage() {
  const s = useMonthSummary();
  const [selId, setSelId] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);
  const [form, setForm] = useState<{ card: Card; isNew: boolean } | null>(null);
  const [del, setDel] = useState<Card | null>(null);
  const sel = s.cards.find(c => c.id === selId) ?? s.cards[0];
  const owed = (name: string) => sum(s.all.filter(d => d.card === name && !d.paid));
  const ownerName = (o: string) => (o === "Ambos" ? "Ambos" : s.personOf(o)?.name ?? o);
  const blank = (): Card => ({ id: crypto.randomUUID(), name: "", bank: "", brand: "Visa", digits: "", limit: 0, closingDay: 1, dueDay: 10, owner: "Ambos", tone: "card-green" });
  const items = sel ? s.inMonth.filter(d => d.card === sel.name) : [];

  return (
    <div className="page-stack">
      <PageHeader back title="Cartões" subtitle="Cada valor conta uma única vez no Total a pagar." action={<div className="flex flex-wrap gap-2"><MonthSelector /><button type="button" className="btn-primary px-5 inline-flex items-center gap-2" onClick={() => setForm({ card: blank(), isNew: true })}><Plus className="size-4" />Novo cartão</button></div>} />
      {!s.cards.length ? <EmptyState text="Nenhum cartão cadastrado." /> : <>
        <div className="card-rail" onScroll={e => { const el = e.currentTarget; const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1; setSlide(Math.round(el.scrollLeft / (w + 14))); }}>
          {s.cards.map(c => {
            const fatura = sum(s.inMonth.filter(d => d.card === c.name));
            return (
              <button key={c.id} type="button" onClick={() => setSelId(c.id)} aria-pressed={sel?.id === c.id} className={`credit-card ${c.tone} ${sel?.id === c.id ? "is-selected" : ""}`}>
                <span className="flex justify-between gap-2"><strong>{c.name}</strong><span>{c.brand}</span></span>
                <span className="text-sm opacity-80">{c.bank} · {ownerName(c.owner)}</span>
                <span className="mt-auto text-sm opacity-80">Fatura atual</span>
                <span className="text-2xl font-extrabold tabular-nums">{money(fatura)}</span>
                <span className="flex justify-between text-sm opacity-80"><span>•••• {c.digits}</span><span>Fecha {c.closingDay} · vence {c.dueDay}</span></span>
              </button>
            );
          })}
        </div>
        {s.cards.length > 1 && <div className="pager-dots" aria-hidden>{s.cards.map((c, i) => <span key={c.id} className={i === Math.min(slide, s.cards.length - 1) ? "is-active" : ""} />)}</div>}
        {sel && <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-glass px-5 inline-flex items-center gap-2" onClick={() => setForm({ card: sel, isNew: false })}><Pencil className="size-4" />Editar cartão</button>
            <button type="button" className="btn-glass px-5 inline-flex items-center gap-2 text-late" onClick={() => setDel(sel)}><Trash2 className="size-4" />Excluir cartão</button>
          </div>
          <div className="kpi-grid kpi-grid-3">
            <div className="kpi kpi-info"><small>Limite</small><strong>{money(sel.limit)}</strong></div>
            <div className="kpi kpi-pending"><small>Utilizado</small><strong>{money(owed(sel.name))}</strong></div>
            <div className="kpi kpi-paid"><small>Disponível</small><strong>{money(Math.max(0, sel.limit - owed(sel.name)))}</strong></div>
            <div className="kpi kpi-debt"><small>Fatura do mês</small><strong>{money(sum(items))}</strong></div>
            <div className="kpi kpi-plan"><small>Fechamento</small><strong>Dia {sel.closingDay}</strong></div>
            <div className="kpi kpi-plan"><small>Vencimento</small><strong>Dia {sel.dueDay}</strong></div>
          </div>
          <div className="two-col">
            <section><SectionHeader title="Compras" /><DebtList items={items.filter(d => d.kind !== "Assinatura" && !d.installment)} empty="Nenhuma compra neste mês." /></section>
            <section><SectionHeader title="Parcelas" /><DebtList items={items.filter(d => d.installment)} empty="Nenhuma parcela neste mês." /></section>
            <section><SectionHeader title="Assinaturas vinculadas" /><DebtList items={items.filter(d => d.kind === "Assinatura")} empty="Nenhuma assinatura neste cartão." /></section>
            <section><SectionHeader title="Compromissos futuros" /><DebtList items={s.all.filter(d => d.card === sel.name && !d.paid && d.due > `${s.monthKey}-31`).slice(0, 5)} empty="Nada programado." /></section>
          </div>
        </>}
      </>}
      {form && <CardForm initial={form.card} isNew={form.isNew} onClose={() => setForm(null)} onSaved={id => setSelId(id)} />}
      {del && <CardDelete card={del} onClose={() => setDel(null)} />}
    </div>
  );
}

function CardForm({ initial, isNew, onClose, onSaved }: { initial: Card; isNew: boolean; onClose: () => void; onSaved: (id: string) => void }) {
  const { cards, saveCard, people } = useMonthSummary();
  const [c, setC] = useState(initial);
  const set = <K extends keyof Card>(k: K, v: Card[K]) => setC(x => ({ ...x, [k]: v }));
  const clash = cards.some(x => x.id !== c.id && x.name.trim().toLowerCase() === c.name.trim().toLowerCase());
  const day = (v: string) => Math.max(1, Math.min(31, Number(v) || 1));
  const ok = c.name.trim() && !clash && /^\d{4}$/.test(c.digits);
  return (
    <Sheet title={isNew ? "Novo cartão" : "Editar cartão"} onClose={onClose}>
      <div className="grid gap-3">
        <div className="grid grid-cols-2 gap-3">
          <label className="flow-label">Nome do cartão<input className="field" value={c.name} onChange={e => set("name", e.target.value)} placeholder="Ex.: Nubank" /></label>
          <label className="flow-label">Banco<input className="field" value={c.bank} onChange={e => set("bank", e.target.value)} placeholder="Ex.: Nubank" /></label>
          <label className="flow-label">Bandeira<select className="field" value={c.brand} onChange={e => set("brand", e.target.value)}>{brands.map(b => <option key={b}>{b}</option>)}</select></label>
          <label className="flow-label">Últimos 4 dígitos<input className="field" inputMode="numeric" maxLength={4} value={c.digits} onChange={e => set("digits", e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="0000" /></label>
          <label className="flow-label">Limite (R$)<input className="field" inputMode="decimal" value={c.limit || ""} onChange={e => set("limit", Number(e.target.value.replace(",", ".")) || 0)} placeholder="0" /></label>
          <label className="flow-label">Responsável<select className="field" value={c.owner} onChange={e => set("owner", e.target.value as Card["owner"])}>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}<option value="Ambos">Ambos</option></select></label>
          <label className="flow-label">Dia de fechamento<input className="field" type="number" min={1} max={31} value={c.closingDay} onChange={e => set("closingDay", day(e.target.value))} /></label>
          <label className="flow-label">Dia de vencimento<input className="field" type="number" min={1} max={31} value={c.dueDay} onChange={e => set("dueDay", day(e.target.value))} /></label>
        </div>
        <div className="flow-label">Cor<div className="tone-pick">{cardTones.map(t => <button key={t} type="button" aria-label={t} aria-pressed={c.tone === t} className={`${t} ${c.tone === t ? "is-active" : ""}`} onClick={() => set("tone", t)} />)}</div></div>
        {clash && <p className="text-sm text-late">Já existe um cartão com esse nome.</p>}
        <p className="form-note">Guardamos apenas os 4 últimos dígitos. Nunca informe o número completo ou o código de segurança.</p>
        <button type="button" className="btn-primary" disabled={!ok} onClick={() => { saveCard({ ...c, name: c.name.trim(), bank: c.bank.trim() || c.name.trim() }); onSaved(c.id); toast.success(isNew ? "Cartão cadastrado" : "Cartão atualizado"); onClose(); }}>Salvar</button>
      </div>
    </Sheet>
  );
}

function CardDelete({ card, onClose }: { card: Card; onClose: () => void }) {
  const { cards, debts, removeCard } = useMonthSummary();
  const others = cards.filter(c => c.id !== card.id);
  const [target, setTarget] = useState(others[0]?.name ?? "");
  const linked = debts.filter(d => d.card === card.name);
  const subs = new Set(linked.filter(d => d.kind === "Assinatura").map(d => d.groupId)).size;
  const done = (mode: "unlink" | { moveTo: string }) => { removeCard(card.id, mode); toast.success("Cartão excluído"); onClose(); };
  return (
    <Sheet title={`Excluir ${card.name}`} onClose={onClose}>
      {linked.length ? (
        <div className="grid gap-3">
          <p className="confirm-box">Este cartão tem {linked.length} lançamento{linked.length === 1 ? "" : "s"} vinculado{linked.length === 1 ? "" : "s"}{subs ? `, incluindo ${subs} assinatura${subs === 1 ? "" : "s"}` : ""}. Nenhuma dívida será apagada.</p>
          {others.length > 0 && <>
            <label className="flow-label">Mover para outro cartão<select className="field" value={target} onChange={e => setTarget(e.target.value)}>{others.map(o => <option key={o.id}>{o.name}</option>)}</select></label>
            <button type="button" className="btn-primary" onClick={() => done({ moveTo: target })}>Mover e excluir</button>
          </>}
          <button type="button" className="btn-danger" onClick={() => done("unlink")}>Remover vínculo e excluir</button>
          <button type="button" className="btn-glass" onClick={onClose}>Cancelar</button>
        </div>
      ) : (
        <div className="grid gap-3">
          <p>Excluir o cartão {card.name}? Nenhuma dívida está vinculada a ele.</p>
          <button type="button" className="btn-danger" onClick={() => done("unlink")}>Excluir</button>
          <button type="button" className="btn-glass" onClick={onClose}>Cancelar</button>
        </div>
      )}
    </Sheet>
  );
}
