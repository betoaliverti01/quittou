import { useState } from "react";
import type React from "react";
import { Check, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { axisCls, fmtDay, money, statusOf, useQuittou } from "@/lib/quittou";
import { Sheet } from "./Sheet";
import { StatusBadge } from "./ui";

export function DebtDetailSheet() {
  const { detail: d, closeDetail, toggle, removeSeries, openEdit, debts, people } = useQuittou();
  const [confirm, setConfirm] = useState(false);
  if (!d) return null;
  const close = () => { setConfirm(false); closeDetail(); };
  const later = debts.filter(x => x.groupId === d.groupId && x.id !== d.id && x.due >= d.due).length;
  const del = (mode: "one" | "next") => { setConfirm(false); removeSeries(d.id, mode); toast.success(mode === "one" ? "Dívida excluída" : `Excluída esta e as próximas (${later + 1})`); };
  const rows: [string, React.ReactNode][] = [
    ["Categoria", d.category], ["Eixo estratégico", <span className={`axis-badge ${axisCls[d.axis]}`}>{d.axis}</span>], ["Responsável", people.find(p => p.id === d.owner)?.name ?? d.owner], ["Vencimento", fmtDay(d.due)], ["Tipo", d.kind],
    ["Forma de pagamento", d.method], ["Cartão", d.card === "Nenhum" ? "—" : d.card], ["Recorrência", d.recurrence],
    ["Parcelamento", d.installment ? `${d.installment.n} de ${d.installment.of}` : "À vista"],
    ["Status", d.paid ? "Pago" : statusOf(d) === "late" ? "Atrasado" : "Pendente"],
    ...(d.reminder ? [["Lembrete", d.reminder] as [string, string]] : []),
    ...(d.note ? [["Observação", d.note] as [string, string]] : []),
  ];
  return (
    <Sheet title={d.title} onClose={close}>
      <div className="detail-hero"><p className="detail-amount">{money(d.amount)}</p><StatusBadge status={statusOf(d)} /></div>
      <dl className="detail-list">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {confirm ? (
        <div className="confirm-box">
          <p>Excluir “{d.title}”? Essa ação não pode ser desfeita.</p>
          {later > 0 ? (
            <div className="grid gap-2">
              <Button className="btn-danger" onClick={() => del("one")}>Excluir apenas esta</Button>
              <Button className="btn-danger" onClick={() => del("next")}>Excluir esta e as próximas ({later + 1})</Button>
              <Button variant="ghost" className="btn-glass" onClick={() => setConfirm(false)}>Cancelar</Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2"><Button variant="ghost" className="btn-glass" onClick={() => setConfirm(false)}>Cancelar</Button><Button className="btn-danger" onClick={() => del("one")}>Excluir</Button></div>
          )}
        </div>
      ) : (
        <div className="grid gap-2">
          <Button className="btn-primary" onClick={() => toggle(d.id)}>{d.paid ? <><RotateCcw />Reabrir dívida</> : <><Check />Marcar como paga</>}</Button>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" className="btn-glass" onClick={() => openEdit(d)}><Pencil />Editar</Button>
            <Button variant="ghost" className="btn-glass text-late" onClick={() => setConfirm(true)}><Trash2 />Excluir</Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
