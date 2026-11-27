import { AppBootScreen } from "@/components/quittou/BootScreen";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { addMonths, format, parseISO, startOfDay, subMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CreditCard, HandCoins, Layers, MoreHorizontal, Receipt, Repeat, ShoppingBag, type LucideIcon } from "lucide-react";
import { Baby, Car, Gift, GraduationCap, HeartPulse, House, PawPrint, PiggyBank, Plane, Shapes, Smartphone, Utensils, Wrench } from "lucide-react";

/** A person is identified by their account id; "" means no one is responsible. */
export type Owner = string;
export type Scope = "Juntos" | Owner;
export type Kind = "Conta a pagar" | "Compra" | "Cartão" | "Assinatura" | "Empréstimo/dívida" | "Parcela" | "Outro compromisso";
/** The 50/30/20 axis stored on each debt (source of truth; a category only suggests it). */
export type StrategicAxis = "Necessidades" | "Desejos" | "Investimento";
export const strategicAxes: StrategicAxis[] = ["Necessidades", "Desejos", "Investimento"];
/** Normalizes stored values; legacy "Futuro" reads as Investimento, anything unknown falls back to Necessidades. */
export const toAxis = (v?: string | null): StrategicAxis => (v === "Futuro" || v === "Investimento" ? "Investimento" : v === "Desejos" ? "Desejos" : "Necessidades");
export const axisCls: Record<StrategicAxis, string> = { Necessidades: "b-needs", Desejos: "b-wants", Investimento: "b-invest" };
export type SubStatus = "Ativa" | "Pausada" | "Cancelada";
export type Debt = {
  id: string; groupId: string; title: string; kind: Kind; amount: number; category: string; axis: StrategicAxis; owner: Owner; due: string;
  method: string; installment?: { n: number; of: number } | undefined; recurrence: string; card: string; paid: boolean;
  createdAt: number; paidAt?: string | undefined; subStatus?: SubStatus | undefined; note?: string | undefined; reminder?: string | undefined;
};

export type KindOpt = { kind: Kind; icon: LucideIcon; category: string; method: string };
export const kinds: [KindOpt, ...KindOpt[]] = [
  { kind: "Conta a pagar", icon: Receipt, category: "Contas", method: "Boleto" },
  { kind: "Compra", icon: ShoppingBag, category: "Compras", method: "Pix" },
  { kind: "Cartão", icon: CreditCard, category: "Cartões", method: "Cartão de crédito" },
  { kind: "Assinatura", icon: Repeat, category: "Assinaturas", method: "Cartão de crédito" },
  { kind: "Empréstimo/dívida", icon: HandCoins, category: "Empréstimos", method: "Boleto" },
  { kind: "Parcela", icon: Layers, category: "Compras", method: "Cartão de crédito" },
  { kind: "Outro compromisso", icon: MoreHorizontal, category: "Outros", method: "Pix" },
];
export type Group = "Necessidades" | "Desejos" | "Investimento" | "Sem grupo";
export const groupNames: Group[] = ["Necessidades", "Desejos", "Investimento", "Sem grupo"];
export type Category = { id: string; name: string; icon: string; tone: number; group: Group };
export const iconChoices: Record<string, LucideIcon> = {
  House, Utensils, Car, HeartPulse, Receipt, CreditCard, Repeat, ShoppingBag, HandCoins, Shapes, PiggyBank, GraduationCap, PawPrint, Plane, Gift, Baby, Wrench, Smartphone,
};
export const toneCount = 6;
const seedCats: Category[] = ([
  ["Moradia", "House", 2, "Necessidades"], ["Alimentação", "Utensils", 4, "Necessidades"], ["Contas", "Receipt", 1, "Necessidades"],
  ["Cartões", "CreditCard", 3, "Desejos"], ["Assinaturas", "Repeat", 5, "Desejos"], ["Compras", "ShoppingBag", 1, "Desejos"],
  ["Empréstimos", "HandCoins", 0, "Investimento"], ["Saúde", "HeartPulse", 1, "Necessidades"], ["Transporte", "Car", 2, "Necessidades"], ["Outros", "Shapes", 3, "Desejos"],
] as const).map(([name, icon, tone, group], i) => ({ id: `c${i}`, name, icon, tone, group }));
export const iconFor = (c?: Category) => (c && iconChoices[c.icon]) || Shapes;

export const methods = ["Pix", "Boleto", "Débito automático", "Cartão de crédito", "Transferência", "Dinheiro"];
export const recurrences = ["Nenhuma", "Mensal", "Semanal", "Anual", "Personalizada"];
export type CardOwner = Owner | "Ambos";
export type Card = { id: string; name: string; bank: string; brand: string; digits: string; limit: number; closingDay: number; dueDay: number; owner: CardOwner; tone: string };
export const cardTones = ["card-green", "card-blue", "card-pink", "card-lilac", "card-amber", "card-graphite"];
export const brands = ["Visa", "Mastercard", "Elo", "Amex", "Hipercard"];
export type Person = { id: Owner; name: string; nickname?: string | undefined; initials: string; color: string; photo?: string | undefined; photoPath?: string | undefined; email?: string | undefined; role?: "owner" | "member" };
export const initialsOf = (name: string) => { const w = name.trim().split(/\s+/).filter(Boolean); return ((w[0]?.[0] ?? "") + (w.length > 1 ? w[w.length - 1]![0] : w[0]?.[1] ?? "")).toUpperCase(); };
export const budgetGroups = [
  { name: "Necessidades" as Group, pct: 50, cls: "b-needs", icon: House },
  { name: "Desejos" as Group, pct: 30, cls: "b-wants", icon: ShoppingBag },
  { name: "Investimento" as Group, pct: 20, cls: "b-invest", icon: PiggyBank },
];

export const money = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
export const sum = (list: Debt[]) => list.reduce((s, d) => s + d.amount, 0);
export const isLate = (d: Debt) => !d.paid && parseISO(d.due) < startOfDay(new Date());
export const statusOf = (d: Debt): "paid" | "late" | "pending" => (d.paid ? "paid" : isLate(d) ? "late" : "pending");
export const fmtDay = (iso: string) => format(parseISO(iso), "d MMM", { locale: ptBR });
/** Paused/cancelled subscriptions are not owed, so they never count toward totals. */
export const counts = (d: Debt) => d.kind !== "Assinatura" || (d.subStatus ?? "Ativa") === "Ativa";


type Household = { id: string; name: string; role: "owner" | "member" };

type Store = {
  debts: Debt[]; scope: Scope; setScope: (s: Scope) => void; month: Date; changeMonth: (dir: number) => void; setMonth: (d: Date) => void;
  addMany: (d: Debt[]) => void; update: (id: string, patch: Partial<Debt>) => void; setAxis: (ids: string[], axis: StrategicAxis) => void; toggle: (id: string) => void; remove: (id: string) => void;
  sheet: { open: boolean; editing: Debt | null; category?: string | undefined }; openAdd: (preset?: { category?: string } | unknown) => void; openEdit: (d: Debt) => void; closeSheet: () => void;
  detail: Debt | null; openDetail: (d: Debt) => void; closeDetail: () => void;
  removeSeries: (id: string, mode: "one" | "next") => void;
  cats: Category[]; saveCat: (c: Category) => void; removeCat: (id: string, moveTo?: string) => void;
  cards: Card[]; saveCard: (c: Card) => void; removeCard: (id: string, mode: "unlink" | { moveTo: string }) => void;
  people: Person[]; savePerson: (p: Person) => Promise<void>;
  currentUserId: Owner; readNotes: string[]; markRead: (id: string) => void; markAllRead: (ids: string[]) => void;
  household: Household; reload: () => Promise<void>; signOut: () => Promise<void>;
};
const Ctx = createContext<Store | null>(null);

type DebtRow = {
  id: string; group_id: string; title: string; kind: string; amount: number; category_id: string | null; responsible_user_id: string | null;
  due_date: string; payment_method: string; installment_n: number | null; installment_of: number | null; recurrence: string; card_id: string | null;
  status: string; created_at: string; paid_at: string | null; sub_status: string | null; notes: string | null; reminder: string | null; strategic_axis: string | null;
};

const fail = (e: { message: string } | null) => { if (e) { console.error(e); toast.error("Não foi possível salvar", { description: e.message }); } };

/** Loads the signed-in member's shared space and keeps every page in sync with the database (and the other member, via realtime). */
export function QuittouProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [me, setMe] = useState<string>("");
  const [household, setHousehold] = useState<Household | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [debts, setDebts] = useState<Debt[]>([]);
  const [scope, setScope] = useState<Scope>("Juntos");
  const [month, setMonth] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1); });
  const [sheet, setSheet] = useState<Store["sheet"]>({ open: false, editing: null });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [readNotes, setReadNotes] = useState<string[]>([]);
  const catsRef = useRef<Category[]>([]); const cardsRef = useRef<Card[]>([]); const hhRef = useRef<string>("");

  const load = useCallback(async () => {
    try { await loadInner(); } catch (e) { console.error("[quittou] failed to load space", e); setStatus("error"); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);
  const loadInner = async () => {
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id; if (!uid) { navigate({ to: "/login", replace: true }); return; }
    setMe(uid);
    const { data: mem, error: memErr } = await supabase.from("household_members").select("household_id, role").eq("user_id", uid).eq("status", "active").limit(1).maybeSingle();
    if (memErr) throw memErr;
    if (!mem) { navigate({ to: "/onboarding", replace: true }); return; }
    const hh = mem.household_id; hhRef.current = hh;
    const [h, members, c, k, d, n] = await Promise.all([
      supabase.from("households").select("id, name").eq("id", hh).single(),
      supabase.from("household_members").select("user_id, role, joined_at").eq("household_id", hh).eq("status", "active").order("joined_at"),
      supabase.from("categories").select("*").eq("household_id", hh).order("created_at"),
      supabase.from("cards").select("*").eq("household_id", hh).order("created_at"),
      supabase.from("debts").select("*").eq("household_id", hh).order("due_date"),
      supabase.from("notifications").select("related_id").eq("household_id", hh).eq("user_id", uid).eq("type", "read"),
    ]);
    if (h.error) throw h.error; if (members.error) throw members.error;
    setHousehold({ id: hh, name: h.data?.name ?? "Nosso espaço", role: mem.role as Household["role"] });
    const ids = (members.data ?? []).map(m => m.user_id);
    const { data: profs, error: profErr } = await supabase.from("profiles").select("*").in("user_id", ids.length ? ids : [uid]);
    if (profErr) throw profErr;
    const paths = (profs ?? []).map(p => p.photo_url).filter((x): x is string => !!x);
    const signed = paths.length ? (await supabase.storage.from("avatars").createSignedUrls(paths, 60 * 60 * 24 * 7)).data ?? [] : [];
    const urlOf = (path?: string | null) => signed.find(x => x.path === path)?.signedUrl ?? undefined;
    const ppl: Person[] = (members.data ?? []).map(m => {
      const pr = profs?.find(p => p.user_id === m.user_id);
      const name = pr?.name || pr?.email?.split("@")[0] || "Pessoa";
      return { id: m.user_id, name, nickname: pr?.nickname ?? undefined, initials: initialsOf(pr?.nickname || name), color: pr?.color ?? "avatar-a", photo: urlOf(pr?.photo_url), photoPath: pr?.photo_url ?? undefined, email: pr?.email ?? undefined, role: m.role as Household["role"] };
    });
    // Current user first so "Pessoa 1" is always you.
    ppl.sort((a, b) => (a.id === uid ? -1 : b.id === uid ? 1 : 0));
    setPeople(ppl);
    const cl: Category[] = (c.data ?? []).map(x => ({ id: x.id, name: x.name, icon: x.icon, tone: x.tone, group: x.strategic_group as Group }));
    const kl: Card[] = (k.data ?? []).map(x => ({ id: x.id, name: x.name, bank: x.bank, brand: x.brand, digits: x.last_four, limit: Number(x.credit_limit), closingDay: x.closing_day, dueDay: x.due_day, owner: x.owner_user_id ?? "Ambos", tone: x.color }));
    catsRef.current = cl; cardsRef.current = kl; setCats(cl); setCards(kl);
    setDebts(((d.data ?? []) as unknown as DebtRow[]).map(r => ({
      id: r.id, groupId: r.group_id, title: r.title, kind: r.kind as Kind, amount: Number(r.amount),
      category: cl.find(x => x.id === r.category_id)?.name ?? "Outros", axis: toAxis(r.strategic_axis ?? cl.find(x => x.id === r.category_id)?.group), owner: r.responsible_user_id ?? "", due: r.due_date,
      method: r.payment_method, installment: r.installment_n && r.installment_of ? { n: r.installment_n, of: r.installment_of } : undefined,
      recurrence: r.recurrence, card: kl.find(x => x.id === r.card_id)?.name ?? "Nenhum", paid: r.status === "paid",
      createdAt: Date.parse(r.created_at), paidAt: r.paid_at ?? undefined, subStatus: (r.sub_status ?? undefined) as SubStatus | undefined,
      note: r.notes ?? undefined, reminder: r.reminder ?? undefined,
    })));
    setReadNotes((n.data ?? []).map(x => x.related_id).filter((x): x is string => !!x));
    if (!ppl.some(p => p.id === uid)) throw new Error("current user missing from members");
    setStatus("ready");
  };

  useEffect(() => { void load(); }, [load]);

  // Realtime: any change made by either member refreshes the shared data.
  // Realtime starts only after the first full boot, so events never race the initial load.
  useEffect(() => {
    if (!household || status !== "ready") return;
    let t: ReturnType<typeof setTimeout> | undefined;
    const bump = () => { clearTimeout(t); t = setTimeout(() => { void load(); }, 400); };
    const filter = `household_id=eq.${household.id}`;
    const ch = supabase.channel(`hh-${household.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "debts", filter }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "categories", filter }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "cards", filter }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "household_members", filter }, bump)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles" }, bump)
      .subscribe();
    return () => { clearTimeout(t); void supabase.removeChannel(ch); };
  }, [household, status, load]);

  const toRow = (d: Debt) => ({
    id: d.id, household_id: hhRef.current, group_id: d.groupId, title: d.title, kind: d.kind, amount: d.amount,
    category_id: catsRef.current.find(c => c.name === d.category)?.id ?? null, responsible_user_id: d.owner || null,
    due_date: d.due, payment_method: d.method, installment_n: d.installment?.n ?? null, installment_of: d.installment?.of ?? null,
    recurrence: d.recurrence, card_id: d.card === "Nenhum" ? null : cardsRef.current.find(c => c.name === d.card)?.id ?? null,
    status: d.paid ? "paid" : "pending", paid_at: d.paid ? d.paidAt ?? new Date().toISOString() : null,
    sub_status: d.subStatus ?? null, notes: d.note ?? null, reminder: d.reminder ?? null, strategic_axis: d.axis,
  });
  const writeDebts = async (list: Debt[]) => { if (list.length) fail((await supabase.from("debts").upsert(list.map(toRow))).error); };

  const saveCat: Store["saveCat"] = c => {
    const old = cats.find(x => x.id === c.id);
    if (old && old.name !== c.name) setDebts(l => l.map(d => (d.category === old.name ? { ...d, category: c.name } : d)));
    const next = old ? cats.map(x => (x.id === c.id ? c : x)) : [...cats, c];
    setCats(next); catsRef.current = next;
    void supabase.from("categories").upsert({ id: c.id, household_id: hhRef.current, name: c.name, icon: c.icon, tone: c.tone, strategic_group: c.group, created_by: me || null }).then(r => fail(r.error));
  };
  const removeCat: Store["removeCat"] = async (id, moveTo) => {
    const old = cats.find(x => x.id === id); if (!old) return;
    const target = moveTo ? cats.find(x => x.name === moveTo) : undefined;
    if (moveTo) setDebts(l => l.map(d => (d.category === old.name ? { ...d, category: moveTo } : d)));
    setCats(l => l.filter(x => x.id !== id));
    if (target) fail((await supabase.from("debts").update({ category_id: target.id }).eq("category_id", id)).error);
    fail((await supabase.from("categories").delete().eq("id", id)).error);
  };
  const saveCard: Store["saveCard"] = c => {
    const old = cards.find(x => x.id === c.id);
    if (old && old.name !== c.name) setDebts(l => l.map(d => (d.card === old.name ? { ...d, card: c.name } : d)));
    const next = old ? cards.map(x => (x.id === c.id ? c : x)) : [...cards, c];
    setCards(next); cardsRef.current = next;
    void supabase.from("cards").upsert({ id: c.id, household_id: hhRef.current, owner_user_id: c.owner === "Ambos" ? null : c.owner, name: c.name, bank: c.bank, brand: c.brand, last_four: c.digits, credit_limit: c.limit, closing_day: c.closingDay, due_day: c.dueDay, color: c.tone }).then(r => fail(r.error));
  };
  const removeCard: Store["removeCard"] = async (id, mode) => {
    const old = cards.find(x => x.id === id); if (!old) return;
    setDebts(l => l.map(d => (d.card !== old.name ? d : mode === "unlink" ? { ...d, card: "Nenhum" } : { ...d, card: mode.moveTo })));
    setCards(l => l.filter(x => x.id !== id));
    if (mode !== "unlink") { const t = cards.find(x => x.name === mode.moveTo); if (t) fail((await supabase.from("debts").update({ card_id: t.id }).eq("card_id", id)).error); }
    fail((await supabase.from("cards").delete().eq("id", id)).error);
  };
  const removeSeries: Store["removeSeries"] = async (id, mode) => {
    const t = debts.find(d => d.id === id); if (!t) return;
    const gone = debts.filter(d => (mode === "one" ? d.id === id : d.groupId === t.groupId && d.due >= t.due)).map(d => d.id);
    setDebts(l => l.filter(d => !gone.includes(d.id)));
    setDetailId(null);
    fail((await supabase.from("debts").delete().in("id", gone)).error);
  };
  const addMany: Store["addMany"] = created => {
    setDebts(l => [...l, ...created]);
    const first = created[0];
    if (first) { const base = parseISO(first.due); setMonth(new Date(base.getFullYear(), base.getMonth(), 1)); }
    void writeDebts(created);
  };
  const update: Store["update"] = (id, patch) => {
    const cur = debts.find(d => d.id === id); if (!cur) return;
    const next = { ...cur, ...patch };
    setDebts(l => l.map(d => (d.id === id ? next : d)));
    void writeDebts([next]);
  };
  const setAxis: Store["setAxis"] = (ids, axis) => {
    const next = debts.filter(d => ids.includes(d.id)).map(d => ({ ...d, axis }));
    setDebts(l => l.map(d => (ids.includes(d.id) ? { ...d, axis } : d)));
    void writeDebts(next);
  };
  const savePerson: Store["savePerson"] = async p => {
    if (p.id !== me) { toast.error("Cada pessoa edita apenas o próprio perfil."); return; }
    const cur = people.find(x => x.id === me);
    let photoPath = cur?.photoPath ?? null;
    if (p.photo?.startsWith("data:")) {
      const blob = await (await fetch(p.photo)).blob();
      const path = `${me}/avatar-${Date.now()}.${blob.type.split("/")[1] || "jpg"}`;
      const up = await supabase.storage.from("avatars").upload(path, blob, { contentType: blob.type, upsert: true });
      if (up.error) { fail(up.error); return; }
      if (photoPath) await supabase.storage.from("avatars").remove([photoPath]);
      photoPath = path;
    } else if (!p.photo && photoPath) {
      await supabase.storage.from("avatars").remove([photoPath]); photoPath = null;
    }
    setPeople(l => l.map(x => (x.id === me ? { ...p, initials: initialsOf(p.nickname || p.name), photoPath: photoPath ?? undefined } : x)));
    fail((await supabase.from("profiles").update({ name: p.name, nickname: p.nickname || null, color: p.color, photo_url: photoPath }).eq("user_id", me)).error);
    void load();
  };
  const markReadMany = (ids: string[]) => {
    const fresh = ids.filter(id => !readNotes.includes(id)); if (!fresh.length) return;
    setReadNotes(l => [...l, ...fresh]);
    void supabase.from("notifications").insert(fresh.map(id => ({ household_id: hhRef.current, user_id: me, type: "read", related_entity: "note", related_id: id, read_at: new Date().toISOString() }))).then(r => fail(r.error));
  };

  const meReady = household && people.some(p => p.id === me);
  if (status === "error") return (
    <AppBootScreen error onRetry={() => { setStatus("loading"); void load(); }}
      onSignOut={() => { void supabase.auth.signOut().then(() => navigate({ to: "/login", search: { redirect: undefined }, replace: true })); }} />
  );
  if (status !== "ready" || !meReady) return <AppBootScreen />;

  const value: Store = {
    debts, scope, setScope, month, setMonth,
    changeMonth: dir => setMonth(m => (dir > 0 ? addMonths(m, 1) : subMonths(m, 1))),
    addMany, update, setAxis,
    toggle: id => { const d = debts.find(x => x.id === id); if (d) update(id, { paid: !d.paid, paidAt: d.paid ? undefined : new Date().toISOString() }); },
    remove: id => { void removeSeries(id, "one"); },
    sheet, openAdd: preset => { const c = (preset as { category?: unknown } | undefined)?.category; setSheet({ open: true, editing: null, category: typeof c === "string" ? c : undefined }); }, openEdit: d => { setDetailId(null); setSheet({ open: true, editing: d }); },
    closeSheet: () => setSheet({ open: false, editing: null }),
    detail: debts.find(d => d.id === detailId) ?? null, openDetail: d => setDetailId(d.id), closeDetail: () => setDetailId(null),
    removeSeries, cats, saveCat, removeCat, cards, saveCard, removeCard,
    people, savePerson,
    currentUserId: me, readNotes,
    markRead: id => markReadMany([id]),
    markAllRead: markReadMany,
    household, reload: load,
    signOut: async () => { await supabase.auth.signOut(); navigate({ to: "/login", replace: true }); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useQuittou() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useQuittou must be used inside QuittouProvider");
  return s;
}

/** Shared month/scope figures so every page reads the same numbers. */
export function useMonthSummary() {
  const s = useQuittou();
  const monthKey = format(s.month, "yyyy-MM");
  const live = s.debts.filter(counts);
  const all = s.scope === "Juntos" ? live : live.filter(d => d.owner === s.scope);
  const inMonth = all.filter(d => d.due.startsWith(monthKey)).sort((a, b) => a.due.localeCompare(b.due));
  const pending = inMonth.filter(d => !d.paid);
  return {
    ...s, monthKey, live, all, inMonth, pending,
    groups: budgetGroups.map(g => ({ ...g, cats: s.cats.filter(c => c.group === g.name).map(c => c.name) })),
    catOf: (name: string) => s.cats.find(c => c.name === name),
    personOf: (id: string) => s.people.find(p => p.id === id),
    personStats: (id: Owner) => {
      const list = live.filter(d => d.owner === id && d.due.startsWith(monthKey));
      return { list, count: list.length, toPay: sum(list.filter(d => !d.paid)), paid: sum(list.filter(d => d.paid)), late: sum(list.filter(isLate)), pending: sum(list.filter(d => !d.paid && !isLate(d))) };
    },
    pendingOnly: sum(pending.filter(d => !isLate(d))),
    toPay: sum(pending), paid: sum(inMonth.filter(d => d.paid)), late: sum(inMonth.filter(isLate)), monthTotal: sum(inMonth),
  };
}
