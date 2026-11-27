import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Home, ListChecks, Plus, Target } from "lucide-react";
import { useQuittou } from "@/lib/quittou";
import { AddDebtFlow } from "./AddDebtFlow";
import { DebtDetailSheet } from "./DebtDetailSheet";
import { NotificationBell } from "./Notifications";
import { Avatar } from "./ui";

const navLeft = [
  { to: "/app" as const, label: "Início", icon: Home },
  { to: "/app/calendario" as const, label: "Calendário", icon: CalendarDays },
];
const navRight = [
  { to: "/app/dividas" as const, label: "Dívidas", icon: ListChecks },
  { to: "/app/planejamento" as const, label: "Planejamento", icon: Target },
];
type NavItem = (typeof navLeft)[number] | (typeof navRight)[number];

function Wordmark() {
  return <Link to="/app" className="wordmark" aria-label="Quittou — início">Quittou</Link>;
}

function usePath() { return useRouterState({ select: s => s.location.pathname }); }

function MeLink({ withName }: { withName?: boolean }) {
  const { people, currentUserId } = useQuittou();
  const me = people.find(p => p.id === currentUserId);
  const active = usePath().startsWith("/app/perfil");
  return (
    <Link to="/app/perfil" className={withName ? `side-link side-me ${active ? "is-active" : ""}` : "me-btn"} aria-label="Abrir perfil">
      <Avatar person={me} size={withName ? "sm" : "md"} />{withName && me && <span className="truncate">{me.nickname || me.name}</span>}
    </Link>
  );
}

export function BottomNavigation() {
  const path = usePath();
  const { openAdd } = useQuittou();
  const item = (n: NavItem) => {
    const on = path === n.to;
    return (
      <Link key={n.to} to={n.to} className={`nav-item ${on ? "is-active" : ""}`} aria-current={on ? "page" : undefined}>
        <n.icon className="size-[22px]" /><span>{n.label}</span>
      </Link>
    );
  };
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {navLeft.map(item)}
      <div className="nav-add-slot">
        <button type="button" className="nav-add" aria-label="Adicionar dívida" onClick={openAdd}><Plus className="size-7" /></button>
        <span>Adicionar</span>
      </div>
      {navRight.map(item)}
    </nav>
  );
}

function Sidebar() {
  const path = usePath();
  const { openAdd } = useQuittou();
  return (
    <aside className="sidebar" aria-label="Navegação">
      <Wordmark />
      <nav className="side-group">
        {[...navLeft, ...navRight].map(n => (
          <Link key={n.to} to={n.to} className={`side-link ${path === n.to ? "is-active" : ""}`} aria-current={path === n.to ? "page" : undefined}><n.icon className="size-[18px]" />{n.label}</Link>
        ))}
      </nav>
      <button type="button" className="btn-primary side-add" onClick={openAdd}><Plus className="size-5" />Adicionar dívida</button>
      <div className="side-group side-foot">
        <NotificationBell withLabel />
        <MeLink withName />
      </div>
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="app-main">
        <header className="topbar">
          <div className="shell-width flex items-center justify-between gap-4">
            <Wordmark />
            <div className="flex items-center gap-2"><NotificationBell /><MeLink /></div>
          </div>
        </header>
        <main className="shell-width page-main">{children}</main>
      </div>
      <BottomNavigation />
      <AddDebtFlow />
      <DebtDetailSheet />
    </div>
  );
}
