import { memo } from 'react';
import type { FormEvent } from 'react';
import type { AsunaEvent, EventCategory, Kind } from '../../types/models';
import {
  Dialog,
  Dot,
  Icon,
  categories,
  colors,
  dateKey,
  dayLabel,
  field,
  iconButton,
  monthLabel,
  parseDay,
  primary,
  realmCategories,
  secondary,
  surface,
  uid,
} from '../ui/CardinalPrimitives';

export const EventList = memo(function EventList({
  entries,
  onOpen,
  onEdit,
  empty,
}: {
  entries: AsunaEvent[];
  onOpen: (entry: AsunaEvent) => void;
  onEdit?: (entry: AsunaEvent) => void;
  empty: string;
}) {
  return entries.length ? (
    <ul className="space-y-2.5">
      {entries.map((entry) => {
        const cat = realmCategories[entry.category ?? 'personal'];
        return (
          <li key={entry.id} className="group relative flex items-stretch gap-1.5">
            <button
              onClick={() => onOpen(entry)}
              className={`flex min-h-[77px] min-w-0 flex-1 items-center gap-3 rounded-lg border border-line border-l-2 bg-[#101c2e] p-3 text-left transition hover:bg-[#1a2c41] ${
                colors[entry.kind].border
              }`}
            >
              <span className="min-w-0 flex-1">
                <span
                  className={`flex flex-wrap items-center gap-2 font-mono text-xs ${
                    colors[entry.kind].text
                  }`}
                >
                  <Dot kind={entry.kind} />
                  <span>{entry.time || 'Sin hora'}</span>
                  <span className={`rounded border px-1.5 py-0.2 text-[10px] ${cat.badge}`}>
                    {cat.label}
                  </span>
                </span>
                <span className="mt-1 block break-words text-sm font-semibold text-ink">
                  {entry.title}
                </span>
                {entry.description && (
                  <span className="mt-0.5 block break-words text-sm text-muted">
                    {entry.description}
                  </span>
                )}
              </span>
              <span className="text-muted group-hover:text-cyan">
                <Icon name="right" size={15} />
              </span>
            </button>
            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(entry);
                }}
                aria-label={`Editar ${entry.title}`}
                title="Editar evento"
                className="inline-flex w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-[#101c2e] text-muted transition hover:border-cyan/50 hover:bg-[#16283f] hover:text-cyan"
              >
                <Icon name="edit" size={15} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="rounded-lg border border-dashed border-line px-4 py-5 text-sm text-muted">
      {empty}
    </p>
  );
});

export const Calendar = memo(function Calendar({
  month,
  setMonth,
  selected,
  select,
  today,
  entries,
  open,
  filters,
  flipFilter,
}: {
  month: Date;
  setMonth: (d: Date) => void;
  selected: string;
  select: (s: string) => void;
  today: string;
  entries: AsunaEvent[];
  open: (e: AsunaEvent) => void;
  filters: Kind[];
  flipFilter: (kind: Kind) => void;
}) {
  const year = month.getFullYear();
  const mon = month.getMonth();
  const leading = (new Date(year, mon, 1).getDay() + 6) % 7;
  const count = new Date(year, mon + 1, 0).getDate();
  const days = Array.from(
    { length: Math.ceil((count + leading) / 7) * 7 },
    (_, i) => new Date(year, mon, i - leading + 1)
  );

  return (
    <section className={`${surface} min-w-0`} aria-labelledby="month-title">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="hidden size-10 items-center justify-center rounded-lg border border-cyan/20 bg-cyan/8 text-cyan sm:flex">
            <Icon name="calendar" size={19} />
          </span>
          <h2
            id="month-title"
            aria-live="polite"
            className="font-display text-[27px] leading-none font-bold tracking-wide text-ink"
          >
            {monthLabel(month)}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            className={secondary}
            onClick={() => {
              setMonth(parseDay(today));
              select(today);
            }}
          >
            Hoy
          </button>
          <button
            className={iconButton}
            aria-label="Mes anterior"
            onClick={() => setMonth(new Date(year, mon - 1, 1))}
          >
            <Icon name="left" />
          </button>
          <button
            className={iconButton}
            aria-label="Mes siguiente"
            onClick={() => setMonth(new Date(year, mon + 1, 1))}
          >
            <Icon name="right" />
          </button>
        </div>
      </div>

      <div className="px-2 sm:px-4">
        <div className="grid grid-cols-7 border-t border-line py-3 text-center font-mono text-xs tracking-wider text-muted">
          {['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-[5px]">
          {days.map((day, index) => {
            const key = dateKey(day);
            const active = selected === key;
            const other = day.getMonth() !== mon;
            const daily = entries
              .filter((e) => e.date === key && filters.includes(e.kind))
              .sort((a, b) => a.time.localeCompare(b.time));
            const column = index % 7;

            return (
              <div
                key={key}
                className={`group relative flex min-h-[66px] min-w-0 flex-col rounded-md border pb-1 sm:min-h-[76px] ${
                  active
                    ? 'border-cyan/80 bg-[#102d40] shadow-[inset_0_0_18px_#00d8ff13,0_0_12px_#00d8ff12]'
                    : other
                    ? 'border-[#1c293a] bg-[#0e1726]'
                    : 'border-[#233249] bg-[#131f31] hover:border-cyan/45 hover:bg-[#17283b]'
                }`}
              >
                <button
                  aria-label={`${dayLabel(key)}, ${daily.length} ${
                    daily.length === 1 ? 'elemento' : 'elementos'
                  }`}
                  aria-pressed={active}
                  aria-current={key === today ? 'date' : undefined}
                  className={`flex min-h-11 w-full items-start justify-between rounded-md px-1.5 pt-2 text-left font-mono text-sm font-medium sm:px-2 ${
                    active || key === today
                      ? 'text-cyan'
                      : other
                      ? 'text-[#8797ad]'
                      : 'text-[#e3edf7]'
                  }`}
                  onClick={() => {
                    select(key);
                    if (other) setMonth(day);
                  }}
                >
                  <span>{String(day.getDate()).padStart(2, '0')}</span>
                  {key === today && (
                    <span className="mt-1.5 size-1.5 rounded-full bg-cyan shadow-[0_0_7px_#00d8ff]" />
                  )}
                </button>

                {daily.length > 0 && (
                  <>
                    <div className="pointer-events-none -mt-1 flex flex-wrap gap-1 px-1.5 pb-1 min-[1150px]:hidden">
                      {daily.slice(0, 3).map((e) => (
                        <Dot key={e.id} kind={e.kind} />
                      ))}
                    </div>
                    <div className="-mt-3 hidden px-1 min-[1150px]:block">
                      <button
                        onClick={() => open(daily[0])}
                        aria-label={`Abrir ${daily[0].title}`}
                        className="block min-h-11 w-full rounded text-left focus-visible:outline-cyan"
                      >
                        <span
                          className={`flex min-w-0 items-center gap-1.5 rounded px-1.5 py-1 text-xs ${
                            colors[daily[0].kind].pill
                          }`}
                        >
                          <Dot kind={daily[0].kind} />
                          <span className="truncate">{daily[0].title}</span>
                          {daily.length > 1 && (
                            <span className="ml-auto shrink-0">+{daily.length - 1}</span>
                          )}
                        </span>
                      </button>
                    </div>
                    {/* Popover / Tooltip al hacer hover sobre el día */}
                    <div
                      className={`pointer-events-none absolute bottom-full z-30 mb-1 hidden w-52 max-w-[65vw] rounded-lg border border-cyan/35 bg-[#122234] p-2.5 shadow-xl group-hover:block group-focus-within:block ${
                        column < 3 ? 'left-0' : 'right-0'
                      }`}
                    >
                      <div className="mb-2 text-sm font-semibold text-ink">
                        {dayLabel(key)}
                      </div>
                      <ul className="space-y-1.5">
                        {daily.map((e) => (
                          <li
                            key={e.id}
                            className="flex items-center gap-2 text-xs text-muted"
                          >
                            <Dot kind={e.kind} />
                            <span className="truncate">
                              {e.time} · {e.title}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 border-t border-line px-3 sm:px-5">
        {(Object.keys(categories) as Kind[]).map((kind) => (
          <button
            key={kind}
            aria-pressed={filters.includes(kind)}
            onClick={() => flipFilter(kind)}
            className={`flex min-h-11 items-center gap-2 rounded px-1 text-sm hover:text-ink ${
              filters.includes(kind) ? 'text-muted' : 'text-muted line-through'
            }`}
          >
            <Dot kind={kind} />
            {categories[kind]}
          </button>
        ))}
        <span className="ml-auto hidden items-center gap-2 text-sm text-muted sm:flex">
          <span className="size-2.5 rounded-[3px] border border-cyan bg-cyan/15" />
          Día seleccionado
        </span>
      </div>
    </section>
  );
});

export function EventForm({
  initial,
  userId,
  editingEvent,
  close,
  submit,
}: {
  initial: string;
  userId: string;
  editingEvent?: AsunaEvent | null;
  close: () => void;
  submit: (entry: AsunaEvent) => void;
}) {
  const isEditing = Boolean(editingEvent);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title')).trim();
    if (!title) {
      const el = event.currentTarget.elements.namedItem('title') as HTMLInputElement;
      el.setCustomValidity('Escribe un título.');
      el.reportValidity();
      return;
    }
    const kind = data.get('kind') as Kind;
    const category = data.get('category') as EventCategory;
    const date = String(data.get('date'));
    const time = String(data.get('time'));
    const description = String(data.get('description')).trim();

    if (editingEvent) {
      submit({
        ...editingEvent,
        title,
        kind,
        category,
        date,
        time,
        reminderAt: time,
        description,
        updatedAt: Date.now(),
      });
      return;
    }

    const eventId = uid();
    const boxId = uid();
    const items =
      kind === 'task'
        ? [
            {
              id: uid(),
              userId,
              eventId,
              boxId,
              kind: 'task' as const,
              text: title,
              done: false,
              order: 0,
              updatedAt: Date.now(),
            },
          ]
        : [];

    submit({
      id: eventId,
      userId,
      title,
      kind,
      category,
      date,
      time,
      reminderAt: time,
      description,
      boxes: [
        {
          id: boxId,
          userId,
          eventId,
          title: 'Planificación',
          x: 36,
          y: 36,
          order: 0,
          items,
          updatedAt: Date.now(),
        },
      ],
      updatedAt: Date.now(),
    });
  }

  return (
    <Dialog title={isEditing ? 'Editar evento' : 'Nuevo evento'} close={close}>
      <form onSubmit={save} className="space-y-3 text-sm">
        <label className="block text-muted">
          Título
          <input
            name="title"
            required
            autoFocus
            defaultValue={editingEvent?.title ?? ''}
            onInput={(e) => e.currentTarget.setCustomValidity('')}
            placeholder="Ej. Entrega de Arquitectura de Software"
            className={`${field} mt-1`}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-muted">
            Fecha
            <input
              name="date"
              type="date"
              required
              defaultValue={editingEvent?.date ?? initial}
              className={`${field} mt-1`}
            />
          </label>
          <label className="text-muted">
            Hora / Alerta
            <input
              name="time"
              type="time"
              defaultValue={editingEvent?.time ?? '09:00'}
              className={`${field} mt-1`}
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-muted">
            Categoría
            <select
              name="category"
              defaultValue={editingEvent?.category ?? 'university'}
              className={`${field} mt-1`}
            >
              <option value="work">Trabajo</option>
              <option value="university">Universidad</option>
              <option value="personal">Personal</option>
            </select>
          </label>
          <label className="block text-muted">
            Prioridad / Tipo
            <select
              name="kind"
              defaultValue={editingEvent?.kind ?? 'event'}
              className={`${field} mt-1`}
            >
              {Object.entries(categories).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block text-muted">
          Descripción
          <input
            name="description"
            defaultValue={editingEvent?.description ?? ''}
            placeholder="Opcional"
            className={`${field} mt-1`}
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className={secondary} onClick={close}>
            Cancelar
          </button>
          <button className={primary}>
            {isEditing ? 'Guardar cambios' : 'Crear evento'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
