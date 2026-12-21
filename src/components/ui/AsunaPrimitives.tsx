import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { EventCategory, Kind } from '../../types/models';

export const paths: Record<string, ReactNode> = {
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2" />
    </>
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  note: (
    <>
      <path d="M13 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9zm0 0v-5a2 2 0 0 1 2-2h5M8 8h8m-8 4h5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0" />
    </>
  ),
  settings: (
    <>
      <path d="m9 3-1 3-3 1v3l-2 2 2 2v3l3 1 1 3h6l1-3 3-1v-3l2-2-2-2V7l-3-1-1-3z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  cloud: <path d="M7 18h11a4 4 0 0 0 .4-8A6 6 0 0 0 7 8a5 5 0 0 0 0 10Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  right: <path d="m9 6 6 6-6 6" />,
  left: <path d="m15 6-6 6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  external: <path d="M6 18 18 6M8 6h10v10" />,
  activity: <path d="M2 12h5l3-7 4 14 3-7h5" />,
  check: <path d="m5 12 4 4L19 6" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  pin: (
    <>
      <path d="m15 3 6 6-4 1-3 4v4l-4-4-4-4h4l4-3zm-5 11-6 6" />
    </>
  ),
  grip: (
    <>
      <circle cx="9" cy="5" r="1" />
      <circle cx="15" cy="5" r="1" />
      <circle cx="9" cy="12" r="1" />
      <circle cx="15" cy="12" r="1" />
      <circle cx="9" cy="19" r="1" />
      <circle cx="15" cy="19" r="1" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="6" />
      <path d="M12 2v5m0 10v5M2 12h5m10 0h5" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </>
  ),
  edit: (
    <>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15V3m0 0-4 4m4-4 4 4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </>
  ),
  fit: (
    <>
      <path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4" />
    </>
  ),
  palette: (
    <>
      <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
      <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
      <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
      <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8Z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="5" rx="9" ry="3" />
      <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5" />
      <path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3" />
    </>
  ),
};

export function Icon({
  name,
  size = 18,
  className = '',
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {paths[name]}
    </svg>
  );
}

export function Mark({ size = 42 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className="shrink-0 text-cyan"
    >
      <path
        d="m24 2 19 11v22L24 46 5 35V13Z"
        fill="#0c2533"
        stroke="currentColor"
        strokeOpacity=".65"
      />
      <path
        d="m24 8 14 8v16l-14 8-14-8V16Z"
        stroke="currentColor"
        strokeOpacity=".25"
      />
      <path
        d="m15 30 9-15 9 15m-13-6h8m-4 8v3"
        stroke="currentColor"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        d="M24 2v4m19 29-4-2M5 35l4-2"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export function Orbital() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 450 200"
      className="pointer-events-none absolute -right-13 top-1/2 w-[385px] -translate-y-1/2 text-cyan sm:-right-3 lg:right-4 lg:w-[465px]"
    >
      <defs>
        <pattern id="orb-grid" width="17" height="17" patternUnits="userSpaceOnUse">
          <path d="M17 0H0v17" stroke="currentColor" strokeOpacity=".21" fill="none" />
        </pattern>
        <radialGradient id="orb-fade">
          <stop stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id="orb-mask">
          <ellipse cx="285" cy="101" rx="205" ry="120" fill="url(#orb-fade)" />
        </mask>
      </defs>
      <rect width="450" height="200" fill="url(#orb-grid)" mask="url(#orb-mask)" />
      <g transform="translate(292 102)" fill="none" stroke="currentColor">
        <path
          opacity=".28"
          d="M-155 0h309M0-98V98m-86-44 172-108m-172 0L86 54"
        />
        {[36, 61, 72, 86].map((r, i) => (
          <circle
            key={r}
            r={r}
            opacity={i === 1 ? '.47' : '.27'}
            strokeDasharray={i === 3 ? '2 5' : undefined}
          />
        ))}
        <path
          d="M-72 0a72 72 0 0 1 48-68M72 0a72 72 0 0 1-48 68"
          opacity=".9"
          strokeWidth="1.4"
        />
        <path
          d="M-86 0h12M86 0H74M0-86v12M0 86V74m-54-54 8-8m100 100-8-8m-100 0 8-8m100-100-8 8"
          opacity=".64"
        />
        <ellipse rx="91" ry="29" transform="rotate(-31)" opacity=".54" />
        <ellipse rx="91" ry="29" transform="rotate(31)" opacity=".29" />
        <path
          d="m0-29 25 14v30L0 29l-25-14v-30Z"
          fill="#0c2637"
          strokeOpacity=".9"
        />
        <path d="m-12 9 12-20L12 9m-18-2H6M0 12v5" strokeWidth="1.6" />
        <circle cx="-72" cy="0" r="2.5" fill="currentColor" />
        <circle cx="72" cy="0" r="2.5" fill="currentColor" />
        <circle cx="50" cy="-48" r="2" fill="currentColor" />
        <circle cx="-53" cy="55" r="2" fill="currentColor" />
        <path
          d="M-95-36h-37l-14-14h-27m269 95h29l14-14h17M-128 23h-24m278-45h26"
          opacity=".47"
        />
      </g>
      <g
        fill="currentColor"
        opacity=".65"
        fontFamily="monospace"
        fontSize="7"
        letterSpacing="1"
      >
        <text x="91" y="48">NODE.02</text>
        <text x="377" y="60">DECK.01</text>
        <text x="359" y="153">SYNC READY</text>
      </g>
    </svg>
  );
}

export const categories: Record<Kind, string> = {
  event: 'Evento',
  task: 'Tarea',
  priority: 'Prioridad',
};

export const realmCategories: Record<EventCategory, { label: string; badge: string }> = {
  work: { label: 'Trabajo', badge: 'border-cyan/30 bg-cyan/10 text-cyan' },
  university: {
    label: 'Universidad',
    badge: 'border-[#9f9aff]/30 bg-[#9f9aff]/10 text-[#c4c1ff]',
  },
  personal: {
    label: 'Personal',
    badge: 'border-[#4ce4b1]/30 bg-[#4ce4b1]/10 text-[#80eac4]',
  },
};

export const colors: Record<
  Kind,
  { dot: string; pill: string; border: string; text: string }
> = {
  event: {
    dot: 'bg-cyan shadow-[0_0_8px_#00d8ff60]',
    pill: 'bg-[#10313f] text-[#83ebfc]',
    border: 'border-cyan/35',
    text: 'text-[#83ebfc]',
  },
  task: {
    dot: 'bg-[#9f9aff]',
    pill: 'bg-[#242645] text-[#c4c1ff]',
    border: 'border-[#9f9aff]/35',
    text: 'text-[#c4c1ff]',
  },
  priority: {
    dot: 'bg-amber shadow-[0_0_8px_#ff9f1c60]',
    pill: 'bg-[#34281f] text-[#ffd090]',
    border: 'border-amber/45',
    text: 'text-[#ffd090]',
  },
};

export const surface =
  'rounded-[14px] border border-white/8 bg-panel/90 backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.3)]';
export const iconButton =
  'inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-cyan/12 hover:text-cyan';
export const secondary =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#111d2e]/90 px-3.5 text-sm font-medium text-[#d9e5f4] transition hover:border-cyan/50 hover:bg-[#15253a] hover:text-cyan';
export const primary =
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-cyan/70 bg-cyan px-3.5 text-sm font-bold text-[#05212e] shadow-[0_0_22px_#00d8ff28] transition hover:brightness-110';
export const field =
  'min-h-10 w-full rounded-lg border border-white/10 bg-[#0c1524]/95 px-3 py-2 text-sm text-ink transition focus:border-cyan focus:shadow-[0_0_12px_rgba(0,216,255,0.2)] focus:outline-none [color-scheme:dark]';
export const small = 'font-mono text-xs font-medium tracking-[.12em]';

export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
export const parseDay = (value: string) => new Date(`${value}T12:00:00`);
export const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
export const dayLabel = (value: string) =>
  capitalize(
    new Intl.DateTimeFormat('es', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(parseDay(value))
  );
export const monthLabel = (d: Date) =>
  capitalize(
    new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' })
      .format(d)
      .replace(' de ', ' ')
  );
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);

export function Dot({ kind }: { kind: Kind }) {
  return (
    <span
      className={`inline-block size-[7px] shrink-0 rounded-full ${colors[kind].dot}`}
    />
  );
}

export function Dialog({
  children,
  title,
  close,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => {
      el?.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      className={`${surface} fixed inset-0 z-[70] m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-visible bg-[#101c2e]/95 p-5 text-ink shadow-2xl backdrop:bg-[#030710cc]`}
    >
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/8 pb-3">
        <div className="flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00d8ff]" />
          <h2 id="dialog-title" className="font-display text-2xl font-bold">
            {title}
          </h2>
        </div>
        <button className={iconButton} onClick={close} aria-label="Cerrar">
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}
