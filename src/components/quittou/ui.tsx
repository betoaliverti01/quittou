import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, ChevronLeft, ChevronRight, Clock3, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtDay, money, statusOf, useQuittou, type Debt, type Person, type Scope } from "@/lib/quittou";

export function GlassCard({ children, className = "", level = "md" }: { children: ReactNode; className?: string; level?: "strong" | "md" | "soft" }) {
  return <div className={`glass-${level} ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, back, backTo = "/app/perfil", action }: { title: string; subtitle?: ReactNode; back?: boolean; backTo?: "/app/perfil" | "/app"; action?: ReactNode }) {
  return (
    <header className="page-header">
      <div className="flex items-center gap-2 min-w-0">
        {back && <Link to={backTo} className="icon-btn" aria-label="Voltar"><ChevronLeft className="size-5" /></Link>}
        <div className="min-w-0"><h1>{title}</h1>{subtitle && <p className="page-sub">{subtitle}</p>}</div>
      </div>
      {action}
    </header>
  );
}

type AppPath = "/app" | "/app/calendario" | "/app/dividas" | "/app/categorias" | "/app/planejamento" | "/app/cartoes" | "/app/assinaturas" | "/app/perfil" | "/app/perfil/casal" | "/app/configuracoes";
export function SectionHeader({ title, note, to, linkLabel }: { title: string; note?: ReactNode; to?: AppPath; linkLabel?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {to ? <Link to={to} className="section-link">{linkLabel ?? "Ver tudo"}<ChevronRight className="size-4" /></Link> : note && <span className="section-note">{note}</span>}
    </div>
  );
}

export const shortMonth = (m: Date) => format(m, "MMM/yyyy", { locale: ptBR }).replace(".", "").toUpperCase();

export function MonthSelector() {
  const { month, changeMonth } = useQuittou();
  return (
    <div className="month-selector">
      <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => changeMonth(-1)}><ChevronLeft /></Button>
      <span key={month.toISOString()} className="month-label capitalize"><span className="ml-full">{format(month, "MMMM yyyy", { locale: ptBR })}</span><span className="ml-short">{shortMonth(month)}</span></span>
      <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => changeMonth(1)}><ChevronRight /></Button>
    </div>
  );
}

/** Compact person chips: only the active option gets a soft green fill. Labels come from the profiles. */
export function ScopeSelector({ value, onChange, options }: { value?: string; onChange?: (v: string) => void; options?: string[] }) {
  const q = useQuittou();
  const v = value ?? q.scope;
  const set = onChange ?? ((s: string) => q.setScope(s as Scope));
  const opts = options ? options.map(o => ({ id: o, label: o })) : [{ id: "Juntos", label: "Juntos" }, ...q.people.map(p => ({ id: p.id, label: p.nickname || p.name }))];
  return (
    <div className="scope-chips" role="group" aria-label="Pessoa">
      {opts.map(o => <button key={o.id} type="button" aria-pressed={v === o.id} className={v === o.id ? "is-active" : ""} onClick={() => set(o.id)}>{o.label}</button>)}
    </div>
  );
}

export function MetricCard({ label, value, tone, icon }: { label: string; value: string; tone?: "paid" | "late" | "pending" | "month"; icon?: ReactNode }) {
  return <div className={`metric ${tone ? `metric-${tone}` : ""}`}><span>{icon}{label}</span><strong>{value}</strong></div>;
}

const statusLabel = { paid: "Pago", late: "Atrasado", pending: "Pendente" } as const;
export function StatusBadge({ status }: { status: "paid" | "late" | "pending" }) {
  return <em className={`badge badge-${status}`}>{statusLabel[status]}</em>;
}

export function DebtRow({ d, showDate = true }: { d: Debt; showDate?: boolean | undefined }) {
  const { toggle, openDetail, people } = useQuittou();
  const st = statusOf(d);
  const op = people.find(p => p.id === d.owner); const owner = op?.nickname || op?.name || d.owner;
  return (
    <div className={`debt-row is-${st}`}>
      <button type="button" className="debt-check" aria-pressed={d.paid} aria-label={d.paid ? `Marcar ${d.title} como pendente` : `Marcar ${d.title} como paga`} onClick={() => toggle(d.id)}>
        {d.paid ? <Check className="size-5" /> : <Clock3 className="size-5" />}
      </button>
      <button type="button" className="debt-body" onClick={() => openDetail(d)}>
        <span className="debt-copy"><strong>{d.title}{d.installment ? ` ${d.installment.n}/${d.installment.of}` : ""}</strong><small>{d.category} · {d.axis} · {owner}{showDate ? ` · ${fmtDay(d.due)}` : ""}</small></span>
        <span className="debt-amount">{money(d.amount)}<StatusBadge status={st} /></span>
      </button>
    </div>
  );
}

export function DebtList({ items, empty = "Nada por aqui.", showDate }: { items: Debt[]; empty?: string; showDate?: boolean | undefined }) {
  if (!items.length) return <EmptyState text={empty} />;
  return <div className="debt-list">{items.map(d => <DebtRow key={d.id} d={d} showDate={showDate} />)}</div>;
}

export function EmptyState({ text }: { text: string }) {
  return <div className="empty-state"><Inbox className="size-5" />{text}</div>;
}

export function Avatar({ person, size = "md" }: { person?: Person | undefined; size?: "sm" | "md" | "lg" | "xl" }) {
  if (!person) return <span className={`avatar avatar-${size} avatar-a`} aria-hidden />;
  return (
    <span className={`avatar avatar-${size} ${person.color}`}>
      {person.photo ? <img src={person.photo} alt={person.name} /> : person.initials}
    </span>
  );
}

export function PersonCard({ person, toPay, paid, pending, late, count, dim, picked, onClick }: {
  person: Person; toPay: number; paid: number; pending: number; late: number; count: number;
  dim?: boolean | undefined; picked?: boolean | undefined; onClick?: (() => void) | undefined;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={picked} className={`glass-md person-card person-tint tint-${person.color} ${dim ? "is-dim" : ""} ${picked ? "is-picked" : ""}`}>
      <div className="person-top">
        <Avatar person={person} />
        <div className="min-w-0 text-left"><p className="person-name">{person.nickname || person.name}</p><p className="person-count">{count} dívida{count === 1 ? "" : "s"}</p></div>
        {picked && <span className="badge badge-paid person-flag"><Check className="size-3" /> Filtro</span>}
      </div>
      <p className="person-label">Total a pagar</p>
      <p className="person-total">{money(toPay)}</p>
      <div className="person-stats">
        <span className="st st-paid"><small>Pago</small><strong>{money(paid)}</strong></span>
        <span className="st st-pending"><small>Pendente</small><strong>{money(pending)}</strong></span>
        <span className="st st-late"><small>Atrasado</small><strong>{money(late)}</strong></span>
      </div>
    </button>
  );
}

export function CategoryCard({ icon: Icon, name, total, count, pct, group, tone, open, onToggle, children }: {
  icon: typeof Inbox; name: string; total: number; count: number; pct: number; group: string; tone: number; open: boolean; onToggle: () => void; children?: ReactNode;
}) {
  return (
    <div className={`glass-md cat-card cat-tone-${tone}`}>
      <button type="button" className="cat-head" aria-expanded={open} onClick={onToggle}>
        <span className="cat-icon cat-icon-lg"><Icon className="size-5" /></span>
        <span className="flex-1 min-w-0 text-left">
          <span className="flex items-baseline justify-between gap-2"><strong className="text-base">{name}</strong><strong className="tabular-nums">{money(total)}</strong></span>
          <span className="flex justify-between gap-2 text-sm text-muted-foreground"><span>{count} dívida{count === 1 ? "" : "s"} · {group}</span><span>{pct}% do total</span></span>
          <span className="bar"><span className="tone-fill" style={{ width: `${pct}%` }} /></span>
        </span>
        <ChevronRight className={`size-5 transition-transform ${open ? "rotate-90" : ""}`} />
      </button>
      {open && <div className="mt-3 reveal">{children}</div>}
    </div>
  );
}
