import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppBootScreen } from "@/components/quittou/BootScreen";
import { CalendarDays, CreditCard, ListChecks, Repeat, Target } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const title = "Quittou — Organizem o que precisa ser pago. Juntos.";
const desc = "Contas, dívidas, cartões e vencimentos organizados em um só lugar para vocês acompanharem tudo com clareza.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title }, { name: "description", content: desc },
      { property: "og:title", content: title }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: ListChecks, t: "Dívidas", d: "Cadastre cada compromisso em poucos passos." },
  { icon: CalendarDays, t: "Calendário", d: "Veja o que vence em cada dia do mês." },
  { icon: CreditCard, t: "Cartões", d: "Faturas, limites e compras parceladas." },
  { icon: Repeat, t: "Assinaturas", d: "Cobranças recorrentes sem surpresa." },
  { icon: Target, t: "Planejamento", d: "Compare com a referência 50/30/20." },
];
const axes = [{ n: "Necessidades", v: 57, r: 50, cls: "b-needs" }, { n: "Desejos", v: 26, r: 30, cls: "b-wants" }, { n: "Investimento", v: 17, r: 20, cls: "b-invest" }];
const demoPeople = [
  { n: "Ana", i: "AN", c: "avatar-a", tot: "R$ 640,00", paid: "R$ 1.200,00", pend: "R$ 560,00", late: "R$ 80,00" },
  { n: "Rafa", i: "RA", c: "avatar-b", tot: "R$ 910,00", paid: "R$ 300,00", pend: "R$ 910,00", late: "R$ 0,00" },
];

function MiniCalendar() {
  const marks: Record<number, string[]> = { 1: ["late"], 5: ["paid"], 10: ["due"], 12: ["due"], 15: ["due", "paid"], 20: ["due"] };
  return (
    <div className="calendar-grid cal-compact">
      {["D", "S", "T", "Q", "Q", "S", "S"].map((w, i) => <span key={i} className="calendar-weekday">{w}</span>)}
      {Array.from({ length: 35 }, (_, i) => i - 3).map(d => (
        <span key={d} className={`calendar-day ${d < 1 || d > 31 ? "is-out" : ""} ${d === 15 ? "is-selected" : ""}`}>
          {d < 1 ? 27 + d + 3 : d > 31 ? d - 31 : d}
          {marks[d] && <span className="cal-dots">{marks[d]!.map(m => <i key={m} className={`dot dot-${m}`} />)}</span>}
        </span>
      ))}
    </div>
  );
}

function Landing() {
  const navigate = useNavigate();
  // Returning with a valid session (e.g. reopening the installed app) goes straight in.
  // Splash until the stored session is checked, so signed-in users never see the landing flash.
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/app", replace: true }); else setChecking(false);
    }, () => setChecking(false));
  }, [navigate]);
  if (checking) return <AppBootScreen />;

  return (
    <div className="landing">
      <header className="land-top shell-width">
        <Link to="/" className="wordmark">Quittou</Link>
        <nav className="flex items-center gap-2">
          <Link to="/login" search={{ redirect: undefined }} className="land-link">Entrar</Link>
          <Link to="/cadastro" search={{ redirect: undefined }} className="btn-primary land-cta-sm">Criar conta</Link>
        </nav>
      </header>

      <section className="land-hero shell-width">
        <div className="land-copy">
          <h1>Organizem o que precisa ser pago. <em>Juntos.</em></h1>
          <p>{desc}</p>
          <div className="flex flex-wrap gap-3">
            <Link to="/cadastro" search={{ redirect: undefined }} className="btn-primary px-6">Criar minha conta</Link>
            <Link to="/login" search={{ redirect: undefined }} className="btn-glass px-6">Entrar</Link>
          </div>
        </div>
        <div className="land-demo" aria-label="Exemplo da tela inicial do Quittou">
          <div className="hero-card">
            <span className="hero-chip">Juntos</span>
            <p className="hero-label">Total a pagar</p>
            <p className="hero-total">R$ 1.550,00</p>
            <div className="hero-stats">
              <span><small>Pago</small><strong>R$ 1.500,00</strong></span>
              <span><small>Em atraso</small><strong>R$ 80,00</strong></span>
            </div>
          </div>
          <div className="glass-md p-4"><MiniCalendar /></div>
        </div>
      </section>

      <section className="land-section shell-width">
        <h2>Tudo o que vocês precisam pagar, organizado.</h2>
        <div className="land-features">
          {features.map(f => <div key={f.t} className="glass-md land-feature"><span className="cat-icon"><f.icon className="size-5" /></span><strong>{f.t}</strong><p>{f.d}</p></div>)}
        </div>
      </section>

      <section className="land-section shell-width">
        <h2>Cada um sabe o que precisa pagar.</h2>
        <p className="land-lead">Os dois acompanham o mesmo espaço, mas cada compromisso pode ter seu responsável.</p>
        <div className="people-pair">
          {demoPeople.map(p => (
            <div key={p.n} className={`glass-md person-card person-tint tint-${p.c}`}>
              <div className="person-top"><span className={`avatar avatar-md ${p.c}`}>{p.i}</span><p className="person-name">{p.n}</p></div>
              <p className="person-label">Total a pagar</p><p className="person-total">{p.tot}</p>
              <div className="person-stats">
                <span className="st st-paid"><small>Pago</small><strong>{p.paid}</strong></span>
                <span className="st st-pending"><small>Pendente</small><strong>{p.pend}</strong></span>
                <span className="st st-late"><small>Atrasado</small><strong>{p.late}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="land-section shell-width">
        <h2>Planejem juntos.</h2>
        <p className="land-lead">Acompanhem a distribuição dos compromissos e comparem com a referência 50/30/20.</p>
        <div className="glass-md p-5 grid gap-4">
          {axes.map(a => (
            <div key={a.n} className={a.cls}>
              <div className="flex justify-between text-sm font-bold"><span>{a.n}</span><span>{a.v}% <span className="text-muted-foreground font-medium">/ ref. {a.r}%</span></span></div>
              <div className="cmp-bar"><span className="group-fill" style={{ width: `${a.v}%` }} /><i style={{ left: `${a.r}%` }} /></div>
            </div>
          ))}
        </div>
      </section>

      <section className="land-final shell-width">
        <h2>Comecem a organizar juntos.</h2>
        <Link to="/cadastro" search={{ redirect: undefined }} className="btn-primary px-6">Criar minha conta</Link>
        <Link to="/login" search={{ redirect: undefined }} className="land-link">Já tenho conta</Link>
      </section>
    </div>
  );
}
