import { addDays, differenceInCalendarDays, format, parseISO, startOfDay } from "date-fns";
import { isLate, money, sum, type Card, type Debt, type Owner, type Person } from "@/lib/quittou";

export type NoteTone = "paid" | "pending" | "late" | "due" | "couple";
export type Note = { id: string; text: string; date: Date; tone: NoteTone };

const when = (n: number) => (n === 0 ? "hoje" : n === 1 ? "amanhã" : `em ${n} dias`);

/** Every notification is derived from the registered debts and cards — nothing random. */
export function deriveNotes(debts: Debt[], cards: Card[], people: Person[], me: Owner, now = new Date()): Note[] {
  const today = startOfDay(now);
  const nameOf = (id: Owner) => (id === me ? "Você" : (people.find(p => p.id === id)?.nickname || people.find(p => p.id === id)?.name.split(" ")[0] || id));
  const out: Note[] = [];

  for (const d of debts) {
    if (d.paid) {
      const date = d.paidAt ? new Date(d.paidAt) : parseISO(d.due);
      if (differenceInCalendarDays(today, date) <= 30 && date <= now)
        out.push({ id: `paid-${d.id}`, tone: "paid", date, text: `${nameOf(d.owner)} marcou ${d.title} como paga · ${money(d.amount)}` });
      continue;
    }
    const n = differenceInCalendarDays(parseISO(d.due), today);
    if (n < 0 || n > 3) continue;
    const text = d.kind === "Assinatura" ? `${d.title} será cobrada ${when(n)}`
      : d.installment ? `Parcela ${d.installment.n}/${d.installment.of} de ${d.title} vence ${when(n)}`
      : `${d.title} vence ${when(n)} · ${money(d.amount)}`;
    out.push({ id: `due-${d.id}`, tone: "due", date: now, text });
  }

  for (const p of people) {
    const late = sum(debts.filter(d => d.owner === p.id && isLate(d)));
    if (late > 0) out.push({ id: `late-${p.id}-${late}`, tone: "late", date: now, text: `${nameOf(p.id)} ${p.id === me ? "possui" : "possui"} ${money(late)} em contas atrasadas` });
    const week = sum(debts.filter(d => d.owner === p.id && !d.paid && !isLate(d) && parseISO(d.due) <= addDays(today, 7)));
    if (week > 0 && p.id !== me) out.push({ id: `week-${p.id}-${week}`, tone: "couple", date: now, text: `${nameOf(p.id)} possui ${money(week)} pendentes esta semana` });
  }

  for (const c of cards) {
    let due = new Date(today.getFullYear(), today.getMonth(), c.dueDay);
    if (due < today) due = new Date(today.getFullYear(), today.getMonth() + 1, c.dueDay);
    const n = differenceInCalendarDays(due, today);
    const key = format(due, "yyyy-MM");
    const bill = sum(debts.filter(d => d.card === c.name && !d.paid && d.due.startsWith(key)));
    if (n <= 3 && bill > 0) out.push({ id: `card-${c.id}-${key}`, tone: "pending", date: now, text: `Fatura ${c.name} vence ${when(n)} · ${money(bill)}` });
  }

  return out.sort((a, b) => b.date.getTime() - a.date.getTime());
}

export function groupNotes(notes: Note[], now = new Date()) {
  const label = (d: Date) => {
    const n = differenceInCalendarDays(now, d);
    return n <= 0 ? "Hoje" : n === 1 ? "Ontem" : n < 7 ? "Esta semana" : "Anteriores";
  };
  const order = ["Hoje", "Ontem", "Esta semana", "Anteriores"];
  return order.map(g => ({ g, items: notes.filter(n => label(n.date) === g) })).filter(x => x.items.length);
}
