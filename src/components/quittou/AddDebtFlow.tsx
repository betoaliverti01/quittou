import { useEffect, useMemo, useState, type ReactNode } from "react";
import { addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowLeft, Check, Users, X } from "lucide-react";
import { toast } from "sonner";
import { axisCls, iconFor, methods, money, strategicAxes, toAxis, useQuittou, type Debt, type Kind, type Owner, type StrategicAxis } from "@/lib/quittou";

type Who = Owner | "Dividir";
type Form = {
  title: string; amount: string; category: string; axis: StrategicAxis | ""; axisScope: "one" | "next"; due: string; who: Who; split: "50/50" | "Valores"; betoShare: string;
  method: string; card: string; recurrence: string; interval: string; parcelado: boolean; installments: string; note: string; reminder: string;
};
type Step = "nome" | "valor" | "categoria" | "eixo" | "vencimento" | "responsavel" | "pagamento" | "recorrencia" | "parcelas" | "extras" | "resumo";

const today = () => format(new Date(), "yyyy-MM-dd");
const blank = (): Form => ({ title: "", amount: "", category: "", axis: "", axisScope: "one", due: today(), who: "", split: "50/50", betoShare: "", method: "", card: "", recurrence: "Nenhuma", interval: "2", parcelado: false, installments: "2", note: "", reminder: "Nenhum" });
const parseMoney = (v: string) => Number(v.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".")) || 0;
const kindFor = (cat: string, n: number): Kind =>
  cat === "Assinaturas" ? "Assinatura" : cat === "Empréstimos" ? "Empréstimo/dívida" : cat === "Cartões" ? "Cartão" : n > 1 ? "Parcela" : cat === "Compras" ? "Compra" : "Conta a pagar";
const recurLabel = (f: Form) => (f.recurrence === "Personalizada" ? `A cada ${f.interval} meses` : f.recurrence === "Nenhuma" ? "Não se repete" : f.recurrence);
const longDate = (iso: string) => format(parseISO(iso), "d 'de' MMMM 'de' yyyy", { locale: ptBR });

/** Recurrence makes sense for bills that come back; installments for purchases and loans. */
const asksRecurrence = (f: Form) => !f.parcelado && !["Empréstimos", "Compras"].includes(f.category);
const asksInstallments = (f: Form) => f.recurrence === "Nenhuma" && (["Compras", "Empréstimos", "Cartões"].includes(f.category) || f.method === "Cartão de crédito") && f.category !== "Assinaturas";

function buildDebts(f: Form, ids: string[]): Debt[] {
  const total = parseMoney(f.amount);
  const n = f.parcelado ? Math.max(2, Math.min(48, Number(f.installments) || 2)) : 1;
  const base = parseISO(f.due);
  const dates: Date[] = n > 1 ? Array.from({ length: n }, (_, i) => addMonths(base, i))
    : f.recurrence === "Mensal" ? Array.from({ length: 12 }, (_, i) => addMonths(base, i))
    : f.recurrence === "Semanal" ? Array.from({ length: 12 }, (_, i) => addWeeks(base, i))
    : f.recurrence === "Anual" ? [base, addMonths(base, 12)]
    : f.recurrence === "Personalizada" ? Array.from({ length: 6 }, (_, i) => addMonths(base, i * Math.max(1, Number(f.interval) || 1)))
    : [base];
  const [a, b] = [ids[0] ?? "", ids[1] ?? ""];
  const aAmt = f.split === "50/50" ? total / 2 : Math.min(total, parseMoney(f.betoShare));
  const shares: [Owner, number][] = f.who === "Dividir" ? [[a, aAmt], [b, total - aAmt]] : [[f.who, total]];
  const kind = kindFor(f.category, n);
  const now = Date.now();
  const card = f.method === "Cartão de crédito" ? f.card : "Nenhum";
  return shares.filter(([, v]) => v > 0).flatMap(([owner, value]) => {
    const groupId = crypto.randomUUID();
    return dates.map((d, i) => ({
      id: crypto.randomUUID(), groupId, title: f.title.trim(), kind, category: f.category, axis: (f.axis || "Necessidades") as StrategicAxis, owner,
      amount: Math.round((value / n) * 100) / 100, due: format(d, "yyyy-MM-dd"), method: f.method,
      installment: n > 1 ? { n: i + 1, of: n } : undefined, recurrence: f.recurrence === "Personalizada" ? `A cada ${f.interval} meses` : f.recurrence,
      card, paid: false, createdAt: now + i, subStatus: kind === "Assinatura" ? "Ativa" as const : undefined,
      note: f.note.trim() || undefined, reminder: f.reminder !== "Nenhum" ? f.reminder : undefined,
    }));
  });
}

const axisInfo: Record<StrategicAxis, string> = {
  Necessidades: "Essenciais: moradia, energia, alimentação, saúde",
  Desejos: "Escolhas: streaming, lazer, compras, restaurantes",
  Investimento: "Construção financeira: reserva, metas, educação",
};

function Choice({ active, onClick, children, className = "" }: { active: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return <button type="button" aria-pressed={active} onClick={onClick} className={`choice ${active ? "is-active" : ""} ${className}`}>{children}{active && <Check className="choice-check size-4" />}</button>;
}

export function AddDebtFlow() {
  const { sheet, closeSheet, addMany, update, setAxis, debts, cats, cards, people, currentUserId } = useQuittou();
  const editing = sheet.editing;
  const [f, setF] = useState<Form>(blank);
  const [step, setStep] = useState<Step>("nome");
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(x => ({ ...x, [k]: v }));

  useEffect(() => {
    if (!sheet.open) return;
    if (editing) {
      setF({ ...blank(), title: editing.title, amount: String(editing.amount).replace(".", ","), category: editing.category, axis: editing.axis, due: editing.due, who: editing.owner, method: editing.method, card: editing.card === "Nenhum" ? (cards[0]?.name ?? "") : editing.card, recurrence: editing.recurrence.startsWith("A cada") ? "Personalizada" : editing.recurrence, interval: editing.recurrence.match(/\d+/)?.[0] ?? "2", parcelado: !!editing.installment, installments: String(editing.installment?.of ?? 2), note: editing.note ?? "", reminder: editing.reminder ?? "Nenhum" });
      setStep("resumo");
    } else { setF({ ...blank(), who: currentUserId, card: cards[0]?.name ?? "", category: sheet.category ?? "" }); setStep("nome"); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet.open, editing]);

  const steps = useMemo<Step[]>(() => {
    const list: Step[] = ["nome", "valor", "categoria", "eixo", "vencimento", "responsavel", "pagamento"];
    if (editing ? !editing.installment : asksRecurrence(f)) list.push("recorrencia");
    if (editing ? !!editing.installment : asksInstallments(f)) list.push("parcelas");
    list.push("extras", "resumo");
    return list;
  }, [f, editing]);

  if (!sheet.open) return null;
  const idx = Math.max(0, steps.indexOf(step));
  const total = parseMoney(f.amount);
  const canNext: Record<Step, boolean> = {
    nome: f.title.trim().length > 0, valor: total > 0, categoria: !!f.category, eixo: !!f.axis, vencimento: !!f.due,
    responsavel: (!!f.who && f.who !== "Dividir") || f.split === "50/50" || (parseMoney(f.betoShare) > 0 && parseMoney(f.betoShare) < total),
    pagamento: !!f.method && (f.method !== "Cartão de crédito" || !!f.card), recorrencia: true, parcelas: true, extras: true, resumo: true,
  };
  const next = () => canNext[step] && setStep(steps[Math.min(idx + 1, steps.length - 1)]!);
  const back = () => (idx > 0 ? setStep(steps[idx - 1]!) : closeSheet());
  const pick = <K extends keyof Form>(k: K, v: Form[K], auto = true) => { set(k, v); if (auto) setTimeout(() => setStep(s => { const i = steps.indexOf(s); return steps[Math.min(i + 1, steps.length - 1)]!; }), 180); };

  const save = () => {
    if (editing) {
      update(editing.id, { title: f.title.trim(), amount: total, category: f.category, axis: (f.axis || editing.axis) as StrategicAxis, owner: f.who === "Dividir" ? editing.owner : f.who, due: f.due, method: f.method, card: f.method === "Cartão de crédito" ? f.card : "Nenhum", note: f.note.trim() || undefined, reminder: f.reminder !== "Nenhum" ? f.reminder : undefined,
        recurrence: editing.installment ? editing.recurrence : recurLabel(f) === "Não se repete" ? "Nenhuma" : recurLabel(f),
        installment: editing.installment ? { n: Math.min(editing.installment.n, Math.max(2, Number(f.installments) || 2)), of: Math.max(2, Number(f.installments) || 2) } : undefined });
      if (f.axis && f.axisScope === "next" && f.axis !== editing.axis) setAxis(later.map(x => x.id), f.axis);
      toast.success("Dívida atualizada");
    } else {
      const created = buildDebts(f, people.map(p => p.id));
      addMany(created);
      toast.success("Dívida adicionada", { description: `${f.title.trim()} · ${money(total)}${created.length > 1 ? ` · ${created.length} lançamentos` : ""}` });
    }
    closeSheet();
  };

  const later = editing ? debts.filter(x => x.groupId === editing.groupId && x.id !== editing.id && x.due >= editing.due) : [];
  const nm = (i: number) => people[i]?.nickname || people[i]?.name || "";
  const quickDates: [string, string][] = [
    ["Hoje", today()], ["Amanhã", format(addDays(new Date(), 1), "yyyy-MM-dd")],
    ["Esta semana", format(endOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd")], ["Este mês", format(endOfMonth(new Date()), "yyyy-MM-dd")],
  ];
  const ownerLabel = f.who === "Dividir" ? (f.split === "50/50" ? `${nm(0)} e ${nm(1)} (50/50)` : `${nm(0)} ${money(parseMoney(f.betoShare))} · ${nm(1)} ${money(total - parseMoney(f.betoShare))}`) : (people.find(p => p.id === f.who)?.nickname || people.find(p => p.id === f.who)?.name || "Sem responsável");

  const body: Record<Step, ReactNode> = {
    nome: <><h3 className="flow-q">Qual dívida você quer adicionar?</h3>
      <input className="flow-input" autoFocus value={f.title} onChange={e => set("title", e.target.value)} onKeyDown={e => e.key === "Enter" && next()} placeholder="Nome da dívida" aria-label="Nome da dívida" />
      <div className="chips">{["Aluguel", "Energia", "Internet", "Netflix", "Fatura Nubank", "Empréstimo"].map(x => <button key={x} type="button" className="chip" onClick={() => set("title", x)}>{x}</button>)}</div></>,
    valor: <><h3 className="flow-q">Qual é o valor?</h3>
      <div className="flow-money"><span>R$</span><input autoFocus inputMode="decimal" value={f.amount} onChange={e => set("amount", e.target.value.replace(/[^\d,.]/g, ""))} onKeyDown={e => e.key === "Enter" && next()} placeholder="0,00" aria-label="Valor" /></div>
      {total > 0 && <p className="flow-hint">{money(total)}</p>}</>,
    categoria: <><h3 className="flow-q">Em qual categoria ela entra?</h3>
      <div className="choice-grid">{cats.map(c => { const Icon = iconFor(c); return <Choice key={c.id} active={f.category === c.name} onClick={() => { setF(x => ({ ...x, category: c.name, axis: x.category === c.name && x.axis ? x.axis : c.group === "Sem grupo" ? "" : toAxis(c.group) })); pick("category", c.name, true); }} className={`cat-tone-${c.tone}`}><span className="cat-icon"><Icon className="size-5" /></span>{c.name}</Choice>; })}</div></>,
    eixo: <><h3 className="flow-q">Em qual eixo essa dívida se encaixa?</h3>
      <div className="grid gap-2">{strategicAxes.map(a => <Choice key={a} active={f.axis === a} onClick={() => pick("axis", a, !(editing && later.length))} className={`axis-choice ${axisCls[a]}`}><i className="dot group-dot" /><span className="axis-copy"><strong>{a}</strong><small>{axisInfo[a]}</small></span></Choice>)}</div>
      {editing && later.length > 0 && <div className="segmented mt-3">{([["one", "Apenas esta"], ["next", `Esta e as próximas (${later.length + 1})`]] as const).map(([v, l]) => <button key={v} type="button" className={f.axisScope === v ? "is-active" : ""} onClick={() => set("axisScope", v)}>{l}</button>)}</div>}</>,
    vencimento: <><h3 className="flow-q">Quando você precisa pagar?</h3>
      <div className="chips">{quickDates.map(([l, v]) => <button key={l} type="button" className={`chip ${f.due === v ? "is-active" : ""}`} onClick={() => set("due", v)}>{l}</button>)}</div>
      <label className="flow-label">Escolher data<input type="date" className="field" value={f.due} onChange={e => e.target.value && set("due", e.target.value)} /></label>
      {f.due && <p className="flow-due">Vence em <strong>{longDate(f.due)}</strong></p>}</>,
    responsavel: <><h3 className="flow-q">Quem vai pagar?</h3>
      <div className="grid gap-2">
        {people.map(p => <Choice key={p.id} active={f.who === p.id} onClick={() => pick("who", p.id)} className="person-choice"><span className={`avatar ${p.color}`}>{p.photo ? <img src={p.photo} alt="" /> : p.initials}</span>{p.nickname || p.name}</Choice>)}
        {!editing && people.length > 1 && <Choice active={f.who === "Dividir"} onClick={() => set("who", "Dividir")}><span className="avatar avatar-both"><Users className="size-4" /></span>Dividir entre os dois</Choice>}
      </div>
      {f.who === "Dividir" && <div className="split-box reveal">
        <div className="segmented">{(["50/50", "Valores"] as const).map(o => <button key={o} type="button" className={f.split === o ? "is-active" : ""} onClick={() => set("split", o)}>{o === "Valores" ? "Definir valores" : o}</button>)}</div>
        {f.split === "Valores" ? <div className="grid grid-cols-2 gap-3 mt-3">
          <label className="flow-label">{nm(0)}<input className="field" inputMode="decimal" value={f.betoShare} onChange={e => set("betoShare", e.target.value)} placeholder="0,00" /></label>
          <div className="flow-label">{nm(1)}<p className="field flex items-center">{money(Math.max(0, total - parseMoney(f.betoShare)))}</p></div>
        </div> : <p className="mt-3 text-sm text-muted-foreground">{nm(0)} {money(total / 2)} · {nm(1)} {money(total / 2)}</p>}
        <p className="mt-2 text-sm font-bold">Total {money(total)}</p>
      </div>}</>,
    pagamento: <><h3 className="flow-q">Como será pago?</h3>
      <div className="choice-grid">{methods.map(m => <Choice key={m} active={f.method === m} onClick={() => pick("method", m, m !== "Cartão de crédito")}>{m}</Choice>)}</div>
      {f.method === "Cartão de crédito" && <div className="reveal mt-4"><p className="flow-label">Qual cartão?</p><div className="choice-grid">{cards.length ? cards.map(c => <Choice key={c.id} active={f.card === c.name} onClick={() => pick("card", c.name)} className={`card-choice ${c.tone}`}>{c.name} <small>•••• {c.digits}</small></Choice>) : <p className="text-sm text-muted-foreground">Nenhum cartão cadastrado. Cadastre em Cartões.</p>}</div></div>}</>,
    recorrencia: <><h3 className="flow-q">Essa dívida se repete?</h3>
      <div className="choice-grid">{[["Nenhuma", "Não"], ["Mensal", "Mensal"], ["Semanal", "Semanal"], ["Anual", "Anual"], ["Personalizada", "Personalizada"]].map(([v, l]) => <Choice key={v} active={f.recurrence === v} onClick={() => pick("recurrence", v!, v !== "Personalizada")}>{l}</Choice>)}</div>
      {f.recurrence === "Personalizada" && <label className="flow-label reveal">A cada quantos meses?<input className="field" type="number" min={1} max={12} value={f.interval} onChange={e => set("interval", e.target.value)} /></label>}
      <p className="flow-hint text-sm">{f.recurrence === "Mensal" ? "Vamos criar os próximos 12 meses." : f.recurrence === "Semanal" ? "Vamos criar as próximas 12 semanas." : f.recurrence === "Anual" ? "Vamos criar este ano e o próximo." : f.recurrence === "Personalizada" ? "Vamos criar as próximas 6 cobranças." : "Será lançada uma única vez."}</p></>,
    parcelas: <><h3 className="flow-q">Essa dívida é parcelada?</h3>
      <div className="choice-grid">{[false, true].map(v => <Choice key={String(v)} active={f.parcelado === v} onClick={() => pick("parcelado", v, !v)}>{v ? "Sim" : "Não"}</Choice>)}</div>
      {f.parcelado && <div className="reveal"><label className="flow-label">Número de parcelas<input className="field" type="number" min={2} max={48} value={f.installments} onChange={e => set("installments", e.target.value)} /></label>
        <p className="flow-hint">{Number(f.installments) || 2} parcelas de <strong>{money(total / (Number(f.installments) || 2))}</strong>, uma por mês</p></div>}</>,
    extras: <><h3 className="flow-q">Quer adicionar mais alguma informação?</h3>
      <label className="flow-label">Observação<textarea className="field field-area" value={f.note} onChange={e => set("note", e.target.value)} placeholder="Opcional" /></label>
      <label className="flow-label">Lembrete<select className="field" value={f.reminder} onChange={e => set("reminder", e.target.value)}>{["Nenhum", "No dia", "1 dia antes", "3 dias antes", "1 semana antes"].map(o => <option key={o}>{o}</option>)}</select></label></>,
    resumo: <><h3 className="flow-q">Confira antes de salvar</h3>
      <div className="summary-head"><strong>{f.title}</strong><span>{money(total)}</span></div>
      <dl className="detail-list">{([["Categoria", f.category], ["Eixo estratégico", f.axis || "—"], ["Responsável", ownerLabel], ["Vencimento", f.due ? longDate(f.due) : "—"], ["Forma de pagamento", f.method + (f.method === "Cartão de crédito" ? ` · ${f.card}` : "")], ["Recorrência", recurLabel(f)], ...(f.parcelado ? [["Parcelas", `${f.installments}x de ${money(total / (Number(f.installments) || 2))}`]] : []), ...(f.note ? [["Observação", f.note]] : []), ...(f.reminder !== "Nenhum" ? [["Lembrete", f.reminder]] : [])] as [string, string][]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>,
  };

  return (
    <div className="sheet-backdrop" onMouseDown={closeSheet}>
      <div className="sheet flow-sheet glass-strong" role="dialog" aria-modal="true" aria-label={editing ? "Editar dívida" : "Adicionar dívida"} onMouseDown={e => e.stopPropagation()}>
        <div className="sheet-head">
          <button type="button" className="icon-btn" aria-label="Voltar" onClick={back}><ArrowLeft className="size-5" /></button>
          <div className="flex-1 text-center"><p className="text-sm font-bold">{editing ? "Editar dívida" : "Adicionar dívida"}</p><p className="text-xs text-muted-foreground">{idx + 1} de {steps.length}</p></div>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={closeSheet}><X className="size-5" /></button>
        </div>
        <div className="flow-progress"><span style={{ width: `${((idx + 1) / steps.length) * 100}%` }} /></div>
        <div key={step} className="flow-body">{body[step]}</div>
        <div className="flow-actions">
          {step === "resumo" ? <>
            <button type="button" className="btn-primary w-full" onClick={save}>{editing ? "Salvar alterações" : "Adicionar dívida"}</button>
            <button type="button" className="btn-glass w-full" onClick={() => setStep("nome")}>Editar informações</button>
          </> : <>
            <button type="button" className="btn-primary w-full" disabled={!canNext[step]} onClick={next}>Continuar</button>
            {step === "extras" && <button type="button" className="btn-glass w-full" onClick={() => { setF(x => ({ ...x, note: "", reminder: "Nenhum" })); setStep("resumo"); }}>Pular</button>}
          </>}
        </div>
      </div>
    </div>
  );
}
