import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, RefreshCw, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Invite = { token: string; code: string; expires_at: string };

/** Generates a 48h invite (link, QR code and short code) to bring the second person into the space. */
export function InvitePanel() {
  const [inv, setInv] = useState<Invite | null>(null);
  const [busy, setBusy] = useState(false);
  const link = inv ? `${window.location.origin}/convite/${inv.token}` : "";

  const create = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("create_invite");
    setBusy(false);
    if (error) { toast.error(error.message.includes("full") ? "Seu espaço já tem duas pessoas." : "Não foi possível gerar o convite."); return; }
    setInv((data as Invite[])[0] ?? null);
  };
  const cancel = async () => { await supabase.rpc("cancel_invite"); setInv(null); toast.success("Convite cancelado"); };
  const copy = async () => { await navigator.clipboard.writeText(link); toast.success("Link copiado"); };
  const share = async () => {
    const text = "Quero organizar nossas contas com você no Quittou. Use este convite para entrar no nosso espaço.";
    if (navigator.share) { try { await navigator.share({ title: "Convite Quittou", text, url: link }); } catch { /* user closed the share sheet */ } }
    else await copy();
  };

  if (!inv) return (
    <div className="invite-panel">
      <p className="text-sm text-muted-foreground">Convide a outra pessoa para ver e organizar as mesmas contas.</p>
      <button type="button" className="btn-primary" disabled={busy} onClick={create}>{busy ? "Gerando…" : "Convidar pessoa"}</button>
    </div>
  );
  return (
    <div className="invite-panel">
      <h3 className="font-bold">Convidar para o Quittou</h3>
      <div className="invite-qr"><QRCodeSVG value={link} size={176} bgColor="transparent" fgColor="currentColor" /></div>
      <p className="text-sm text-muted-foreground text-center">Escaneie para entrar no nosso espaço.</p>
      <p className="invite-code">Código: <strong>{inv.code}</strong></p>
      <p className="text-xs text-muted-foreground text-center">Válido por 48 horas.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-primary col-span-2 inline-flex items-center justify-center gap-2" onClick={share}><Share2 className="size-4" />Compartilhar convite</button>
        <button type="button" className="btn-glass inline-flex items-center justify-center gap-2" onClick={copy}><Copy className="size-4" />Copiar link</button>
        <button type="button" className="btn-glass inline-flex items-center justify-center gap-2" onClick={create}><RefreshCw className="size-4" />Gerar novo</button>
        <button type="button" className="text-sm text-muted-foreground col-span-2 inline-flex items-center justify-center gap-1" onClick={cancel}><X className="size-4" />Cancelar convite</button>
      </div>
    </div>
  );
}
