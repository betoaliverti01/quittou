import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pause, Pencil, Play, Plus, X } from "lucide-react";
import { pageHead } from "@/lib/meta";
import { fmtDay, money, sum, useQuittou, type Debt, type SubStatus } from "@/lib/quittou";
import { EmptyState, GlassCard, PageHeader, ScopeSelector } from "@/components/quittou/ui";

export const Route = createFileRoute("/_authenticated/app/assinaturas")({
  head: pageHead("Assinaturas", "Assinaturas do casal com total mensal, estimativa anual, próxima cobrança e status."),
  component: SubsPage,
});

function SubsPage() {
  const { debts, update, openDetail, openEdit, openAdd, people } = useQuittou();
  const [who, setWho] = useState("Juntos");
  const [st, setSt] = useState<SubStatus>("Ativa");
  const today = new Date().toISOString().slice(0, 10);
  // One row per subscription: its next unpaid charge (or latest one).
  const byGroup = new Map<string, Debt[]>();
  debts.filter(d => d.kind === "Assinatura").forEach(d => byGroup.set(d.groupId, [...(byGroup.get(d.groupId) ?? []), d]));
  const subs = [...byGroup.values()].map(list => {
    const sorted = [...list].sort((a, b) => a.due.localeCompare(b.due));
    return sorted.find(d => !d.paid && d.due >= today) ?? sorted.find(d => !d.paid) ?? sorted[sorted.length - 1]!;
  });
  const status = (d: Debt) => d.subStatus ?? "Ativa";
  const scoped = subs.filter(d => who === "Juntos" || d.owner === who);
  const active = scoped.filter(d => status(d) === "Ativa");
  const monthly = sum(active.filter(d => d.recurrence !== "Anual")) + sum(active.filter(d => d.recurrence === "Anual")) / 12;
  const setStatus = (d: Debt, s: SubStatus) => debts.filter(x => x.groupId === d.groupId).forEach(x => update(x.id, { subStatus: s }));
  const shown = scoped.filter(d => status(d) === st);

  return (
    <div className="page-stack">
      <PageHeader back title="Assinaturas" action={<button type="button" className="btn-primary px-5 inline-flex items-center gap-2" onClick={() => openAdd({ category: "Assinaturas" })}><Plus className="size-4" />Nova assinatura</button>} />
      <div className="metrics-3 metrics-glass two-only">
        <div className="metric"><span>Total mensal</span><strong>{money(monthly)}</strong></div>
        <div className="metric"><span>Estimativa anual</span><strong>{money(monthly * 12)}</strong></div>
      </div>
      <ScopeSelector value={who} onChange={setWho} />
      <ScopeSelector value={st} onChange={v => setSt(v as SubStatus)} options={["Ativa", "Pausada", "Cancelada"]} />
      {!shown.length ? <EmptyState text="Nenhuma assinatura aqui." /> : (
        <div className="grid gap-3">
          {shown.map(d => (
            <GlassCard key={d.groupId} level="soft" className="sub-row">
              <button type="button" className="flex-1 min-w-0 text-left" onClick={() => openDetail(d)}>
                <strong className="block">{d.title}</strong>
                <small className="text-sm text-muted-foreground">{people.find(p => p.id === d.owner)?.nickname || people.find(p => p.id === d.owner)?.name || "Sem responsável"} · {d.recurrence === "Nenhuma" ? "Única" : d.recurrence} · próxima {fmtDay(d.due)}{d.card !== "Nenhum" ? ` · ${d.card}` : ""}</small>
              </button>
              <div className="text-right"><strong className="block tabular-nums">{money(d.amount)}</strong>
                <div className="sub-actions">
                  <button type="button" className="mini-btn" onClick={() => openEdit(d)} aria-label={`Editar ${d.title}`}><Pencil className="size-3.5" />Editar</button>
                  {status(d) === "Ativa" ? <button type="button" className="mini-btn" onClick={() => setStatus(d, "Pausada")}><Pause className="size-3.5" />Pausar</button>
                    : <button type="button" className="mini-btn" onClick={() => setStatus(d, "Ativa")}><Play className="size-3.5" />Reativar</button>}
                  {status(d) !== "Cancelada" && <button type="button" className="mini-btn text-late" onClick={() => setStatus(d, "Cancelada")}><X className="size-3.5" />Cancelar</button>}
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      )}
      <p className="text-sm text-muted-foreground">Assinaturas no cartão também aparecem na fatura, mas contam uma única vez no Total a pagar. Pausadas e canceladas não entram no total.</p>
    </div>
  );
}
