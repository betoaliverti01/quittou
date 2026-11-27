import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, CalendarClock, CheckCircle2, Clock3, Heart, TriangleAlert } from "lucide-react";
import { useQuittou } from "@/lib/quittou";
import { deriveNotes, groupNotes, type NoteTone } from "@/lib/notifications";
import { Sheet } from "./Sheet";

const icons: Record<NoteTone, typeof Bell> = { paid: CheckCircle2, pending: Clock3, late: TriangleAlert, due: CalendarClock, couple: Heart };

export function useNotes() {
  const { debts, cards, people, currentUserId, readNotes } = useQuittou();
  const notes = useMemo(() => deriveNotes(debts, cards, people, currentUserId), [debts, cards, people, currentUserId]);
  const unread = notes.filter(n => !readNotes.includes(n.id));
  return { notes, unread };
}

export function NotificationBell({ withLabel }: { withLabel?: boolean }) {
  const [open, setOpen] = useState(false);
  const { unread } = useNotes();
  return (
    <>
      <button type="button" className={withLabel ? "side-link w-full" : "bell-btn"} aria-label="Abrir notificações" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="relative inline-grid"><Bell className={withLabel ? "size-[18px]" : "size-5"} />{unread.length > 0 && <span className="bell-badge">{unread.length}</span>}</span>
        {withLabel && "Notificações"}
      </button>
      {open && createPortal(<NotificationsSheet onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function NotificationsSheet({ onClose }: { onClose: () => void }) {
  const { readNotes, markRead, markAllRead } = useQuittou();
  const { notes, unread } = useNotes();
  const groups = groupNotes(notes);
  return (
    <Sheet title="Notificações" onClose={onClose}>
      {unread.length > 0 && <button type="button" className="section-link mb-3" onClick={() => markAllRead(notes.map(n => n.id))}>Marcar todas como lidas</button>}
      {groups.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma notificação.</p>}
      <div className="grid gap-5">
        {groups.map(({ g, items }) => (
          <section key={g}>
            <h3 className="note-group">{g}</h3>
            <div className="grid gap-2">
              {items.map(n => {
                const Icon = icons[n.tone];
                const read = readNotes.includes(n.id);
                return (
                  <button key={n.id} type="button" className={`note note-${n.tone} ${read ? "is-read" : ""}`} onClick={() => markRead(n.id)} aria-label={read ? n.text : `${n.text} — marcar como lida`}>
                    <span className="note-icon"><Icon className="size-4" /></span>
                    <span className="flex-1 text-left text-sm">{n.text}</span>
                    {!read && <i className="note-dot" aria-hidden />}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
