import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { AsunaEvent, QuickNote } from '../../types/models';
import {
  Dot,
  Icon,
  dayLabel,
  realmCategories,
  small,
  surface,
} from '../ui/AsunaPrimitives';

export interface SearchResultItem {
  id: string;
  group: 'Eventos' | 'Lienzos (Cajas y Tags)' | 'Notas rápidas';
  title: string;
  subtitle: string;
  badge?: string;
  kind?: AsunaEvent['kind'];
  action: () => void;
}

export const CommandPalette = memo(function CommandPalette({
  open,
  onClose,
  entries,
  notes,
  onOpenEvent,
  onOpenNote,
}: {
  open: boolean;
  onClose: () => void;
  entries: AsunaEvent[];
  notes: QuickNote[];
  onOpenEvent: (entry: AsunaEvent) => void;
  onOpenNote: (note: QuickNote) => void;
}) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo<SearchResultItem[]>(() => {
    if (!open) return [];
    const q = query.trim().toLocaleLowerCase('es');
    const items: SearchResultItem[] = [];

    for (const entry of entries) {
      const catLabel = realmCategories[entry.category ?? 'personal'].label;
      const haystack = `${entry.title} ${entry.description} ${entry.date} ${catLabel}`.toLocaleLowerCase(
        'es'
      );
      if (!q || haystack.includes(q)) {
        items.push({
          id: `event-${entry.id}`,
          group: 'Eventos',
          title: entry.title,
          subtitle: `${dayLabel(entry.date)} · ${entry.time || 'Sin hora'}${
            entry.description ? ` — ${entry.description}` : ''
          }`,
          badge: catLabel,
          kind: entry.kind,
          action: () => {
            onOpenEvent(entry);
            onClose();
          },
        });
      }
    }

    for (const entry of entries) {
      for (const box of entry.boxes) {
        if (q && box.title.toLocaleLowerCase('es').includes(q)) {
          items.push({
            id: `box-${entry.id}-${box.id}`,
            group: 'Lienzos (Cajas y Tags)',
            title: `Caja: ${box.title}`,
            subtitle: `En evento "${entry.title}" (${dayLabel(entry.date)})`,
            badge: 'Caja',
            kind: entry.kind,
            action: () => {
              onOpenEvent(entry);
              onClose();
            },
          });
        }
        for (const tag of box.items) {
          const tagHaystack = `${tag.text} ${tag.url ?? ''} ${box.title}`.toLocaleLowerCase(
            'es'
          );
          if (q ? tagHaystack.includes(q) : items.length < 18) {
            items.push({
              id: `tag-${entry.id}-${box.id}-${tag.id}`,
              group: 'Lienzos (Cajas y Tags)',
              title: tag.text,
              subtitle: `Caja "${box.title}" → ${entry.title}`,
              badge:
                tag.kind === 'priority'
                  ? 'Prioridad'
                  : tag.kind === 'task'
                  ? tag.done
                    ? 'Tarea ✓'
                    : 'Tarea'
                  : tag.kind === 'link'
                  ? 'Link'
                  : 'Nota',
              kind: tag.kind === 'priority' ? 'priority' : entry.kind,
              action: () => {
                onOpenEvent(entry);
                onClose();
              },
            });
          }
        }
      }
    }

    for (const note of notes) {
      const noteHaystack = `${note.title} ${note.text}`.toLocaleLowerCase('es');
      if (!q || noteHaystack.includes(q)) {
        items.push({
          id: `note-${note.id}`,
          group: 'Notas rápidas',
          title: note.title || 'Nota sin título',
          subtitle: note.text ? note.text.slice(0, 90) : 'Nota rápida vacía',
          badge: 'Nota rápida',
          action: () => {
            onOpenNote(note);
            onClose();
          },
        });
      }
    }

    return items.slice(0, 30);
  }, [open, query, entries, notes, onOpenEvent, onOpenNote, onClose]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector(
      `[data-result-index="${selectedIndex}"]`
    ) as HTMLElement | null;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  if (!open) return null;

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length ? (prev + 1) % results.length : 0
      );
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
      return;
    }
    if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      results[selectedIndex].action();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Búsqueda rápida de Asuna"
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[85] flex items-start justify-center bg-[#030710cc] px-4 pt-[11vh] backdrop-blur-sm"
    >
      <div
        className={`${surface} w-full max-w-xl overflow-hidden border-cyan/35 bg-[#101c2e]/95 shadow-[0_20px_60px_#000000dd,0_0_25px_#00d8ff18]`}
      >
        <div className="flex items-center gap-3 border-b border-white/8 px-4 py-3">
          <span className="text-cyan">
            <Icon name="search" size={18} />
          </span>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar eventos, cajas, tags o notas rápidas..."
            className="min-h-9 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded p-1 text-muted hover:text-ink"
            >
              <Icon name="close" size={13} />
            </button>
          )}
          <kbd className="rounded border border-white/10 bg-[#0b1320] px-2 py-0.5 font-mono text-[11px] text-muted">
            ESC
          </kbd>
        </div>

        <ul
          ref={listRef}
          className="max-h-[55vh] space-y-1 overflow-y-auto p-2.5"
          role="listbox"
        >
          {results.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted">
              No se encontraron coincidencias para &ldquo;{query}&rdquo;.
            </li>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const prevGroup = idx > 0 ? results[idx - 1].group : null;
              const showGroupHeader = item.group !== prevGroup;

              return (
                <li key={item.id}>
                  {showGroupHeader && (
                    <div
                      className={`${small} mt-1 border-t border-white/5 px-3 pt-2.5 pb-1 text-[10px] text-cyan/85 first:mt-0 first:border-t-0`}
                    >
                      {item.group.toUpperCase()}
                    </div>
                  )}
                  <button
                    type="button"
                    data-result-index={idx}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.action}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'border border-cyan/40 bg-[#142c40] text-ink shadow-[inset_2px_0_0_#00d8ff]'
                        : 'border border-white/4 bg-[#0f1a2c]/60 text-muted hover:border-white/10 hover:bg-[#142234]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {item.kind ? (
                          <Dot kind={item.kind} />
                        ) : (
                          <span className="text-cyan">
                            <Icon name="note" size={13} />
                          </span>
                        )}
                        <span className="truncate text-sm font-semibold text-ink">
                          {item.title}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate pl-4 text-xs text-muted">
                        {item.subtitle}
                      </p>
                    </div>
                    {item.badge && (
                      <span className="shrink-0 rounded-md border border-cyan/25 bg-[#0c1828] px-2 py-0.5 font-mono text-[10px] text-cyan">
                        {item.badge}
                      </span>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-white/8 bg-[#0b1320]/90 px-4 py-2 font-mono text-[11px] text-muted">
          <span>↑↓ Navegar · Enter Abrir · Esc Cerrar</span>
          <span className="flex items-center gap-1.5 text-cyan">
            <span className="size-1.5 rounded-full bg-cyan" /> Asuna Search
          </span>
        </div>
      </div>
    </div>
  );
});
