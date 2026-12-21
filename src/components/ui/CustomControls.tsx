import { memo, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  Icon,
  dateKey,
  dayLabel,
  monthLabel,
  parseDay,
} from './AsunaPrimitives';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  badge?: string;
}

/**
 * 1. <CustomSelect />
 * Botón oscuro translúcido con menú desplegable flotante (backdrop-blur-md, transición GPU)
 * y soporte completo de teclado (↑/↓, Enter, Esc).
 */
export function CustomSelect<T extends string = string>({
  label,
  name,
  value,
  onChange,
  options,
  className = '',
}: {
  label?: string;
  name?: string;
  value: T;
  onChange: (value: T) => void;
  options: SelectOption<T>[];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [focusIdx, setFocusIdx] = useState(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value)
    )
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const idx = options.findIndex((o) => o.value === value);
    if (idx >= 0) setFocusIdx(idx);
  }, [value, options]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setFocusIdx((i) => (i + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else {
        setFocusIdx((i) => (i - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
      } else if (options[focusIdx]) {
        onChange(options[focusIdx].value);
        setOpen(false);
      }
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium tracking-wide text-muted"
        >
          {label}
        </label>
      )}
      {name && <input type="hidden" name={name} value={value} />}
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={handleKeyDown}
        className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm text-ink transition ${
          open
            ? 'border-cyan bg-[#102236] shadow-[0_0_14px_rgba(0,216,255,0.2)]'
            : 'border-white/10 bg-[#0c1524]/95 hover:border-cyan/45 hover:bg-[#101d30]'
        }`}
      >
        <span className="truncate font-medium">{selectedOption?.label}</span>
        <Icon
          name="down"
          size={15}
          className={`text-muted transition-transform duration-150 ${
            open ? 'rotate-180 text-cyan' : ''
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-[95] max-h-60 overflow-y-auto rounded-xl border border-cyan/35 bg-[#0e1a2b]/98 p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-md animate-[slide-left_140ms_ease-out]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isFocused = idx === focusIdx;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setFocusIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    isSelected
                      ? 'bg-cyan/15 font-semibold text-cyan'
                      : isFocused
                      ? 'bg-white/6 text-ink'
                      : 'text-muted hover:bg-white/5 hover:text-ink'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Icon name="check" size={14} className="text-cyan" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * 2. <CustomInput /> & <CustomTextarea />
 * Fondo oscuro sutil, borde fino iluminado en acento al hacer :focus, etiquetas limpias
 * y botón opcional para limpiar texto.
 */
export const CustomInput = memo(function CustomInput({
  label,
  name,
  type = 'text',
  value,
  defaultValue,
  onChange,
  placeholder,
  required,
  autoFocus,
  minLength,
  clearable = false,
  icon,
  className = '',
}: {
  label?: string;
  name?: string;
  type?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  required?: boolean;
  autoFocus?: boolean;
  minLength?: number;
  clearable?: boolean;
  icon?: string;
  className?: string;
}) {
  const id = useId();
  const isControlled = value !== undefined;
  const [internalVal, setInternalVal] = useState(defaultValue ?? '');
  const currentVal = isControlled ? value : internalVal;

  const handleChange = (next: string) => {
    if (!isControlled) setInternalVal(next);
    onChange?.(next);
  };

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium tracking-wide text-muted"
        >
          {label}
        </label>
      )}
      <div className="group relative flex min-h-10 w-full items-center rounded-lg border border-white/10 bg-[#0c1524]/95 px-3 transition focus-within:border-cyan focus-within:bg-[#0f1c2e] focus-within:shadow-[0_0_14px_rgba(0,216,255,0.18)] hover:border-white/20">
        {icon && (
          <span className="mr-2 text-muted group-focus-within:text-cyan">
            <Icon name={icon} size={15} />
          </span>
        )}
        <input
          id={id}
          name={name}
          type={type}
          value={currentVal}
          required={required}
          autoFocus={autoFocus}
          minLength={minLength}
          placeholder={placeholder}
          onInput={(e) => e.currentTarget.setCustomValidity('')}
          onChange={(e) => handleChange(e.target.value)}
          className="min-h-10 w-full flex-1 bg-transparent py-2 text-sm text-ink placeholder:text-muted/60 focus:outline-none"
        />
        {clearable && currentVal && (
          <button
            type="button"
            onClick={() => handleChange('')}
            aria-label="Limpiar texto"
            className="ml-1 inline-flex size-6 items-center justify-center rounded-md text-muted transition hover:bg-white/10 hover:text-ink"
          >
            <Icon name="close" size={13} />
          </button>
        )}
      </div>
    </div>
  );
});

export const CustomTextarea = memo(function CustomTextarea({
  label,
  name,
  value,
  onChange,
  placeholder,
  rows = 4,
  className = '',
}: {
  label?: string;
  name?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={id}
          className="mb-1.5 block text-xs font-medium tracking-wide text-muted"
        >
          {label}
        </label>
      )}
      <textarea
        id={id}
        name={name}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full resize-y rounded-lg border border-white/10 bg-[#0c1524]/95 px-3 py-2.5 text-sm leading-6 text-ink placeholder:text-muted/60 transition focus:border-cyan focus:bg-[#0f1c2e] focus:shadow-[0_0_14px_rgba(0,216,255,0.18)] focus:outline-none"
      />
    </div>
  );
});

/**
 * 3. <CustomDatePicker />
 * Popover oscuro con mini-calendario integrado (reemplaza el <input type="date"> blanco nativo).
 */
export const CustomDatePicker = memo(function CustomDatePicker({
  label,
  name,
  value,
  onChange,
}: {
  label?: string;
  name?: string;
  value: string;
  onChange: (dateStr: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => parseDay(value || dateKey(new Date())));
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value) setViewMonth(parseDay(value));
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const year = viewMonth.getFullYear();
  const mon = viewMonth.getMonth();
  const leading = (new Date(year, mon, 1).getDay() + 6) % 7;
  const count = new Date(year, mon + 1, 0).getDate();
  const days = Array.from(
    { length: Math.ceil((count + leading) / 7) * 7 },
    (_, i) => new Date(year, mon, i - leading + 1)
  );
  const todayStr = dateKey(new Date());

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
          {label}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm text-ink transition ${
          open
            ? 'border-cyan bg-[#102236] shadow-[0_0_14px_rgba(0,216,255,0.2)]'
            : 'border-white/10 bg-[#0c1524]/95 hover:border-cyan/45'
        }`}
      >
        <span className="truncate font-mono text-xs">{value}</span>
        <Icon name="calendar" size={15} className="text-cyan" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Seleccionar fecha"
          title={dayLabel(value)}
          className="absolute left-0 top-[calc(100%+6px)] z-[95] w-64 rounded-xl border border-cyan/35 bg-[#0e1a2b]/98 p-3 shadow-[0_16px_45px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-base font-bold text-ink">
              {monthLabel(viewMonth)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMonth(new Date(year, mon - 1, 1))}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-white/10 hover:text-cyan"
              >
                <Icon name="left" size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewMonth(new Date(year, mon + 1, 1))}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted hover:bg-white/10 hover:text-cyan"
              >
                <Icon name="right" size={14} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 pb-1 text-center font-mono text-[10px] text-muted">
            {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const k = dateKey(d);
              const isSelected = k === value;
              const isOther = d.getMonth() !== mon;
              const isToday = k === todayStr;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    onChange(k);
                    setOpen(false);
                  }}
                  className={`flex size-7 items-center justify-center rounded-md font-mono text-xs transition ${
                    isSelected
                      ? 'bg-cyan font-bold text-[#05212e] shadow-[0_0_10px_#00d8ff60]'
                      : isToday
                      ? 'border border-cyan/50 text-cyan'
                      : isOther
                      ? 'text-muted/35 hover:bg-white/5'
                      : 'text-ink hover:bg-cyan/15 hover:text-cyan'
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex justify-between border-t border-white/8 pt-2">
            <button
              type="button"
              onClick={() => {
                onChange(todayStr);
                setOpen(false);
              }}
              className="rounded px-2 py-1 font-mono text-[11px] text-cyan hover:bg-cyan/15"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded px-2 py-1 text-xs text-muted hover:text-ink"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

/**
 * 4. <CustomTimePicker />
 * Popover oscuro selector de hora y minutos HH:mm (reemplaza el <input type="time"> nativo).
 */
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, '0')
);

export const CustomTimePicker = memo(function CustomTimePicker({
  label,
  name,
  value,
  onChange,
}: {
  label?: string;
  name?: string;
  value: string;
  onChange: (timeStr: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const [hh = '09', mm = '00'] = (value || '09:00').split(':');

  const selectHour = (nextH: string) => {
    onChange(`${nextH}:${mm}`);
  };

  const selectMinute = (nextM: string) => {
    onChange(`${hh}:${nextM}`);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <span className="mb-1.5 block text-xs font-medium tracking-wide text-muted">
          {label}
        </span>
      )}
      {name && <input type="hidden" name={name} value={value} />}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm text-ink transition ${
          open
            ? 'border-cyan bg-[#102236] shadow-[0_0_14px_rgba(0,216,255,0.2)]'
            : 'border-white/10 bg-[#0c1524]/95 hover:border-cyan/45'
        }`}
      >
        <span className="font-mono text-xs">{value || '09:00'}</span>
        <Icon name="clock" size={15} className="text-cyan" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Seleccionar hora"
          className="absolute right-0 top-[calc(100%+6px)] z-[95] w-56 rounded-xl border border-cyan/35 bg-[#0e1a2b]/98 p-3 shadow-[0_16px_45px_rgba(0,0,0,0.85)] backdrop-blur-md"
        >
          <div className="mb-2 flex flex-wrap gap-1 border-b border-white/8 pb-2">
            {['08:00', '10:00', '13:30', '17:00', '20:00'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onChange(preset);
                  setOpen(false);
                }}
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition ${
                  value === preset
                    ? 'border-cyan bg-cyan/20 text-cyan'
                    : 'border-white/10 bg-[#0b1320] text-muted hover:border-cyan/40 hover:text-ink'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-center font-mono text-[10px] text-muted">
                HORA
              </div>
              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {HOURS.map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => selectHour(h)}
                    className={`block w-full rounded py-1 text-center font-mono text-xs transition ${
                      h === hh
                        ? 'bg-cyan font-bold text-[#05212e]'
                        : 'text-ink hover:bg-white/8'
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-center font-mono text-[10px] text-muted">
                MIN
              </div>
              <div className="max-h-36 space-y-1 overflow-y-auto pr-1">
                {MINUTES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectMinute(m)}
                    className={`block w-full rounded py-1 text-center font-mono text-xs transition ${
                      m === mm
                        ? 'bg-cyan font-bold text-[#05212e]'
                        : 'text-ink hover:bg-white/8'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

/**
 * 5. <CustomCheckbox /> & <ToggleSwitch />
 * Controles interactivos personalizados sin inputs nativos grises.
 */
export const CustomCheckbox = memo(function CustomCheckbox({
  checked,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className="flex size-10 shrink-0 items-center justify-center focus-visible:outline-none"
    >
      <span
        className={`flex size-4.5 items-center justify-center rounded-[5px] border transition ${
          checked
            ? 'border-[#4ce4b1] bg-[#4ce4b1]/20 text-[#4ce4b1] shadow-[0_0_8px_rgba(76,228,177,0.35)]'
            : 'border-white/25 bg-[#0b1320] hover:border-cyan'
        }`}
      >
        {checked && <Icon name="check" size={12} />}
      </span>
    </button>
  );
});

export const ToggleSwitch = memo(function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange(!checked);
        }
      }}
      className="flex min-h-14 cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/7 bg-[#0f1b2d]/85 px-4 py-3 transition hover:border-cyan/35 hover:bg-[#132238]"
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-ink">{label}</div>
        {description && (
          <p className="mt-0.5 text-xs text-muted">{description}</p>
        )}
      </div>
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition ${
          checked
            ? 'border-cyan/60 bg-cyan/25 shadow-[0_0_12px_rgba(0,216,255,0.25)]'
            : 'border-white/15 bg-[#09101b]'
        }`}
      >
        <span
          className={`inline-block size-4 rounded-full transition-transform duration-150 ${
            checked
              ? 'translate-x-5.5 bg-cyan shadow-[0_0_8px_#00d8ff]'
              : 'translate-x-1 bg-muted'
          }`}
        />
      </span>
    </div>
  );
});
