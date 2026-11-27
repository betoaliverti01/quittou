import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, Camera, Check, ChevronRight, CreditCard, Database, Info, Palette, Repeat, Settings, Shield, Smartphone, Tags, Trash2, Users, Wallet } from "lucide-react";
import { toast } from "sonner";
import { pageHead } from "@/lib/meta";
import { fmtDay, initialsOf, money, useMonthSummary, type Person } from "@/lib/quittou";
import { Avatar, GlassCard, SectionHeader } from "@/components/quittou/ui";
import { Sheet } from "@/components/quittou/Sheet";

export const Route = createFileRoute("/_authenticated/app/perfil/")({
  head: pageHead("Meu perfil", "Seu perfil no Quittou: foto, nome, resumo das suas dívidas e acesso a categorias, cartões, assinaturas e configurações."),
  component: MyProfile,
});

const avatarColors = [{ id: "avatar-a", label: "Azul" }, { id: "avatar-b", label: "Lilás" }, { id: "avatar-c", label: "Verde" }, { id: "avatar-d", label: "Amarelo" }, { id: "avatar-e", label: "Pêssego" }];
type ItemPath = "/app/perfil/casal" | "/app/categorias" | "/app/cartoes" | "/app/assinaturas" | "/app/configuracoes";
type Item = { icon: typeof Users; title: string; desc: string; to?: ItemPath };

const sections: { title: string; items: Item[] }[] = [
  { title: "Organização", items: [
    { icon: Users, title: "Perfil do casal", desc: "Veja os dados e comparativos dos dois", to: "/app/perfil/casal" },
    { icon: Tags, title: "Categorias", desc: "Organize seus compromissos", to: "/app/categorias" },
    { icon: CreditCard, title: "Cartões", desc: "Gerencie cartões e faturas", to: "/app/cartoes" },
    { icon: Repeat, title: "Assinaturas", desc: "Acompanhe cobranças recorrentes", to: "/app/assinaturas" },
  ] },
  { title: "Preferências", items: [
    { icon: Bell, title: "Notificações", desc: "Lembretes de vencimento", to: "/app/configuracoes" },
    { icon: Palette, title: "Aparência", desc: "Tema e cores", to: "/app/configuracoes" },
    { icon: Wallet, title: "Moeda", desc: "Real brasileiro (R$)", to: "/app/configuracoes" },
    { icon: Database, title: "Dados", desc: "Exportar e limpar dados", to: "/app/configuracoes" },
    { icon: Settings, title: "Configurações", desc: "Todas as preferências", to: "/app/configuracoes" },
  ] },
  { title: "Quittou", items: [
    { icon: Info, title: "Sobre o Quittou", desc: "Organize as dívidas do casal" },
    { icon: Shield, title: "Privacidade", desc: "Só quem está no seu espaço vê seus dados" },
    { icon: Smartphone, title: "Versão do aplicativo", desc: "1.0" },
  ] },
];

function MyProfile() {
  const s = useMonthSummary();
  const me = s.personOf(s.currentUserId)!;
  const x = s.personStats(me.id);
  const next = x.list.filter(d => !d.paid).sort((a, b) => a.due.localeCompare(b.due))[0];
  const [editing, setEditing] = useState(false);

  return (
    <div className="page-stack">
      <GlassCard className="profile-top">
        <Avatar person={me} size="xl" />
        <div className="min-w-0">
          <h1 className="profile-name">{me.name}</h1>
          {me.nickname && <p className="text-sm text-muted-foreground">{me.nickname}</p>}
        </div>
        <button type="button" className="btn-glass" onClick={() => setEditing(true)}>Editar perfil</button>
      </GlassCard>

      <section>
        <SectionHeader title="Meu resumo" />
        <GlassCard className="p-5">
          <p className="text-sm text-muted-foreground">Total a pagar</p>
          <p className="detail-amount">{money(x.toPay)}</p>
          <div className="mini-kpis mt-4">
            <div className="text-paid"><small>Pago</small><strong>{money(x.paid)}</strong></div>
            <div className="text-pending"><small>Pendente</small><strong>{money(x.pending)}</strong></div>
            <div className="text-late"><small>Atrasado</small><strong>{money(x.late)}</strong></div>
            <div><small>Compromissos</small><strong>{x.count}</strong></div>
          </div>
          <div className="fin-row mt-4"><span>Próximo vencimento</span><strong>{next ? `${next.title} · ${fmtDay(next.due)}` : "—"}</strong></div>
        </GlassCard>
      </section>

      {sections.map(sec => (
        <section key={sec.title}>
          <SectionHeader title={sec.title} />
          <div className="profile-list">
            {sec.items.map(i => {
              const body = <><span className="cat-icon"><i.icon className="size-5" /></span><span className="flex-1 min-w-0"><strong className="block">{i.title}</strong><small className="text-sm text-muted-foreground">{i.desc}</small></span>{i.to && <ChevronRight className="size-5 text-muted-foreground" />}</>;
              return i.to ? <Link key={i.title} to={i.to} className="menu-item">{body}</Link> : <div key={i.title} className="menu-item">{body}</div>;
            })}
          </div>
        </section>
      ))}
      <button type="button" className="btn-glass w-full" onClick={() => void s.signOut()}>Sair da conta</button>
      {editing && <EditProfile person={me} onClose={() => setEditing(false)} />}
    </div>
  );
}

function EditProfile({ person, onClose }: { person: Person; onClose: () => void }) {
  const { savePerson } = useMonthSummary();
  const [p, setP] = useState<Person>(person);
  const onPhoto = (file?: File) => { if (!file) return; const r = new FileReader(); r.onload = () => setP(v => ({ ...v, photo: String(r.result) })); r.readAsDataURL(file); };
  return (
    <Sheet title="Editar perfil" onClose={onClose}>
      <div className="grid gap-4">
        <div className="edit-photo">
          <Avatar person={p} size="xl" />
          <div className="flex gap-2 flex-wrap justify-center">
          <label className="btn-glass px-4 inline-flex items-center gap-2 cursor-pointer"><Camera className="size-4" />{p.photo ? "Trocar foto" : "Adicionar foto"}<input type="file" accept="image/*" className="sr-only" onChange={e => onPhoto(e.target.files?.[0])} /></label>
          {p.photo && <button type="button" className="btn-glass px-4 inline-flex items-center gap-2" onClick={() => setP({ ...p, photo: undefined })}><Trash2 className="size-4" />Remover</button>}
          </div>
        </div>
        <label className="flow-label">Nome<input className="field" value={p.name} onChange={e => setP({ ...p, name: e.target.value, initials: initialsOf(e.target.value) || p.initials })} /></label>
        <label className="flow-label">Apelido (opcional)<input className="field" value={p.nickname ?? ""} onChange={e => setP({ ...p, nickname: e.target.value || undefined })} /></label>
        <div className="flow-label">Cor de identificação<div className="color-pick">{avatarColors.map(c => <button key={c.id} type="button" aria-label={`Cor ${c.label}`} aria-pressed={p.color === c.id} className={`${c.id} ${p.color === c.id ? "is-active" : ""}`} onClick={() => setP({ ...p, color: c.id })}>{p.color === c.id && <Check className="size-4" />}<small>{c.label}</small></button>)}</div></div>
        <button type="button" className="btn-primary" disabled={!p.name.trim()} onClick={() => { savePerson({ ...p, name: p.name.trim() }); toast.success("Perfil atualizado"); onClose(); }}>Salvar alterações</button>
      </div>
    </Sheet>
  );
}
