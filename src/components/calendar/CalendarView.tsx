import { memo, useState } from 'react';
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
  iconButton,
  monthLabel,
  parseDay,
  primary,
  realmCategories,
  secondary,
  surface,
  uid,
} from '../ui/AsunaPrimitives';
import {
  CustomDatePicker,
  CustomInput,
  CustomSelect,
  CustomTimePicker,
} from '../ui/CustomControls';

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
          <li key={entry.id} className="group relative flex items-stretch gap-2">
            <button
              onClick={() => onOpen(entry)}
              className={`flex min-h-[78px] min-w-0 flex-1 items-center gap-3.5 rounded-xl border border-white/6 border-l-2 bg-[#101c2e]/90 px-4 py-3 text-left shadow-sm transition duration-150 hover:border-cyan/35 hover:bg-[#15253b] ${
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
                  <span className="h-2.5 w-px bg-white/10" />
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${cat.badge}`}
                  >
                    {cat.label}
                  </span>
                </span>
                <span className="mt-1.5 block break-words text-sm font-semibold text-ink">
                  {entry.title}
                </span>
                {entry.description && (
                  <span className="mt-0.5 block break-words text-xs text-muted">
                    {entry.description}
                  </span>
                )}
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/3 text-muted transition group-hover:bg-cyan/12 group-hover:text-cyan">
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
                className="inline-flex w-10 shrink-0 items-center justify-center rounded-xl border border-white/6 bg-[#101c2e]/90 text-muted transition hover:border-cyan/45 hover:bg-[#16283f] hover:text-cyan"
              >
                <Icon name="edit" size={15} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  ) : (
    <div className="rounded-xl border border-dashed border-white/10 bg-[#0d1626]/60 px-4 py-6 text-center text-sm text-muted">
      {empty}
    </div>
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
        <div className="flex items-center gap-1.5">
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
        <div className="grid grid-cols-7 border-t border-white/6 py-3 text-center font-mono text-xs tracking-wider text-muted">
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
                className={`group relative flex min-h-[66px] min-w-0 flex-col rounded-lg border pb-1 transition duration-150 sm:min-h-[76px] ${
                  active
                    ? 'border-cyan/80 bg-[#102d40] shadow-[inset_0_0_18px_#00d8ff13,0_0_12px_#00d8ff12]'
                    : other
                    ? 'border-white/4 bg-[#0e1726]/75'
                    : 'border-white/7 bg-[#131f31]/90 hover:border-cyan/45 hover:bg-[#17283b]'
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
                      className={`pointer-events-none absolute bottom-full z-30 mb-1.5 hidden w-56 max-w-[65vw] rounded-xl border border-cyan/35 bg-[#101e30]/98 p-3 shadow-2xl backdrop-blur-md group-hover:block group-focus-within:block ${
                        column < 3 ? 'left-0' : 'right-0'
                      }`}
                    >
                      <div className="mb-2 border-b border-white/8 pb-1.5 text-xs font-semibold text-ink">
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
                              <strong className="font-mono text-ink">{e.time}</strong> ·{' '}
                              {e.title}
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

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/6 px-3 py-2.5 sm:px-5">
        {(Object.keys(categories) as Kind[]).map((kind) => {
          const active = filters.includes(kind);
          return (
            <button
              key={kind}
              aria-pressed={active}
              onClick={() => flipFilter(kind)}
              className={`flex min-h-8 items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'border-white/10 bg-[#122136] text-ink hover:border-cyan/40'
                  : 'border-transparent bg-white/3 text-muted/60 line-through hover:text-muted'
              }`}
            >
              <Dot kind={kind} />
              {categories[kind]}
            </button>
          );
        })}
        <span className="ml-auto hidden items-center gap-2 text-xs text-muted sm:flex">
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
  const [title, setTitle] = useState(editingEvent?.title ?? '');
  const [date, setDate] = useState(editingEvent?.date ?? initial);
  const [time, setTime] = useState(editingEvent?.time ?? '09:00');
  const [category, setCategory] = useState<EventCategory>(
    editingEvent?.category ?? 'university'
  );
  const [kind, setKind] = useState<Kind>(editingEvent?.kind ?? 'event');
  const [description, setDescription] = useState(editingEvent?.description ?? '');

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    if (editingEvent) {
      submit({
        ...editingEvent,
        title: trimmedTitle,
        kind,
        category,
        date,
        time,
        reminderAt: time,
        description: description.trim(),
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
              text: trimmedTitle,
              done: false,
              order: 0,
              updatedAt: Date.now(),
            },
          ]
        : [];

    submit({
      id: eventId,
      userId,
      title: trimmedTitle,
      kind,
      category,
      date,
      time,
      reminderAt: time,
      description: description.trim(),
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
      <form onSubmit={save} className="space-y-3.5 text-sm">
        <CustomInput
          label="Título del evento"
          name="title"
          required
          autoFocus
          clearable
          value={title}
          onChange={setTitle}
          placeholder="Ej. Entrega de Arquitectura de Software"
        />

        <div className="grid grid-cols-2 gap-3">
          <CustomDatePicker
            label="Fecha"
            name="date"
            value={date}
            onChange={setDate}
          />
          <CustomTimePicker
            label="Hora / Alerta"
            name="time"
            value={time}
            onChange={setTime}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <CustomSelect<EventCategory>
            label="Categoría"
            name="category"
            value={category}
            onChange={setCategory}
            options={[
              { value: 'work', label: 'Trabajo' },
              { value: 'university', label: 'Universidad' },
              { value: 'personal', label: 'Personal' },
            ]}
          />
          <CustomSelect<Kind>
            label="Prioridad / Tipo"
            name="kind"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'event', label: 'Evento' },
              { value: 'task', label: 'Tarea' },
              { value: 'priority', label: 'Prioridad' },
            ]}
          />
        </div>

        <CustomInput
          label="Descripción"
          name="description"
          clearable
          value={description}
          onChange={setDescription}
          placeholder="Notas adicionales o contexto (opcional)"
        />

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
