import { memo, useCallback, useRef, useState } from 'react';
import type { FormEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { AsunaEvent, CanvasBox, CanvasTag, TagKind } from '../../types/models';
import {
  Dialog,
  Icon,
  iconButton,
  primary,
  realmCategories,
  secondary,
  small,
  surface,
  uid,
} from '../ui/AsunaPrimitives';
import {
  CustomCheckbox,
  CustomInput,
  CustomSelect,
  CustomTimePicker,
} from '../ui/CustomControls';

interface CanvasBoxCardProps {
  box: CanvasBox;
  displayX: number;
  displayY: number;
  isDragging: boolean;
  onStartDrag: (e: ReactPointerEvent<HTMLElement>, box: CanvasBox) => void;
  onMoveDrag: (e: ReactPointerEvent<HTMLElement>) => void;
  onEndDrag: () => void;
  onBoxUpdate: (id: string, change: (box: CanvasBox) => CanvasBox) => void;
  onDeleteBox: (boxId: string) => void;
  onOpenAddModal: (boxId: string) => void;
  onShiftItem: (itemId: string, destBoxId: string, beforeItemId?: string) => void;
  onKeyMoveItem: (key: string, item: CanvasTag, box: CanvasBox) => void;
  onOpenLink: (url?: string) => void;
}

const CanvasBoxCard = memo(function CanvasBoxCard({
  box,
  displayX,
  displayY,
  isDragging,
  onStartDrag,
  onMoveDrag,
  onEndDrag,
  onBoxUpdate,
  onDeleteBox,
  onOpenAddModal,
  onShiftItem,
  onKeyMoveItem,
  onOpenLink,
}: CanvasBoxCardProps) {
  return (
    <article
      className={`pointer-events-auto absolute left-0 top-0 w-[285px] rounded-xl border border-cyan/40 bg-[#121e30]/95 shadow-xl backdrop-blur-md ${
        isDragging ? 'will-change-transform z-20' : ''
      }`}
      style={{
        transform: `translate3d(${displayX}px, ${displayY}px, 0)`,
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('text/asuna-item');
        if (id) onShiftItem(id, box.id);
      }}
    >
      <div className="flex items-center gap-1 border-b border-white/8 px-1.5">
        <button
          className={`${iconButton} touch-none cursor-grab active:cursor-grabbing`}
          aria-label={`Mover ${box.title} con las flechas`}
          onPointerDown={(e) => onStartDrag(e, box)}
          onPointerMove={onMoveDrag}
          onPointerUp={onEndDrag}
          onLostPointerCapture={onEndDrag}
          onKeyDown={(e) => {
            const d: Record<string, [number, number]> = {
              ArrowLeft: [-16, 0],
              ArrowRight: [16, 0],
              ArrowUp: [0, -16],
              ArrowDown: [0, 16],
            };
            if (d[e.key]) {
              e.preventDefault();
              onBoxUpdate(box.id, (b) => ({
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
          className="min-h-11 min-w-0 flex-1 rounded bg-transparent px-1 font-display text-lg font-bold text-ink focus:outline-none"
          aria-label="Título de la caja"
          value={box.title}
          onChange={(e) =>
            onBoxUpdate(box.id, (b) => ({ ...b, title: e.target.value }))
          }
        />
        <button
          className={iconButton}
          aria-label="Añadir elemento"
          title="Añadir Tag/Tarjeta"
          onClick={() => onOpenAddModal(box.id)}
        >
          <Icon name="plus" />
        </button>
        <button
          className={`${iconButton} hover:text-[#ff6b81]`}
          aria-label="Eliminar caja"
          title="Eliminar caja"
          onClick={() => onDeleteBox(box.id)}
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
              if (id) onShiftItem(id, box.id, item.id);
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
              onKeyMoveItem(e.key, item, box);
            }}
            tabIndex={0}
            aria-label={`${item.text}. Usa Alt y las flechas para mover.`}
            className={`group flex cursor-grab items-center gap-1 rounded-lg border bg-[#0e1828]/95 text-sm transition ${
              item.kind === 'priority'
                ? 'border-amber/75 shadow-[inset_0_0_12px_#ff9f1c18]'
                : item.kind === 'task'
                ? item.done
                  ? 'border-[#4ce4b1]/65'
                  : 'border-cyan/60'
                : item.kind === 'link'
                ? 'border-[#38bdf8]/60 bg-[#0d1f33]'
                : 'border-white/15 hover:border-white/30'
            }`}
          >
            {item.kind === 'task' && (
              <CustomCheckbox
                checked={!!item.done}
                ariaLabel={item.text}
                onChange={() =>
                  onBoxUpdate(box.id, (b) => ({
                    ...b,
                    items: b.items.map((i) =>
                      i.id === item.id ? { ...i, done: !i.done } : i
                    ),
                  }))
                }
              />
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
                  onClick={() => onOpenLink(item.url)}
                  className="mt-1 flex items-center gap-1 font-mono text-[11px] text-cyan underline hover:text-[#83ebfc]"
                >
                  <Icon name="link" size={12} /> Abrir enlace
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                onBoxUpdate(box.id, (b) => ({
                  ...b,
                  items: b.items.filter((i) => i.id !== item.id),
                }))
              }
              aria-label="Eliminar tarjeta"
              className="px-1 text-muted opacity-0 transition group-hover:opacity-100 hover:text-[#ff6b81]"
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
  );
});

export const EventCanvas = memo(function EventCanvas({
  entry,
  update,
  onEditEvent,
  onDeleteEvent,
  back,
}: {
  entry: AsunaEvent;
  update: (entry: AsunaEvent) => void;
  onEditEvent: (entry: AsunaEvent) => void;
  onDeleteEvent: (eventId: string) => void;
  back: () => void;
}) {
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [itemBox, setItemBox] = useState<string | null>(null);
  const [newTagKind, setNewTagKind] = useState<TagKind>('note');
  const [newTagText, setNewTagText] = useState('');
  const [newTagAlertAt, setNewTagAlertAt] = useState(entry.time || '12:00');
  const [newTagUrl, setNewTagUrl] = useState('');

  const [dragBoxPos, setDragBoxPos] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [isPanning, setIsPanning] = useState(false);

  const entryRef = useRef(entry);
  entryRef.current = entry;
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const handleFitToScreen = useCallback(() => {
    const boxes = entryRef.current.boxes;
    const viewport = viewportRef.current;
    if (!boxes.length || !viewport) {
      setPan({ x: 0, y: 0 });
      setZoom(1);
      return;
    }

    const BOX_WIDTH = 285;
    const PADDING = 48;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const box of boxes) {
      const approxHeight = 64 + Math.min(box.items.length, 5) * 48;
      if (box.x < minX) minX = box.x;
      if (box.y < minY) minY = box.y;
      if (box.x + BOX_WIDTH > maxX) maxX = box.x + BOX_WIDTH;
      if (box.y + approxHeight > maxY) maxY = box.y + approxHeight;
    }

    const contentW = Math.max(1, maxX - minX);
    const contentH = Math.max(1, maxY - minY);
    const viewW = viewport.clientWidth;
    const viewH = viewport.clientHeight;

    const scaleX = (viewW - PADDING * 2) / contentW;
    const scaleY = (viewH - PADDING * 2) / contentH;
    const nextZoom = Number(
      Math.min(1.4, Math.max(0.5, Math.min(scaleX, scaleY))).toFixed(2)
    );

    const centerX = minX + contentW / 2;
    const centerY = minY + contentH / 2;
    const nextPanX = Math.round(viewW / 2 - centerX * nextZoom);
    const nextPanY = Math.round(viewH / 2 - centerY * nextZoom);

    setZoom(nextZoom);
    setPan({ x: nextPanX, y: nextPanY });
  }, []);

  const movement = useRef<{
    id?: string;
    x: number;
    y: number;
    px: number;
    py: number;
    curX: number;
    curY: number;
  } | null>(null);

  const boxUpdate = useCallback(
    (id: string, change: (box: CanvasBox) => CanvasBox) => {
      const cur = entryRef.current;
      update({
        ...cur,
        boxes: cur.boxes.map((box) => (box.id === id ? change(box) : box)),
      });
    },
    [update]
  );

  const deleteBox = useCallback(
    (boxId: string) => {
      const cur = entryRef.current;
      update({
        ...cur,
        boxes: cur.boxes.filter((b) => b.id !== boxId),
      });
    },
    [update]
  );

  const start = useCallback(
    (e: ReactPointerEvent<HTMLElement>, box?: CanvasBox) => {
      if (e.button !== 0) return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      const initX = box ? box.x : pan.x;
      const initY = box ? box.y : pan.y;
      movement.current = {
        id: box?.id,
        x: e.clientX,
        y: e.clientY,
        px: initX,
        py: initY,
        curX: initX,
        curY: initY,
      };
      if (box) {
        setDragBoxPos({ id: box.id, x: box.x, y: box.y });
      } else {
        setIsPanning(true);
      }
    },
    [pan.x, pan.y]
  );

  const move = useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      const s = movement.current;
      if (!s) return;
      const scale = s.id ? zoom : 1;
      const x = Math.round(s.px + (e.clientX - s.x) / scale);
      const y = Math.round(s.py + (e.clientY - s.y) / scale);
      s.curX = x;
      s.curY = y;
      if (s.id) {
        setDragBoxPos({ id: s.id, x, y });
      } else {
        setPan({ x, y });
      }
    },
    [zoom]
  );

  const end = useCallback(() => {
    const s = movement.current;
    movement.current = null;
    setIsPanning(false);
    if (s?.id) {
      const { id, curX, curY, px, py } = s;
      setDragBoxPos(null);
      if (curX !== px || curY !== py) {
        boxUpdate(id, (box) => ({
          ...box,
          x: curX,
          y: curY,
          updatedAt: Date.now(),
        }));
      }
    }
  }, [boxUpdate]);

  const shiftItem = useCallback(
    (id: string, dest: string, before?: string) => {
      const cur = entryRef.current;
      const item = cur.boxes.flatMap((box) => box.items).find((i) => i.id === id);
      if (!item || id === before) return;
      update({
        ...cur,
        boxes: cur.boxes.map((box) => {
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
    },
    [update]
  );

  const handleKeyMoveItem = useCallback(
    (key: string, item: CanvasTag, box: CanvasBox) => {
      const cur = entryRef.current;
      const pos = box.items.indexOf(item);
      const column = cur.boxes.indexOf(box);
      if (key === 'ArrowUp' && pos > 0)
        shiftItem(item.id, box.id, box.items[pos - 1].id);
      if (key === 'ArrowDown' && pos < box.items.length - 1)
        shiftItem(item.id, box.id, box.items[pos + 2]?.id);
      if (key === 'ArrowRight' && cur.boxes[column + 1])
        shiftItem(item.id, cur.boxes[column + 1].id);
      if (key === 'ArrowLeft' && cur.boxes[column - 1])
        shiftItem(item.id, cur.boxes[column - 1].id);
    },
    [shiftItem]
  );

  const handleOpenLink = useCallback((url?: string) => {
    if (!url) return;
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    if (window.asunaAPI) {
      void window.asunaAPI.openExternalUrl(normalized);
    } else {
      window.open(normalized, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const handleOpenAddModal = useCallback(
    (boxId: string) => {
      setNewTagKind('note');
      setNewTagText('');
      setNewTagAlertAt(entryRef.current.time || '12:00');
      setNewTagUrl('');
      setItemBox(boxId);
    },
    []
  );

  const handleCreateTag = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!itemBox) return;
    const text = newTagText.trim();
    if (!text) return;

    const alertAt =
      newTagKind === 'priority' ? newTagAlertAt.trim() || null : null;
    const rawUrl = newTagKind === 'link' ? newTagUrl.trim() : undefined;

    boxUpdate(itemBox, (box) => ({
      ...box,
      items: [
        ...box.items,
        {
          id: uid(),
          userId: entry.userId,
          eventId: entry.id,
          boxId: box.id,
          kind: newTagKind,
          text,
          order: box.items.length,
          done: newTagKind === 'task' ? false : undefined,
          alertAt,
          url: rawUrl,
          updatedAt: Date.now(),
        },
      ],
    }));
    setItemBox(null);
  };

  const catInfo = realmCategories[entry.category ?? 'personal'];

  return (
    <section className={`${surface} overflow-hidden`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-white/8 p-4">
        <button className={iconButton} aria-label="Volver a eventos" onClick={back}>
          <Icon name="left" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_6px_#00d8ff]" />
            <p className={`${small} text-cyan`}>LIENZO DE EVENTO</p>
            <span className="h-3 w-px bg-white/10" />
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[11px] ${catInfo.badge}`}
            >
              {catInfo.label}
            </span>
            <span className="font-mono text-xs text-muted">
              {entry.date} • {entry.time}
            </span>
          </div>
          <h2 className="mt-0.5 break-words font-display text-3xl font-bold">
            {entry.title}
          </h2>
        </div>
        <button
          type="button"
          className={secondary}
          onClick={() => onEditEvent(entry)}
          title="Editar detalles del evento"
        >
          <Icon name="edit" size={16} /> Editar
        </button>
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
        ref={viewportRef}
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
              setPan((p) => ({ x: p.x + x, y: p.y + y }));
            }
          }}
        />
        {entry.boxes.length === 0 && (
          <p className="pointer-events-none absolute left-6 top-6 rounded-lg bg-panel p-4 text-sm text-muted">
            Añade una caja para empezar a organizar este evento.
          </p>
        )}

        <div
          className={`pointer-events-none absolute left-0 top-0 origin-top-left ${
            isPanning ? 'will-change-transform' : ''
          }`}
          style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }}
        >
          {entry.boxes.map((box) => {
            const isDragging = dragBoxPos?.id === box.id;
            const displayX = isDragging ? dragBoxPos.x : box.x;
            const displayY = isDragging ? dragBoxPos.y : box.y;
            return (
              <CanvasBoxCard
                key={box.id}
                box={box}
                displayX={displayX}
                displayY={displayY}
                isDragging={isDragging}
                onStartDrag={start}
                onMoveDrag={move}
                onEndDrag={end}
                onBoxUpdate={boxUpdate}
                onDeleteBox={deleteBox}
                onOpenAddModal={handleOpenAddModal}
                onShiftItem={shiftItem}
                onKeyMoveItem={handleKeyMoveItem}
                onOpenLink={handleOpenLink}
              />
            );
          })}
        </div>

        <div className="absolute bottom-3 right-3 flex items-center rounded-xl border border-white/10 bg-[#101c2e]/95 p-0.5 shadow-lg backdrop-blur-md">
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
            aria-label="Encuadrar todas las cajas (Fit to screen)"
            title="Encuadrar todas las cajas (Fit to screen)"
            onClick={handleFitToScreen}
          >
            <Icon name="fit" />
          </button>
          <button
            className={iconButton}
            aria-label="Restablecer lienzo (100%)"
            title="Restablecer lienzo (100%)"
            onClick={() => {
              setPan({ x: 0, y: 0 });
              setZoom(1);
            }}
          >
            <Icon name="target" />
          </button>
        </div>
      </div>

      <div className="border-t border-white/8 px-4 py-3 text-sm text-muted">
        Arrastra la cuadrícula para desplazarte, las cajas para posicionarlas en (x, y) y las
        tarjetas para moverlas entre cajas. Con teclado, usa Alt + flechas.
      </div>

      {itemBox && (
        <Dialog title="Añadir Tag / Tarjeta" close={() => setItemBox(null)}>
          <form className="space-y-3.5 text-sm" onSubmit={handleCreateTag}>
            <CustomSelect<TagKind>
              label="Tipo de Tag"
              name="kind"
              value={newTagKind}
              onChange={setNewTagKind}
              options={[
                { value: 'note', label: 'Nota / Idea normal' },
                { value: 'task', label: 'Tarea (con casilla de verificación)' },
                { value: 'priority', label: 'Prioridad (color ámbar + hora de alerta)' },
                { value: 'link', label: 'Enlace / URL (estudio o trabajo)' },
              ]}
            />

            <CustomInput
              label="Contenido / Título"
              name="text"
              required
              autoFocus
              clearable
              value={newTagText}
              onChange={setNewTagText}
              placeholder={
                newTagKind === 'link'
                  ? 'Ej. Repositorio de la clase de Algoritmos'
                  : 'Escribe una idea, tarea o prioridad...'
              }
            />

            {newTagKind === 'priority' && (
              <CustomTimePicker
                label="Hora de alerta nativa (opcional)"
                name="alertAt"
                value={newTagAlertAt}
                onChange={setNewTagAlertAt}
              />
            )}

            {newTagKind === 'link' && (
              <CustomInput
                label="URL de estudio o trabajo"
                name="url"
                type="url"
                required
                clearable
                icon="link"
                value={newTagUrl}
                onChange={setNewTagUrl}
                placeholder="https://..."
              />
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
});
