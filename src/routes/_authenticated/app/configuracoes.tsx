import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Bell, ChevronRight, Database, Info, Palette, Tags, Wallet } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { pageHead } from "@/lib/meta";
import { PageHeader } from "@/components/quittou/ui";

export const Route = createFileRoute("/_authenticated/app/configuracoes")({
  head: pageHead("Configurações", "Aparência, notificações, moeda, categorias e dados do Quittou."),
  component: SettingsPage,
});

function SettingsPage() {
  const [notify, setNotify] = useState(true);
  return (
    <div className="page-stack">
      <PageHeader back title="Configurações" subtitle="Preferências do aplicativo" />
      <div className="glass-md menu-list">
        <label className="menu-item"><span className="cat-icon"><Palette className="size-5" /></span><span className="flex-1"><strong className="block">Aparência</strong><small className="text-sm text-muted-foreground">Tema claro</small></span></label>
        <label className="menu-item"><span className="cat-icon"><Bell className="size-5" /></span><span className="flex-1"><strong className="block">Notificações</strong><small className="text-sm text-muted-foreground">Avisar antes do vencimento</small></span><Switch checked={notify} onCheckedChange={setNotify} /></label>
        <div className="menu-item"><span className="cat-icon"><Wallet className="size-5" /></span><span className="flex-1"><strong className="block">Moeda</strong><small className="text-sm text-muted-foreground">Real brasileiro (R$)</small></span></div>
        <Link to="/app/categorias" className="menu-item"><span className="cat-icon"><Tags className="size-5" /></span><span className="flex-1"><strong className="block">Categorias</strong><small className="text-sm text-muted-foreground">Ver e organizar categorias</small></span><ChevronRight className="size-5 text-muted-foreground" /></Link>
        <div className="menu-item"><span className="cat-icon"><Database className="size-5" /></span><span className="flex-1"><strong className="block">Dados</strong><small className="text-sm text-muted-foreground">Salvos com segurança na sua conta</small></span></div>
        <div className="menu-item"><span className="cat-icon"><Info className="size-5" /></span><span className="flex-1"><strong className="block">Sobre o Quittou</strong><small className="text-sm text-muted-foreground">Dívidas do casal · v1.0</small></span></div>
      </div>
    </div>
  );
}
