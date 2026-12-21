import { memo, useEffect, useState } from 'react';
import { useAsunaStore } from '../../store/useAsunaStore';
import type { QuickNote } from '../../types/models';
import { Icon, iconButton } from '../ui/AsunaPrimitives';

export const NoteEditor = memo(function NoteEditor({
  note,
  change,
  pinned,
  toggle,
  detach,
  onDelete,
}: {
  note: QuickNote;
  change: (note: QuickNote) => void;
  pinned: boolean;
  toggle: () => void;
  detach?: () => void;
  onDelete?: () => void;
}) {
  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-white/8 bg-[#122235]/95 shadow-lg backdrop-blur-md transition hover:border-cyan/35">
      <div className="flex min-w-0 items-center gap-1 border-b border-white/7 px-2.5 text-cyan">
        <Icon name="note" size={17} />
        <input
          aria-label="Título de la nota"
          className="min-h-11 min-w-0 flex-1 rounded bg-transparent px-1.5 text-sm font-semibold text-ink focus:outline-none"
          value={note.title}
          onChange={(e) => change({ ...note, title: e.target.value })}
        />
        <button
          className={`${iconButton} ${pinned ? 'bg-cyan/15 text-cyan' : ''}`}
          aria-pressed={pinned}
          aria-label={pinned ? 'Desfijar nota' : 'Fijar nota'}
          title={pinned ? 'Desfijar nota en Asuna' : 'Fijar esquina en Asuna'}
          onClick={toggle}
        >
          <Icon name="pin" />
        </button>
        {detach && (
          <button
            className={iconButton}
            aria-label="Desacoplar en pantalla (Always on Top)"
            title="Desacoplar / Fijar en pantalla (Ventana flotante Always-on-Top)"
            onClick={detach}
          >
            <Icon name="external" />
          </button>
        )}
        {onDelete && (
          <button
            className={`${iconButton} hover:text-[#ff6b81]`}
            aria-label="Eliminar nota"
            title="Eliminar nota"
            onClick={onDelete}
          >
            <Icon name="trash" size={16} />
          </button>
        )}
      </div>
      <textarea
        aria-label="Contenido de la nota"
        className="min-h-36 w-full resize-y rounded-b-xl bg-transparent px-4 py-3 text-sm leading-6 text-ink placeholder:text-muted/60 focus:outline-none"
        placeholder="Escribe lo que quieras recordar…"
        value={note.text}
        onChange={(e) => change({ ...note, text: e.target.value })}
      />
    </article>
  );
});

/**
 * Ventana flotante dedicada para Electron (#sticky?noteId=...)
 * Sin bordes, translúcida y Always-on-Top
 */
export function StickyNoteWindow({ noteId }: { noteId: string }) {
  const notes = useAsunaStore((s) => s.notes);
  const upsertNote = useAsunaStore((s) => s.upsertNote);
  const initRealtimeSync = useAsunaStore((s) => s.initRealtimeSync);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);

  useEffect(() => {
    document.body.classList.add('sticky-window-body');
    const cleanup = initRealtimeSync();
    return () => {
      document.body.classList.remove('sticky-window-body');
      cleanup();
    };
  }, [initRealtimeSync]);

  const currentNote: QuickNote = notes.find((n) => n.id === noteId) ?? {
    id: noteId,
    userId: 'local-user',
    title: 'Nota Rápida',
    text: '',
    updatedAt: Date.now(),
  };

  const handleToggleTop = async () => {
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    if (window.asunaAPI) {
      await window.asunaAPI.toggleStickyAlwaysOnTop(noteId, next);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden rounded-2xl border border-cyan/40 bg-[#0e1d2de6] text-ink shadow-[0_12px_40px_#000000cc,inset_0_0_20px_#00d8ff14] backdrop-blur-xl">
      <header className="app-drag-region flex h-11 shrink-0 items-center justify-between border-b border-white/10 bg-[#0a1522]/90 px-3">
        <div className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00d8ff]" />
          <span className="text-xs font-semibold text-ink">Asuna</span>
          <span className="h-3 w-px bg-white/10" />
          <span className="rounded border border-cyan/25 bg-cyan/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan">
            Nota Flotante
          </span>
        </div>
        <div className="app-no-drag flex items-center gap-1">
          <button
            onClick={handleToggleTop}
            title={alwaysOnTop ? 'Fijada siempre encima (Always on Top)' : 'Fijar encima'}
            className={`inline-flex size-8 items-center justify-center rounded-md transition ${
              alwaysOnTop
                ? 'bg-cyan/15 text-cyan'
                : 'text-muted hover:bg-cyan/10 hover:text-ink'
            }`}
          >
            <Icon name="pin" size={15} />
          </button>
          <button
            onClick={() => void window.asunaAPI?.showMainWindow()}
            title="Abrir Centro de Mando Asuna"
            className="inline-flex size-8 items-center justify-center rounded-md text-muted transition hover:bg-cyan/10 hover:text-cyan"
          >
            <Icon name="external" size={15} />
          </button>
          <button
            onClick={() => void window.asunaAPI?.closeStickyNote(noteId)}
            title="Cerrar ventana flotante"
            className="inline-flex size-8 items-center justify-center rounded-md text-muted transition hover:bg-[#ff6b81]/20 hover:text-[#ff6b81]"
          >
            <Icon name="close" size={15} />
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col p-3">
        <input
          aria-label="Título de la nota rápida"
          className="mb-2 w-full border-b border-white/10 bg-transparent pb-1.5 font-display text-xl font-bold text-ink focus:border-cyan focus:outline-none"
          placeholder="Título de la nota..."
          value={currentNote.title}
          onChange={(e) =>
            void upsertNote({ ...currentNote, title: e.target.value })
          }
        />
        <textarea
          aria-label="Contenido de la nota rápida"
          className="w-full flex-1 resize-none bg-transparent text-sm leading-6 text-ink placeholder:text-muted/60 focus:outline-none"
          placeholder="Escribe tus ideas, comandos o recordatorios aquí (se sincroniza al instante)..."
          value={currentNote.text}
          onChange={(e) =>
            void upsertNote({ ...currentNote, text: e.target.value })
          }
        />
      </div>
    </div>
  );
}
