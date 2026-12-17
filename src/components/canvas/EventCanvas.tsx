import { useRef, useState } from 'react';
import type { FormEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { AsunaEvent, CanvasBox, CanvasTag, TagKind } from '../../types/models';
import {
  Dialog,
  Icon,
  field,
  iconButton,
  primary,
  realmCategories,
  secondary,
  small,
  surface,
  uid,
} from '../ui/CardinalPrimitives';

export function EventCanvas({
  entry,
  update,
  onDeleteEvent,
  back,
}: {
  entry: AsunaEvent;
  update: (entry: AsunaEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  back: () => void;
}) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [itemBox, setItemBox] = useState<string | null>(null);
  const [newTagKind, setNewTagKind] = useState<TagKind>('note');
  const movement = useRef<{
    id?: string;
    x: number;
    y: number;
    px: number;
    py: number;
  } | null>(null);

  const boxUpdate = (id: string, change: (box: CanvasBox) => CanvasBox) =>
    update({
      ...entry,
      boxes: entry.boxes.map((box) => (box.id === id ? change(box) : box)),
    });

  const deleteBox = (boxId: string) =>
    update({
      ...entry,
      boxes: entry.boxes.filter((b) => b.id !== boxId),
    });

  const start = (e: ReactPointerEvent<HTMLElement>, box?: CanvasBox) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    movement.current = {
      id: box?.id,
      x: e.clientX,
      y: e.clientY,
      px: box?.x ?? pan.x,
      py: box?.y ?? pan.y,
    };
  };

  const move = (e: ReactPointerEvent<HTMLElement>) => {
    const s = movement.current;
    if (!s) return;
    const scale = s.id ? zoom : 1;
    const x = Math.round(s.px + (e.clientX - s.x) / scale);
    const y = Math.round(s.py + (e.clientY - s.y) / scale);
    if (s.id) {
      boxUpdate(s.id, (box) => ({ ...box, x, y, updatedAt: Date.now() }));
    } else {
      setPan({ x, y });
    }
  };

  const end = () => {
    movement.current = null;
  };

  const shiftItem = (id: string, dest: string, before?: string) => {
    const item = entry.boxes.flatMap((box) => box.items).find((i) => i.id === id);
    if (!item || id === before) return;
    update({
      ...entry,
      boxes: entry.boxes.map((box) => {
        const items = box.items.filter((existing) => existing.id !== id);
        if (box.id === dest) {
          const insertion = items.findIndex((existing) => existing.id === before);
          const moved: CanvasTag = {
            ...item,
            boxId: dest,
            updatedAt: Date.now(),
          };
          items.splice(insertion < 0 ? items.length : insertion, 0, moved);
        }
        return {
          ...box,
          items: items.map((it, idx) => ({ ...it, order: idx })),
        };
      }),
    });
  };

  const handleOpenLink = (url?: string) => {
    if (!url) return;
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    if (window.asunaAPI) {
      void window.asunaAPI.openExternalUrl(normalized);
    } else {
      window.open(normalized, '_blank', 'noopener,noreferrer');
    }
  };

  const handleCreateTag = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!itemBox) return;
    const data = new FormData(e.currentTarget);
    const text = String(data.get('text')).trim();
    if (!text) {
      const el = e.currentTarget.elements.namedItem('text') as HTMLInputElement;
      el.setCustomValidity('Escribe un elemento.');
      el.reportValidity();
      return;
    }
    const kind = data.get('kind') as TagKind;
    const alertAt = kind === 'priority' ? String(data.get('alertAt') || '').trim() || null : null;
    const rawUrl = kind === 'link' ? String(data.get('url') || '').trim() : undefined;

    boxUpdate(itemBox, (box) => ({
      ...box,
      items: [
        ...box.items,
        {
          id: uid(),
          userId: entry.userId,
          eventId: entry.id,
          boxId: box.id,
          kind,
          text,
          order: box.items.length,
          done: kind === 'task' ? false : undefined,
          alertAt,
          url: rawUrl,
          updatedAt: Date.now(),
        },
      ],
    }));
    setItemBox(null);
    setNewTagKind('note');
  };

  const catInfo = realmCategories[entry.category ?? 'personal'];

  return (
    <section className={`${surface} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <button className={iconButton} aria-label="Volver a eventos" onClick={back}>
          <Icon name="left" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className={`${small} text-cyan`}>LIENZO DE EVENTO</p>
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[11px] ${catInfo.badge}`}
            >
              {catInfo.label}
            </span>
            <span className="font-mono text-xs text-muted">
              {entry.date} // {entry.time}
            </span>
          </div>
          <h2 className="break-words font-display text-3xl font-bold">{entry.title}</h2>
        </div>
        <button
          className={`${secondary} hover:border-[#ff6b81]/60 hover:text-[#ff6b81]`}
          onClick={() => {
            onDeleteEvent(entry.id);
            back();
          }}
          title="Eliminar evento"
        >
          <Icon name="trash" size={16} /> Eliminar
        </button>
        <button
          className={primary}
          onClick={() =>
            update({
              ...entry,
              boxes: [
                ...entry.boxes,
                {
                  id: uid(),
                  userId: entry.userId,
                  eventId: entry.id,
                  title: 'Nueva caja',
                  x: Math.round((32 - pan.x) / zoom + (entry.boxes.length % 5) * 24),
                  y: Math.round((32 - pan.y) / zoom + (entry.boxes.length % 5) * 33),
                  order: entry.boxes.length,
                  items: [],
                  updatedAt: Date.now(),
                },
              ],
            })
          }
        >
          <Icon name="plus" /> Nueva caja
        </button>
      </div>

      <div
        className="relative h-[max(470px,61vh)] overflow-hidden bg-[#0c1523]"
        style={{
          backgroundImage:
            'linear-gradient(#203047 1px,transparent 1px),linear-gradient(90deg,#203047 1px,transparent 1px)',
          backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        <div
          role="region"
          aria-label="Área del lienzo. Usa las flechas para desplazar la vista."
          tabIndex={0}
          className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => start(e)}
          onPointerMove={move}
          onPointerUp={end}
          onLostPointerCapture={end}
          onKeyDown={(e) => {
            const delta: Record<string, [number, number]> = {
              ArrowLeft: [48, 0],
              ArrowRight: [-48, 0],
              ArrowUp: [0, 48],
              ArrowDown: [0, -48],
            };
            if (delta[e.key]) {
              e.preventDefault();
              const [x, y] = delta[e.key];
              setPan({ x: pan.x + x, y: pan.y + y });
            }
          }}
        />
        {entry.boxes.length === 0 && (
          <p className="pointer-events-none absolute left-6 top-6 rounded-lg bg-panel p-4 text-sm text-muted">
            Añade una caja para empezar a organizar este evento.
          </p>
        )}

        <div
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        >
          {entry.boxes.map((box) => (
            <article
              key={box.id}
              className="pointer-events-auto absolute w-[285px] rounded-xl border border-cyan/45 bg-[#121e30]/95 shadow-xl backdrop-blur-md"
              style={{ left: box.x, top: box.y }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/asuna-item');
                if (id) shiftItem(id, box.id);
              }}
            >
              <div className="flex items-center gap-1 border-b border-line px-1.5">
                <button
                  className={`${iconButton} touch-none cursor-grab`}
                  aria-label={`Mover ${box.title} con las flechas`}
                  onPointerDown={(e) => start(e, box)}
                  onPointerMove={move}
                  onPointerUp={end}
                  onLostPointerCapture={end}
                  onKeyDown={(e) => {
                    const d: Record<string, [number, number]> = {
                      ArrowLeft: [-16, 0],
                      ArrowRight: [16, 0],
                      ArrowUp: [0, -16],
                      ArrowDown: [0, 16],
                    };
                    if (d[e.key]) {
                      e.preventDefault();
                      boxUpdate(box.id, (b) => ({
                        ...b,
                        x: b.x + d[e.key][0],
                        y: b.y + d[e.key][1],
                      }));
                    }
                  }}
                >
                  <Icon name="grip" />
                </button>
                <input
                  className="min-h-11 min-w-0 flex-1 rounded bg-transparent px-1 font-display text-lg font-bold text-ink"
                  aria-label="Título de la caja"
                  value={box.title}
                  onChange={(e) =>
                    boxUpdate(box.id, (b) => ({ ...b, title: e.target.value }))
                  }
                />
                <button
                  className={iconButton}
                  aria-label="Añadir elemento"
                  title="Añadir Tag/Tarjeta"
                  onClick={() => {
                    setNewTagKind('note');
                    setItemBox(box.id);
                  }}
                >
                  <Icon name="plus" />
                </button>
                <button
                  className={`${iconButton} hover:text-[#ff6b81]`}
                  aria-label="Eliminar caja"
                  title="Eliminar caja"
                  onClick={() => deleteBox(box.id)}
                >
                  <Icon name="close" size={15} />
                </button>
              </div>

              <ul className="max-h-72 space-y-2 overflow-auto p-3">
                {box.items.map((item) => (
                  <li
                    key={item.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/asuna-item', item.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const id = e.dataTransfer.getData('text/asuna-item');
                      if (id) shiftItem(id, box.id, item.id);
                    }}
                    onKeyDown={(e) => {
                      if (
                        !e.altKey ||
                        !['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(
                          e.key
                        )
                      )
                        return;
                      e.preventDefault();
                      const pos = box.items.indexOf(item);
                      const column = entry.boxes.indexOf(box);
                      if (e.key === 'ArrowUp' && pos > 0)
                        shiftItem(item.id, box.id, box.items[pos - 1].id);
                      if (e.key === 'ArrowDown' && pos < box.items.length - 1)
                        shiftItem(item.id, box.id, box.items[pos + 2]?.id);
                      if (e.key === 'ArrowRight' && entry.boxes[column + 1])
                        shiftItem(item.id, entry.boxes[column + 1].id);
                      if (e.key === 'ArrowLeft' && entry.boxes[column - 1])
                        shiftItem(item.id, entry.boxes[column - 1].id);
                    }}
                    tabIndex={0}
                    aria-label={`${item.text}. Usa Alt y las flechas para mover.`}
                    className={`group flex cursor-grab items-center gap-1 rounded-md border bg-[#0e1828] text-sm ${
                      item.kind === 'priority'
                        ? 'border-amber/75 shadow-[inset_0_0_12px_#ff9f1c18]'
                        : item.kind === 'task'
                        ? item.done
                          ? 'border-[#4ce4b1]/70'
                          : 'border-cyan/65'
                        : item.kind === 'link'
                        ? 'border-[#38bdf8]/65 bg-[#0d1f33]'
                        : 'border-[#617187]'
                    }`}
                  >
                    {item.kind === 'task' && (
                      <label className="flex size-10 shrink-0 cursor-pointer items-center justify-center">
                        <input
                          className="size-4 accent-[#4ce4b1]"
                          type="checkbox"
                          aria-label={item.text}
                          checked={!!item.done}
                          onChange={() =>
                            boxUpdate(box.id, (b) => ({
                              ...b,
                              items: b.items.map((i) =>
                                i.id === item.id ? { ...i, done: !i.done } : i
                              ),
                            }))
                          }
                        />
                      </label>
                    )}

                    <div
                      className={`min-w-0 flex-1 break-words py-2 ${
                        item.kind === 'task'
                          ? item.done
                            ? 'text-[#80eac4] line-through'
                            : 'text-ink'
                          : 'pl-3'
                      } ${item.kind === 'priority' ? 'text-[#ffd090]' : ''}`}
                    >
                      <span>{item.text}</span>
                      {item.kind === 'priority' && item.alertAt && (
                        <span className="mt-1 flex items-center gap-1 font-mono text-[11px] text-amber">
                          <Icon name="bell" size={12} /> Alerta: {item.alertAt}
                        </span>
                      )}
                      {item.kind === 'link' && item.url && (
                        <button
                          type="button"
                          onClick={() => handleOpenLink(item.url)}
                          className="mt-1 flex items-center gap-1 font-mono text-[11px] text-cyan underline hover:text-[#83ebfc]"
                        >
                          <Icon name="link" size={12} /> Abrir enlace
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        boxUpdate(box.id, (b) => ({
                          ...b,
                          items: b.items.filter((i) => i.id !== item.id),
                        }))
                      }
                      aria-label="Eliminar tarjeta"
                      className="opacity-0 transition group-hover:opacity-100 px-1 text-muted hover:text-[#ff6b81]"
                    >
                      <Icon name="close" size={13} />
                    </button>
                    <span className="px-1.5 text-muted">
                      <Icon name="grip" size={14} />
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="absolute bottom-3 right-3 flex items-center rounded-lg border border-line bg-[#121e30]">
          <button
            className={iconButton}
            aria-label="Alejar"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}
          >
            <Icon name="minus" />
          </button>
          <span className="w-12 text-center font-mono text-xs text-muted">
            {Math.round(zoom * 100)}%
          </span>
          <button
            className={iconButton}
            aria-label="Acercar"
            onClick={() => setZoom((z) => Math.min(1.6, z + 0.1))}
          >
            <Icon name="plus" />
          </button>
          <button
            className={iconButton}
            aria-label="Restablecer lienzo"
            onClick={() => {
              setPan({ x: 0, y: 0 });
              setZoom(1);
            }}
          >
            <Icon name="target" />
          </button>
        </div>
      </div>

      <div className="border-t border-line px-4 py-3 text-sm text-muted">
        Arrastra la cuadrícula para desplazarte, las cajas para posicionarlas en (x, y) y las
        tarjetas para moverlas entre cajas. Con teclado, usa Alt + flechas.
      </div>

      {itemBox && (
        <Dialog title="Añadir Tag / Tarjeta" close={() => setItemBox(null)}>
          <form className="space-y-3 text-sm" onSubmit={handleCreateTag}>
            <label className="block text-muted">
              Tipo de Tag
              <select
                name="kind"
                value={newTagKind}
                onChange={(e) => setNewTagKind(e.target.value as TagKind)}
                className={`${field} mt-1`}
              >
                <option value="note">Nota / Idea normal</option>
                <option value="task">Tarea (con checkbox completado/pendiente)</option>
                <option value="priority">Prioridad (color ámbar + hora de alerta)</option>
                <option value="link">Enlace / URL (estudio o trabajo)</option>
              </select>
            </label>

            <label className="block text-muted">
              Contenido / Título
              <input
                name="text"
                required
                autoFocus
                onInput={(e) => e.currentTarget.setCustomValidity('')}
                placeholder={
                  newTagKind === 'link'
                    ? 'Ej. Repositorio de la clase de Algoritmos'
                    : 'Escribe una idea, tarea o prioridad...'
                }
                className={`${field} mt-1`}
              />
            </label>

            {newTagKind === 'priority' && (
              <label className="block text-muted">
                Hora de alerta nativa (opcional)
                <input
                  name="alertAt"
                  type="time"
                  defaultValue={entry.time || '12:00'}
                  className={`${field} mt-1`}
                />
              </label>
            )}

            {newTagKind === 'link' && (
              <label className="block text-muted">
                URL de estudio o trabajo
                <input
                  name="url"
                  type="url"
                  required
                  placeholder="https://..."
                  className={`${field} mt-1`}
                />
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className={secondary}
                onClick={() => setItemBox(null)}
              >
                Cancelar
              </button>
              <button className={primary}>Añadir al lienzo</button>
            </div>
          </form>
        </Dialog>
      )}
    </section>
  );
}
