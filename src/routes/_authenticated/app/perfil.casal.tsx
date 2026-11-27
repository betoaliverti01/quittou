import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { format, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Camera, Pencil } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/meta";
import { counts, iconFor, isLate, money, sum, useMonthSummary, type Owner, type Person, initialsOf } from "@/lib/quittou";
import { Avatar, DebtList, GlassCard, MonthSelector, PageHeader, SectionHeader } from "@/components/quittou/ui";
import { InvitePanel } from "@/components/quittou/InvitePanel";
import { supabase } from "@/integrations/supabase/client";
import { Sheet } from "@/components/quittou/Sheet";

export const Route = createFileRoute("/_authenticated/app/perfil/casal")({
  head: pageHead("Perfil do casal", "Painel do casal: totais juntos, comparativo entre Beto e Pedro, gráficos e perfil individual."),
  component: ProfilePage,
});

const avatarColors = ["avatar-a", "avatar-b", "avatar-c", "avatar-d", "avatar-e"];

function ProfilePage() {
  const s = useMonthSummary();
  const [open, setOpen] = useState<Owner | null>(null);
  const joint = s.live.filter(d => d.due.startsWith(s.monthKey));
  const j = { total: sum(joint.filter(d => !d.paid)), paid: sum(joint.filter(d => d.paid)), pending: sum(joint.filter(d => !d.paid && !isLate(d))), late: sum(joint.filter(isLate)) };
  const subsOf = (id: Owner) => new Set(s.debts.filter(d => d.kind === "Assinatura" && d.owner === id && counts(d)).map(d => d.groupId)).size;
  const cardsOf = (id: Owner) => s.cards.filter(c => c.owner === id || c.owner === "Ambos").length;
  const st = s.people.map(p => ({ p, ...s.personStats(p.id), subs: subsOf(p.id), cards: cardsOf(p.id) }));
  const both = st.reduce((a, x) => a + x.toPay, 0);
  const months = Array.from({ length: 6 }, (_, i) => subMonths(s.month, 5 - i));
  const monthly = months.map(m => { const k = format(m, "yyyy-MM"); return { m, v: s.people.map(p => sum(s.live.filter(d => d.owner === p.id && d.due.startsWith(k)))) }; });
  const maxMonth = Math.max(1, ...monthly.flatMap(x => x.v));
  const rows: [string, (x: (typeof st)[number]) => string][] = [
    ["Total a pagar", x => money(x.toPay)], ["Total pago", x => money(x.paid)], ["Pendentes", x => money(x.pending)], ["Atrasados", x => money(x.late)],
    ["Compromissos", x => String(x.count)], ["Assinaturas", x => String(x.subs)], ["Cartões vinculados", x => String(x.cards)],
  ];

  return (
    <div className="page-stack">
      <PageHeader back backTo="/app/perfil" title="Perfil do casal" subtitle="Toque em uma pessoa para ver o perfil completo" action={<MonthSelector />} />
      <Members />
      <GlassCard className="p-5 md:p-6 couple-top">
        <div className="couple-faces">{s.people.map(p => <button key={p.id} type="button" onClick={() => setOpen(p.id)} aria-label={`Abrir perfil de ${p.name}`}><Avatar person={p} size="lg" /></button>)}</div>
        <div className="kpi-grid flex-1">
          <div className="kpi kpi-pending"><small>Total juntos</small><strong>{money(j.total)}</strong></div>
          <div className="kpi kpi-paid"><small>Pago juntos</small><strong>{money(j.paid)}</strong></div>
          <div className="kpi kpi-info"><small>Pendente juntos</small><strong>{money(j.pending)}</strong></div>
          <div className="kpi kpi-late"><small>Atrasado juntos</small><strong>{money(j.late)}</strong></div>
        </div>
      </GlassCard>

      <section>
        <SectionHeader title={`${s.people[0]?.name} x ${s.people[1]?.name}`} />
        <GlassCard className="compare">
          <div className="compare-row compare-head"><span />{st.map(x => <button key={x.p.id} type="button" onClick={() => setOpen(x.p.id)} className="compare-person"><Avatar person={x.p} size="sm" />{x.p.name}</button>)}</div>
          {rows.map(([label, f]) => <div key={label} className="compare-row"><span>{label}</span>{st.map(x => <strong key={x.p.id}>{f(x)}</strong>)}</div>)}
        </GlassCard>
      </section>

      <div className="chart-grid">
        <GlassCard className="p-5">
          <h3 className="chart-title">Divisão das dívidas</h3>
          <Donut parts={st.map((x, i) => ({ label: x.p.name, value: x.toPay, cls: i ? "fill-pedro" : "fill-beto" }))} center={money(both)} />
        </GlassCard>
        <GlassCard className="p-5">
          <h3 className="chart-title">Pago x Pendente x Atrasado</h3>
          <Donut parts={[{ label: "Pago", value: j.paid, cls: "fill-paid" }, { label: "Pendente", value: j.pending, cls: "fill-pending" }, { label: "Atrasado", value: j.late, cls: "fill-late" }]} center={money(j.paid + j.pending + j.late)} />
        </GlassCard>
        <GlassCard className="p-5">
          <h3 className="chart-title">Principais categorias</h3>
          <div className="grid gap-4">{st.map((x, i) => {
            const top = s.cats.map(c => ({ c, v: sum(x.list.filter(d => d.category === c.name)) })).filter(g => g.v > 0).sort((a, b) => b.v - a.v).slice(0, 3);
            const max = Math.max(1, ...top.map(t => t.v));
            return <div key={x.p.id}><p className="text-sm font-bold mb-2">{x.p.name}</p>{top.length ? top.map(t => { const Icon = iconFor(t.c); return (
              <div key={t.c.id} className="hbar"><span className="hbar-label"><Icon className="size-3.5" />{t.c.name}</span><span className="hbar-track"><span className={i ? "fill-pedro" : "fill-beto"} style={{ width: `${(t.v / max) * 100}%` }} /></span><strong>{money(t.v)}</strong></div>); }) : <p className="text-sm text-muted-foreground">Sem dívidas no mês.</p>}</div>;
          })}</div>
        </GlassCard>
        <GlassCard className="p-5">
          <h3 className="chart-title">Evolução mensal</h3>
          <div className="vbars">{monthly.map(x => (
            <div key={x.m.toISOString()} className="vbar-col"><div className="vbar-pair">{x.v.map((v, i) => <span key={i} className={i ? "fill-pedro" : "fill-beto"} style={{ height: `${(v / maxMonth) * 100}%` }} title={money(v)} />)}</div><small className="capitalize">{format(x.m, "MMM", { locale: ptBR })}</small></div>
          ))}</div>
          <div className="legend">{s.people.map((p, i) => <span key={p.id}><i className={`dot ${i ? "fill-pedro" : "fill-beto"}`} />{p.name}</span>)}</div>
        </GlassCard>
      </div>
      {open && <PersonSheet id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Donut({ parts, center }: { parts: { label: string; value: number; cls: string }[]; center: string }) {
  const total = parts.reduce((a, p) => a + p.value, 0);
  const C = 2 * Math.PI * 40;
  let acc = 0;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 100 100" className="donut" role="img" aria-label={parts.map(p => `${p.label} ${money(p.value)}`).join(", ")}>
        <circle cx="50" cy="50" r="40" className="donut-bg" />
        {total > 0 && parts.map(p => { const len = (p.value / total) * C; const el = <circle key={p.label} cx="50" cy="50" r="40" className={p.cls} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} />; acc += len; return el; })}
        <text x="50" y="53" textAnchor="middle" className="donut-text">{center}</text>
      </svg>
      <ul className="donut-legend">{parts.map(p => <li key={p.label}><i className={`dot ${p.cls}`} />{p.label}<strong>{total ? Math.round((p.value / total) * 100) : 0}%</strong></li>)}</ul>
    </div>
  );
}

function PersonSheet({ id, onClose }: { id: Owner; onClose: () => void }) {
  const s = useMonthSummary();
  const p = s.personOf(id)!;
  const [edit, setEdit] = useState<Person | null>(null);
  const x = s.personStats(id);
  const topCats = s.cats.map(c => ({ c, v: sum(x.list.filter(d => d.category === c.name && !d.paid)) })).filter(g => g.v > 0).sort((a, b) => b.v - a.v).slice(0, 4);
  const subs = [...new Map(s.debts.filter(d => d.kind === "Assinatura" && d.owner === id && counts(d)).map(d => [d.groupId, d])).values()];
  const myCards = s.cards.filter(c => c.owner === id || c.owner === "Ambos");
  const onPhoto = (file?: File) => { if (!file || !edit) return; const r = new FileReader(); r.onload = () => setEdit({ ...edit, photo: String(r.result) }); r.readAsDataURL(file); };

  if (edit) return (
    <Sheet title={`Editar ${p.name}`} onClose={onClose} onBack={() => setEdit(null)}>
      <div className="grid gap-4">
        <div className="flex items-center gap-4"><Avatar person={edit} size="lg" />
          <label className="btn-glass px-4 inline-flex items-center gap-2 cursor-pointer"><Camera className="size-4" />Trocar foto<input type="file" accept="image/*" className="sr-only" onChange={e => onPhoto(e.target.files?.[0])} /></label>
          {edit.photo && <button type="button" className="text-sm text-muted-foreground underline" onClick={() => setEdit({ ...edit, photo: undefined })}>Remover</button>}</div>
        <label className="flow-label">Nome<input className="field" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value, initials: initialsOf(e.target.value) || edit.initials })} /></label>
        <div className="flow-label">Cor de identificação<div className="tone-pick">{avatarColors.map(c => <button key={c} type="button" aria-label={c} aria-pressed={edit.color === c} className={`${c} ${edit.color === c ? "is-active" : ""}`} onClick={() => setEdit({ ...edit, color: c })} />)}</div></div>
        <button type="button" className="btn-primary" disabled={!edit.name.trim()} onClick={() => { s.savePerson({ ...edit, name: edit.name.trim() }); toast.success("Perfil atualizado"); setEdit(null); }}>Salvar</button>
      </div>
    </Sheet>
  );

  return (
    <Sheet title={p.name} onClose={onClose}>
      <div className="flex items-center gap-4 mb-4"><Avatar person={p} size="lg" /><div><p className="text-sm text-muted-foreground">Total a pagar</p><p className="detail-amount">{money(x.toPay)}</p></div>
        {id === s.currentUserId && <button type="button" className="icon-btn ml-auto" aria-label="Editar perfil" onClick={() => setEdit(p)}><Pencil className="size-4" /></button>}</div>
      <div className="mini-kpis mb-5">
        <div className="text-paid"><small>Pago</small><strong>{money(x.paid)}</strong></div>
        <div className="text-pending"><small>Pendente</small><strong>{money(x.pending)}</strong></div>
        <div className="text-late"><small>Atrasado</small><strong>{money(x.late)}</strong></div>
        <div><small>Dívidas</small><strong>{x.count}</strong></div>
      </div>
      <SectionHeader title="Categorias principais" />
      <div className="grid gap-2 mb-5">{topCats.length ? topCats.map(t => <div key={t.c.id} className="fin-row"><span>{t.c.name}</span><strong>{money(t.v)}</strong></div>) : <p className="text-sm text-muted-foreground">Nada em aberto.</p>}</div>
      <SectionHeader title="Distribuição estratégica" />
      <div className="grid gap-2 mb-5">{s.groups.map(g => <div key={g.name} className={`fin-row ${g.cls}`}><span><i className="dot group-dot mr-2" />{g.name}</span><strong>{money(sum(x.list.filter(d => d.axis === g.name)))}</strong></div>)}</div>
      <SectionHeader title="Próximos vencimentos" />
      <div className="mb-5"><DebtList items={x.list.filter(d => !d.paid).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4)} empty="Tudo quitado." /></div>
      <SectionHeader title="Cartões" />
      <div className="chips mb-5">{myCards.length ? myCards.map(c => <span key={c.id} className="chip inline-flex items-center">{c.name} •••• {c.digits}</span>) : <p className="text-sm text-muted-foreground">Nenhum cartão.</p>}</div>
      <SectionHeader title="Assinaturas" />
      <div className="grid gap-2">{subs.length ? subs.map(d => <div key={d.groupId} className="fin-row"><span>{d.title}</span><strong>{money(d.amount)}</strong></div>) : <p className="text-sm text-muted-foreground">Nenhuma assinatura ativa.</p>}</div>
    </Sheet>
  );
}

/** Who is in the shared space, plus invite / leave / remove actions. */
function Members() {
  const s = useMonthSummary();
  const [confirm, setConfirm] = useState<null | "leave" | string>(null);
  const other = s.people.find(p => p.id !== s.currentUserId);
  const linked = other ? s.debts.filter(d => d.owner === other.id).length : 0;
  const leave = async () => { const { error } = await supabase.rpc("leave_household"); if (error) { toast.error("Não foi possível sair."); return; } window.location.assign("/onboarding"); };
  const remove = async (transfer: boolean) => {
    if (!other) return;
    const { error } = await supabase.rpc("remove_member", { _user: other.id, _transfer: transfer });
    if (error) { toast.error("Não foi possível remover."); return; }
    toast.success(`${other.nickname || other.name} foi removido do espaço`); setConfirm(null); void s.reload();
  };
  return (
    <section>
      <SectionHeader title="Membros" note={s.people.length > 1 ? "Conectados" : "Só você por enquanto"} />
      <GlassCard className="p-5 grid gap-4">
        {s.people.map(p => (
          <div key={p.id} className="flex items-center gap-3">
            <Avatar person={p} size="sm" />
            <div className="flex-1 min-w-0"><strong className="block truncate">{p.nickname || p.name}{p.id === s.currentUserId ? " (você)" : ""}</strong><small className="text-muted-foreground">{p.role === "owner" ? "Criou o espaço" : "Membro"}</small></div>
            {p.id !== s.currentUserId && s.household.role === "owner" && <button type="button" className="text-sm text-late underline" onClick={() => setConfirm(p.id)}>Remover</button>}
          </div>
        ))}
        {s.people.length < 2 && <InvitePanel />}
        {(s.household.role !== "owner" || s.people.length < 2) && <button type="button" className="text-sm text-muted-foreground underline justify-self-start" onClick={() => setConfirm("leave")}>Sair do espaço</button>}
      </GlassCard>
      {confirm === "leave" && (
        <Sheet title="Sair do espaço?" onClose={() => setConfirm(null)}>
          <p className="text-sm text-muted-foreground mb-4">Você deixa de ver as contas deste espaço. Nada é apagado para quem continua.</p>
          <button type="button" className="btn-primary w-full" onClick={leave}>Sair do espaço</button>
        </Sheet>
      )}
      {confirm && confirm !== "leave" && other && (
        <Sheet title={`Remover ${other.nickname || other.name}?`} onClose={() => setConfirm(null)}>
          <p className="text-sm text-muted-foreground mb-4">{linked} dívida{linked === 1 ? "" : "s"} {linked === 1 ? "está" : "estão"} com essa pessoa como responsável. O que fazer com elas?</p>
          <div className="grid gap-2">
            <button type="button" className="btn-primary" onClick={() => remove(true)}>Transferir para mim</button>
            <button type="button" className="btn-glass" onClick={() => remove(false)}>Manter sem responsável</button>
          </div>
        </Sheet>
      )}
    </section>
  );
}
