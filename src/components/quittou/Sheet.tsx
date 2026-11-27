import { useEffect, type ReactNode } from "react";
import { ArrowLeft, X } from "lucide-react";

export function Sheet({ title, onClose, onBack, children }: { title: string; onClose: () => void; onBack?: (() => void) | undefined; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" onMouseDown={onClose}>
      <div className="sheet glass-strong" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}>
        <span className="sheet-grip" aria-hidden />
        <div className="sheet-head">
          {onBack && <button type="button" className="icon-btn" aria-label="Voltar" onClick={onBack}><ArrowLeft className="size-5" /></button>}
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={onClose}><X className="size-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
