import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAsunaStore } from './store/useAsunaStore';
import {
  auth,
  isFirebaseConfigured,
  signInWithEmailAndPassword,
  registerOrLinkAccount,
  signOut,
} from './services/firebase';
import {
  checkDueNotifications,
  triggerSystemNotification,
} from './services/notificationScheduler';
import type { AsunaEvent, Kind } from './types/models';
import {
  Icon,
  Mark,
  Orbital,
  dateKey,
  dayLabel,
  field,
  parseDay,
  primary,
  secondary,
  small,
  surface,
  uid,
} from './components/ui/CardinalPrimitives';
import { Calendar, EventForm, EventList } from './components/calendar/CalendarView';
import { EventCanvas } from './components/canvas/EventCanvas';
import { NoteEditor, StickyNoteWindow } from './components/notes/StickyNoteWindow';
import { TitleBar } from './components/layout/TitleBar';
import { CommandPalette } from './components/search/CommandPalette';

const navigation = [
  { title: 'Calendario', icon: 'calendar' },
  { title: 'Eventos', icon: 'grid' },
  { title: 'Notas rápidas', icon: 'note' },
  { title: 'Alertas', icon: 'bell' },
  { title: 'Configuración', icon: 'settings' },
] as const;

type View = (typeof navigation)[number]['title'];

type Pip = {
  requestWindow(options: { width: number; height: number }): Promise<Window>;
};

const formatClock = (d: Date) =>
  new Intl.DateTimeFormat('es', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(d);

/**
 * Reloj aislado para que el tick de cada segundo solo actualice este nodo DOM cuando cambia el minuto
 * sin provocar re-renders en el Calendario, Sidebar ni Lienzo.
 */
const LiveClock = memo(function LiveClock() {
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      const next = formatClock(new Date());
      setClock((prev) => (prev === next ? prev : next));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex items-center gap-2 font-mono text-sm text-muted">
      <Icon name="clock" size={16} />
      <time dateTime={clock} className="text-ink">
        {clock}
      </time>
    </div>
  );
});

export default function App() {
  // Detectar si esta instancia de Electron fue invocada como Sticky Note (#sticky?noteId=...)
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (hash.startsWith('#sticky')) {
    const params = new URLSearchParams(hash.replace('#sticky?', ''));
    const noteId = params.get('noteId') || 'note-1';
    return <StickyNoteWindow noteId={noteId} />;
  }

  return <MainCardinalWorkspace />;
}

function MainCardinalWorkspace() {
  // Selectores atómicos en Zustand para evitar re-renders innecesarios
  const userId = useAsunaStore((s) => s.userId);
  const userEmail = useAsunaStore((s) => s.userEmail);
  const isAnonymous = useAsunaStore((s) => s.isAnonymous);
  const syncStatus = useAsunaStore((s) => s.syncStatus);
  const entries = useAsunaStore((s) => s.entries);
  const notes = useAsunaStore((s) => s.notes);
  const pinnedNoteId = useAsunaStore((s) => s.pinnedNoteId);
  const initRealtimeSync = useAsunaStore((s) => s.initRealtimeSync);
  const upsertEvent = useAsunaStore((s) => s.upsertEvent);
  const deleteEvent = useAsunaStore((s) => s.deleteEvent);
  const upsertNote = useAsunaStore((s) => s.upsertNote);
  const deleteNote = useAsunaStore((s) => s.deleteNote);
  const setPinnedNoteId = useAsunaStore((s) => s.setPinnedNoteId);
  const exportBackupData = useAsunaStore((s) => s.exportBackupData);
  const importBackupData = useAsunaStore((s) => s.importBackupData);

  const [today, setToday] = useState(() => dateKey(new Date()));
  const [view, setView] = useState<View>('Calendario');
  const [month, setMonth] = useState(() => new Date());
  const [selected, select] = useState(today);
  const [filters, setFilters] = useState<Kind[]>(['event', 'task', 'priority']);
  const [active, setActive] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AsunaEvent | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [splash, setSplash] = useState(true);
  const [slide, setSlide] = useState(true);
  const [direction, setDirection] = useState<'left' | 'right'>('left');
  const [showClock, setShowClock] = useState(true);
  const [autoLaunch, setAutoLaunch] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [backupStatusMsg, setBackupStatusMsg] = useState<string | null>(null);
  const [authStatusMsg, setAuthStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pipRoot, setPipRoot] = useState<HTMLElement | null>(null);
  const pipWindow = useRef<Window | null>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);

  // Inicializar sincronización Firestore Offline-First + IPC
  useEffect(() => {
    const cleanup = initRealtimeSync();
    if (window.asunaAPI?.getAutoLaunch) {
      void window.asunaAPI.getAutoLaunch().then((res) => {
        if (res.ok) setAutoLaunch(res.openAtLogin);
      });
    }
    return cleanup;
  }, [initRealtimeSync]);

  // Verificador ligero de Notificaciones Nativas cada 15s sin re-renderizar React
  useEffect(() => {
    checkDueNotifications(useAsunaStore.getState().entries, new Date());
    const id = window.setInterval(() => {
      const current = new Date();
      const nextToday = dateKey(current);
      setToday((prev) => (prev === nextToday ? prev : nextToday));
      checkDueNotifications(useAsunaStore.getState().entries, current);
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!splash) return;
    const id = window.setTimeout(() => setSplash(false), 1100);
    return () => window.clearTimeout(id);
  }, [splash]);

  useEffect(() => () => pipWindow.current?.close(), []);

  // Atajo de teclado global dentro de la app (Ctrl+K / Cmd+K) para Búsqueda Rápida
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const go = useCallback(
    (next: View) => {
      setDirection(
        navigation.findIndex((n) => n.title === next) >=
          navigation.findIndex((n) => n.title === view)
          ? 'left'
          : 'right'
      );
      setActive(null);
      setView(next);
    },
    [view]
  );

  const open = useCallback(
    (entry: AsunaEvent) => {
      go('Eventos');
      setActive(entry.id);
    },
    [go]
  );

  const flipFilter = useCallback((kind: Kind) => {
    setFilters((f) =>
      f.includes(kind) ? f.filter((k) => k !== kind) : [...f, kind]
    );
  }, []);

  const activeEntry = useMemo(
    () => entries.find((e) => e.id === active),
    [entries, active]
  );

  const daily = useMemo(
    () =>
      entries
        .filter((e) => e.date === selected && filters.includes(e.kind))
        .sort((a, b) => a.time.localeCompare(b.time)),
    [entries, selected, filters]
  );

  const { completed, totalTasks, percentage } = useMemo(() => {
    const todayTasks = entries
      .filter((e) => e.date === today)
      .flatMap((e) =>
        e.boxes.flatMap((box) => box.items.filter((i) => i.kind === 'task'))
      );
    const doneCount = todayTasks.filter((t) => t.done).length;
    const pct = todayTasks.length
      ? Math.round((doneCount / todayTasks.length) * 100)
      : 0;
    return {
      completed: doneCount,
      totalTasks: todayTasks.length,
      percentage: pct,
    };
  }, [entries, today]);

  const pinned = useMemo(
    () => notes.find((n) => n.id === pinnedNoteId),
    [notes, pinnedNoteId]
  );
  const pip = (window as Window & { documentPictureInPicture?: Pip })
    .documentPictureInPicture;
  const canDetach = Boolean(window.asunaAPI || pip);

  const togglePin = useCallback(
    (id: string) => {
      pipWindow.current?.close();
      setPinnedNoteId(pinnedNoteId === id ? null : id);
    },
    [pinnedNoteId, setPinnedNoteId]
  );

  async function detachNote(id: string) {
    const targetNote = notes.find((n) => n.id === id);
    // 1. Si corre en Electron, invoca la ventana nativa sin bordes Always-on-Top
    if (window.asunaAPI) {
      await window.asunaAPI.openStickyNote(id, targetNote?.windowBounds);
      return;
    }
    // 2. Fallback en navegador web con Document Picture-in-Picture
    setPinnedNoteId(id);
    if (!pip) return;
    try {
      pipWindow.current?.close();
      const floating = await pip.requestWindow({ width: 370, height: 330 });
      pipWindow.current = floating;
      floating.document.title = 'Asuna · Nota rápida';
      floating.document.documentElement.lang = 'es';
      document
        .querySelectorAll('style, link[rel="stylesheet"]')
        .forEach((node) => floating.document.head.appendChild(node.cloneNode(true)));
      const root = floating.document.createElement('div');
      root.className = 'p-3';
      floating.document.body.appendChild(root);
      setPipRoot(root);
      floating.addEventListener(
        'pagehide',
        () => {
          if (pipWindow.current === floating) {
            pipWindow.current = null;
            setPipRoot(null);
          }
        },
        { once: true }
      );
    } catch {
      setPipRoot(null);
    }
  }

  const alerts = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.kind === 'priority' ||
          e.boxes.some((box) => box.items.some((item) => item.kind === 'priority'))
      ),
    [entries]
  );

  const handleAuthSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!auth) {
      setAuthStatusMsg(
        'Configura tus claves VITE_FIREBASE_* en el archivo .env para sincronizar en la nube.'
      );
      return;
    }
    const data = new FormData(e.currentTarget);
    const email = String(data.get('email')).trim();
    const password = String(data.get('password'));
    const mode = String(data.get('mode'));

    try {
      if (mode === 'register') {
        const { linkedFromAnonymous } = await registerOrLinkAccount(email, password);
        setAuthStatusMsg(
          linkedFromAnonymous
            ? 'Cuenta anónima vinculada con éxito. Se conservaron todos tus eventos y notas.'
            : 'Cuenta creada y sincronizada con Firestore.'
        );
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        setAuthStatusMsg('Sesión iniciada correctamente.');
      }
    } catch (err) {
      setAuthStatusMsg(
        err instanceof Error ? err.message : 'Error al autenticar con Firebase.'
      );
    }
  };

  const handleToggleAutoLaunch = async (enabled: boolean) => {
    setAutoLaunch(enabled);
    if (window.asunaAPI?.setAutoLaunch) {
      const res = await window.asunaAPI.setAutoLaunch(enabled);
      if (res.ok) {
        setAutoLaunch(res.openAtLogin);
      }
    }
  };

  const handleExportBackup = () => {
    const json = exportBackupData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `asuna-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setBackupStatusMsg(`Respaldo exportado: asuna-backup-${today}.json`);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const { eventsCount, notesCount } = await importBackupData(text, importMode);
      setBackupStatusMsg(
        `Respaldo importado (${
          importMode === 'merge' ? 'Combinado' : 'Reemplazado'
        }): ${eventsCount} eventos y ${notesCount} notas.`
      );
    } catch (err) {
      setBackupStatusMsg(
        err instanceof Error ? err.message : 'Error al importar el archivo JSON.'
      );
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[radial-gradient(ellipse_at_66%_0%,#152237_0%,#0b111d_62%)] text-ink">
      <TitleBar />
      <div className="mx-auto grid min-h-0 w-full max-w-[1920px] flex-1 grid-cols-1 overflow-hidden md:grid-cols-[198px_minmax(0,1fr)] xl:grid-cols-[224px_minmax(0,1fr)]">
        <aside className="z-30 flex min-w-0 flex-col border-b border-line bg-[#0d1523]/95 md:h-full md:overflow-y-auto md:border-r md:border-b-0">
          <div className="flex h-[64px] shrink-0 items-center gap-3 px-4 md:h-[70px] md:px-5 xl:px-6">
            <Mark />
            <div>
              <div className="font-display text-[28px] leading-[.85] font-bold tracking-[.22em]">
                ASUNA
              </div>
              <div className={`${small} mt-1.5 text-cyan`}>CARDINAL UI</div>
            </div>
          </div>
          <div className={`${small} mx-4 mt-6 hidden px-2 text-muted md:block xl:mx-5`}>
            NAVEGACIÓN
          </div>
          <nav
            aria-label="Navegación principal"
            className="grid grid-cols-5 gap-1 px-2 pb-2 md:mt-3 md:flex md:flex-col md:gap-1.5 md:px-3 xl:px-4"
          >
            {navigation.map((n) => (
              <button
                key={n.title}
                aria-current={view === n.title ? 'page' : undefined}
                onClick={() => go(n.title)}
                className={`group relative flex min-h-12 min-w-0 items-center justify-center gap-2.5 rounded-lg border px-1 text-sm font-semibold transition md:justify-start md:px-2.5 ${
                  view === n.title
                    ? 'border-[#22576a] bg-[#102b3b] text-cyan shadow-[inset_3px_0_0_#00d8ff]'
                    : 'border-transparent text-muted hover:bg-[#162438] hover:text-ink'
                }`}
                title={n.title}
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-full border ${
                    view === n.title
                      ? 'border-cyan/35 bg-cyan/9'
                      : 'border-[#2a3b52] bg-[#141f30]'
                  }`}
                >
                  <Icon name={n.icon} size={16} />
                </span>
                <span className="sr-only md:not-sr-only">{n.title}</span>
                {view === n.title && (
                  <span className="ml-auto hidden size-1.5 rounded-full bg-cyan shadow-[0_0_8px_#00d8ff] xl:block" />
                )}
              </button>
            ))}
          </nav>

          <div className="mt-auto hidden px-3 pb-5 md:block xl:px-4">
            <div className="rounded-lg border border-line bg-[#111d2e] px-3 py-3">
              <div className="flex items-center gap-2.5">
                <span className="text-cyan">
                  <Icon name="cloud" size={17} />
                </span>
                <div className="min-w-0 text-sm font-semibold">
                  {syncStatus === 'synced'
                    ? 'Cloud Sync'
                    : syncStatus === 'offline-cache'
                    ? 'Caché Offline'
                    : 'Modo Local'}
                </div>
                <span
                  className={`ml-auto size-1.5 shrink-0 rounded-full ${
                    syncStatus === 'synced'
                      ? 'bg-cyan shadow-[0_0_8px_#00d8ff]'
                      : 'bg-[#72edc4] shadow-[0_0_8px_#72edc470]'
                  }`}
                />
              </div>
              <p className="mt-1 pl-[27px] text-xs text-muted truncate">
                {userEmail
                  ? userEmail
                  : isFirebaseConfigured
                  ? 'IndexedDB + Firestore'
                  : 'Persistencia instantánea'}
              </p>
            </div>
            <p className={`${small} mt-4 px-1 text-muted`}>
              ASUNA <span className="text-cyan">/</span> v2.0
            </p>
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          <header className="flex min-h-[64px] shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line bg-[#0d1523]/80 px-4 py-2.5 sm:px-6 xl:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="hidden text-cyan sm:inline-flex">
                <Icon
                  name={navigation.find((n) => n.title === view)?.icon ?? 'calendar'}
                  size={19}
                />
              </span>
              <h1 className="font-display text-[28px] leading-tight font-bold tracking-[.035em]">
                {view}
              </h1>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-6">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Búsqueda rápida (Ctrl+K)"
                title="Búsqueda rápida (Ctrl+K)"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-[#101c2e] px-3 text-xs text-muted transition hover:border-cyan/60 hover:text-cyan"
              >
                <Icon name="search" size={14} />
                <span className="hidden sm:inline">Buscar…</span>
                <kbd className="rounded border border-line bg-[#0b1320] px-1.5 py-0.5 font-mono text-[10px] text-cyan">
                  Ctrl+K
                </kbd>
              </button>
              {showClock && <LiveClock />}
              <div className="flex min-w-[128px] items-center gap-2 border-line sm:border-l sm:pl-5">
                <span className="text-amber">
                  <Icon name="activity" size={18} />
                </span>
                <div className="w-[119px] sm:w-[150px]">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-muted">TAREAS HOY</span>
                    <span className="font-bold text-[#ffc777]">
                      {completed}/{totalTasks}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Tareas de hoy completadas"
                    aria-valuenow={percentage}
                    aria-valuetext={`${completed} de ${totalTasks} tareas`}
                    className="mt-1.5 h-1.5 overflow-hidden rounded-sm bg-[#283143]"
                  >
                    <div
                      className="h-full w-full origin-left bg-[repeating-linear-gradient(90deg,#ffae42_0px,#ffae42_9px,#81592f_9px,#81592f_11px)] transition-transform duration-200 ease-out"
                      style={{ transform: `scaleX(${percentage / 100})` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </header>

          <main
            className="w-full flex-1 overflow-y-auto"
            onTouchStart={(e) => {
              if (
                (e.target as HTMLElement).closest(
                  'button,input,textarea,select,[role=region]'
                ) ||
                activeEntry
              )
                return;
              touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
            onTouchEnd={(e) => {
              const p = touch.current;
              touch.current = null;
              if (!p) return;
              const dx = e.changedTouches[0].clientX - p.x;
              const dy = e.changedTouches[0].clientY - p.y;
              if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) {
                const next =
                  navigation[
                    navigation.findIndex((n) => n.title === view) + (dx < 0 ? 1 : -1)
                  ];
                if (next) go(next.title);
              }
            }}
          >
            <div className="mx-auto max-w-[1500px] px-3 py-4 sm:px-6 xl:px-8 xl:py-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={view + (activeEntry?.id ?? '')}
                  initial={
                    slide
                      ? { opacity: 0.6, x: direction === 'left' ? 14 : -14 }
                      : false
                  }
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                  {view === 'Calendario' && (
                    <>
                      <section className="relative isolate mb-4 flex min-h-[144px] items-center overflow-hidden rounded-[14px] border border-[#24506a] bg-[linear-gradient(105deg,#122337_10%,#11283b_57%,#0a2232_100%)] px-5 py-4 sm:px-7">
                      <Orbital />
                      <div className="absolute inset-0 bg-[linear-gradient(90deg,#122337_0%,#122337_24%,transparent_90%)] lg:bg-[linear-gradient(90deg,#122337_0%,#122337_27%,transparent_70%)]" />
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-6 h-9 w-[2px] bg-cyan shadow-[0_0_14px_#00d8ff]"
                      />
                      <div className="relative">
                        <div className={`${small} flex items-center gap-2 text-cyan`}>
                          <span className="size-1.5 rotate-45 bg-cyan shadow-[0_0_8px_#00d8ff]" />{' '}
                          ESPACIO DE TRABAJO{' '}
                          <span className="text-[#97adbf]">// 02</span>
                        </div>
                        <h2 className="mt-2 font-display text-[34px] leading-none font-bold tracking-[.015em] sm:text-[42px]">
                          Tu centro de mando
                        </h2>
                        <p className="mt-2.5 max-w-[360px] text-sm leading-5 text-[#b4c6db]">
                          Organiza tu trabajo, universidad e ideas en tiempo real.
                        </p>
                      </div>
                    </section>

                    <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_255px] xl:grid-cols-[minmax(0,1fr)_286px] xl:gap-5">
                      <Calendar
                        month={month}
                        setMonth={setMonth}
                        selected={selected}
                        select={select}
                        today={today}
                        entries={entries}
                        open={open}
                        filters={filters}
                        flipFilter={flipFilter}
                      />
                      <section aria-label="Agenda del día" className={`${surface} p-4`}>
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-cyan/20 bg-cyan/8 text-cyan">
                            <Icon name="clock" size={18} />
                          </span>
                          <div className="min-w-0">
                            <h2 className="font-display text-[23px] leading-none font-bold">
                              Agenda del día
                            </h2>
                            <p className="mt-1 text-sm text-muted">
                              {dayLabel(selected)}
                            </p>
                          </div>
                        </div>
                        <div className="my-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                          <span className={`${small} text-muted`}>PROGRAMACIÓN</span>
                          <span className="rounded border border-cyan/20 bg-cyan/8 px-2 py-0.5 font-mono text-xs text-cyan">
                            {String(daily.length).padStart(2, '0')}
                          </span>
                        </div>
                        <EventList
                          entries={daily}
                          onOpen={open}
                          onEdit={(ev) => setEditingEvent(ev)}
                          empty="No hay eventos para este día con los filtros activos."
                        />
                        <button
                          className={`${primary} mt-4 w-full`}
                          onClick={() => setCreating(true)}
                        >
                          <Icon name="plus" /> Nuevo evento
                        </button>
                      </section>
                    </div>
                  </>
                )}

                {view === 'Eventos' &&
                  (activeEntry ? (
                    <EventCanvas
                      key={activeEntry.id}
                      entry={activeEntry}
                      update={(updated) => void upsertEvent(updated)}
                      onEditEvent={(ev) => setEditingEvent(ev)}
                      onDeleteEvent={(id) => void deleteEvent(id)}
                      back={() => setActive(null)}
                    />
                  ) : (
                    <section className={`${surface} p-4 sm:p-6`}>
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-display text-3xl font-bold">
                            Eventos y lienzos
                          </h2>
                          <p className="text-sm text-muted">
                            Abre un evento para desplegar su lienzo libre de cajas y
                            tarjetas.
                          </p>
                        </div>
                        <button
                          className={primary}
                          onClick={() => setCreating(true)}
                        >
                          <Icon name="plus" /> Nuevo evento
                        </button>
                      </div>
                      <EventList
                        entries={[...entries]
                          .sort(
                            (a, b) =>
                              Number(b.date === today) - Number(a.date === today) ||
                              (a.date + a.time).localeCompare(b.date + b.time)
                          )
                          .map((e) => ({
                            ...e,
                            description: `${dayLabel(e.date)}${
                              e.description ? ` · ${e.description}` : ''
                            }`,
                          }))}
                        onOpen={open}
                        onEdit={(ev) => {
                          const original = entries.find((item) => item.id === ev.id);
                          if (original) setEditingEvent(original);
                        }}
                        empty="Todavía no hay eventos."
                      />
                    </section>
                  ))}

                {view === 'Notas rápidas' && (
                  <section className={`${surface} p-4 sm:p-6`}>
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-3xl font-bold">
                          Notas rápidas
                        </h2>
                        <p className="text-sm text-muted">
                          Fija una nota dentro de Asuna o desacóplala como Sticky Note
                          flotante Always-on-Top (Atajo global:{' '}
                          <kbd className="rounded border border-cyan/30 bg-[#0c1524] px-1.5 py-0.5 font-mono text-xs text-cyan">
                            Ctrl+Shift+A
                          </kbd>
                          ).
                        </p>
                      </div>
                      <button
                        className={primary}
                        onClick={() =>
                          void upsertNote({
                            id: uid(),
                            userId,
                            title: 'Nueva nota',
                            text: '',
                            updatedAt: Date.now(),
                          })
                        }
                      >
                        <Icon name="plus" /> Nueva nota
                      </button>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {notes.map((note) => (
                        <NoteEditor
                          key={note.id}
                          note={note}
                          change={(updated) => void upsertNote(updated)}
                          pinned={pinnedNoteId === note.id}
                          toggle={() => togglePin(note.id)}
                          detach={
                            canDetach ? () => void detachNote(note.id) : undefined
                          }
                          onDelete={() => void deleteNote(note.id)}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {view === 'Alertas' && (
                  <section className={`${surface} p-4 sm:p-6`}>
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-3xl font-bold">
                          Prioridades y alertas
                        </h2>
                        <p className="text-sm text-muted">
                          Eventos prioritarios y lienzos con tarjetas de alerta ámbar.
                        </p>
                      </div>
                      <button
                        className={secondary}
                        onClick={() =>
                          void triggerSystemNotification(
                            'Asuna // Cardinal System',
                            'Las notificaciones nativas de escritorio están activas.',
                            'normal'
                          )
                        }
                      >
                        <Icon name="bell" size={16} /> Probar notificación nativa
                      </button>
                    </div>
                    <EventList
                      entries={[...alerts]
                        .sort((a, b) => a.date.localeCompare(b.date))
                        .map((e) => ({
                          ...e,
                          kind: 'priority',
                          description: dayLabel(e.date),
                        }))}
                      onOpen={open}
                      empty="No hay alertas pendientes."
                    />
                  </section>
                )}

                {view === 'Configuración' && (
                  <div className="grid gap-5 lg:grid-cols-2">
                    <section className={`${surface} p-4 sm:p-6`}>
                      <h2 className="font-display text-3xl font-bold">
                        Preferencias del sistema
                      </h2>
                      <p className="mb-5 text-sm text-muted">
                        Personaliza el comportamiento visual y de segundo plano de
                        Asuna.
                      </p>
                      <div className="grid gap-3">
                        {[
                          {
                            label: 'Mostrar reloj en la barra superior',
                            value: showClock,
                            set: setShowClock,
                          },
                          {
                            label: 'Animar transiciones de pantalla (Framer Motion)',
                            value: slide,
                            set: setSlide,
                          },
                        ].map((pref) => (
                          <label
                            key={pref.label}
                            className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 ${secondary}`}
                          >
                            <span>{pref.label}</span>
                            <input
                              type="checkbox"
                              className="size-4 accent-cyan"
                              checked={pref.value}
                              onChange={(e) => pref.set(e.target.checked)}
                            />
                          </label>
                        ))}
                        <label
                          className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 ${secondary}`}
                        >
                          <span>
                            Iniciar automáticamente con Windows (en Bandeja del Sistema)
                          </span>
                          <input
                            type="checkbox"
                            className="size-4 accent-cyan"
                            checked={autoLaunch}
                            onChange={(e) =>
                              void handleToggleAutoLaunch(e.target.checked)
                            }
                          />
                        </label>
                        <button
                          className={secondary}
                          onClick={() => setSplash(true)}
                        >
                          <Icon name="activity" /> Ver secuencia de inicio (Splash)
                        </button>
                      </div>

                      {/* Respaldo manual (Exportar / Importar JSON) */}
                      <div className="mt-6 border-t border-line pt-5">
                        <h3 className="font-display text-2xl font-bold">
                          Respaldo de datos (.json)
                        </h3>
                        <p className="mt-1 mb-4 text-sm text-muted">
                          Exporta o restaura tus eventos, cajas, tags y notas rápidas
                          localmente.
                        </p>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            className={primary}
                            onClick={handleExportBackup}
                          >
                            <Icon name="download" size={16} /> Exportar respaldo (.json)
                          </button>

                          <select
                            aria-label="Modo de importación"
                            value={importMode}
                            onChange={(e) =>
                              setImportMode(e.target.value as 'merge' | 'replace')
                            }
                            className="min-h-11 rounded-lg border border-line bg-[#0c1524] px-3 text-sm text-ink"
                          >
                            <option value="merge">Combinar con datos actuales</option>
                            <option value="replace">Reemplazar todo</option>
                          </select>

                          <button
                            type="button"
                            className={secondary}
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Icon name="upload" size={16} /> Importar respaldo (.json)
                          </button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/json,.json"
                            className="hidden"
                            onChange={(e) => void handleImportFile(e)}
                          />
                        </div>
                        {backupStatusMsg && (
                          <p className="mt-3 rounded-lg border border-cyan/30 bg-cyan/10 px-3 py-2 text-xs text-cyan">
                            {backupStatusMsg}
                          </p>
                        )}
                      </div>
                    </section>

                    <section className={`${surface} p-4 sm:p-6`}>
                      <h2 className="font-display text-3xl font-bold">
                        Sincronización Firebase (Cloud + Móvil)
                      </h2>
                      <p className="mb-4 text-sm text-muted">
                        Estado actual:{' '}
                        <span className="font-mono text-cyan">
                          {isFirebaseConfigured
                            ? isAnonymous
                              ? `Sesión Anónima (${userId.slice(0, 8)}...)`
                              : `Conectado como ${userEmail}`
                            : 'Modo Offline-First Local (IndexedDB)'}
                        </span>
                      </p>

                      {userEmail && !isAnonymous ? (
                        <button
                          type="button"
                          className={secondary}
                          onClick={() => auth && void signOut(auth)}
                        >
                          Cerrar sesión
                        </button>
                      ) : (
                        <form onSubmit={handleAuthSubmit} className="space-y-3 text-sm">
                          <label className="block text-muted">
                            Correo electrónico
                            <input
                              name="email"
                              type="email"
                              required
                              placeholder="kirito@aincrad.org"
                              className={`${field} mt-1`}
                            />
                          </label>
                          <label className="block text-muted">
                            Contraseña
                            <input
                              name="password"
                              type="password"
                              required
                              minLength={6}
                              placeholder="••••••••"
                              className={`${field} mt-1`}
                            />
                          </label>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <button
                              type="submit"
                              name="mode"
                              value="login"
                              className={primary}
                            >
                              Iniciar sesión
                            </button>
                            <button
                              type="submit"
                              name="mode"
                              value="register"
                              className={secondary}
                            >
                              Crear cuenta
                            </button>
                          </div>
                        </form>
                      )}
                      {authStatusMsg && (
                        <p className="mt-3 rounded-lg border border-cyan/30 bg-cyan/10 px-3 py-2 text-xs text-cyan">
                          {authStatusMsg}
                        </p>
                      )}
                    </section>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line py-2.5">
              <span className={`${small} flex items-center gap-2 text-muted`}>
                <span className="size-1.5 rounded-full bg-[#72edc4]" /> SISTEMA
                OPERATIVO
              </span>
              <span className={`${small} text-muted`}>
                CARDINAL SYSTEM <span className="text-cyan">//</span> ASUNA v2.0
              </span>
            </footer>
            </div>
          </main>
        </div>
      </div>

      {pinned &&
        (pipRoot ? (
          createPortal(
            <NoteEditor
              note={pinned}
              change={(updated) => void upsertNote(updated)}
              pinned
              toggle={() => togglePin(pinned.id)}
            />,
            pipRoot
          )
        ) : (
          <div className="fixed bottom-4 right-4 z-50 w-[min(320px,calc(100vw-2rem))]">
            <NoteEditor
              note={pinned}
              change={(updated) => void upsertNote(updated)}
              pinned
              toggle={() => togglePin(pinned.id)}
              detach={canDetach ? () => void detachNote(pinned.id) : undefined}
            />
          </div>
        ))}

      {(creating || editingEvent) && (
        <EventForm
          initial={selected}
          userId={userId}
          editingEvent={editingEvent}
          close={() => {
            setCreating(false);
            setEditingEvent(null);
          }}
          submit={(entry) => {
            void upsertEvent(entry);
            select(entry.date);
            setMonth(parseDay(entry.date));
            setFilters((old) =>
              old.includes(entry.kind) ? old : [...old, entry.kind]
            );
            setCreating(false);
            setEditingEvent(null);
          }}
        />
      )}

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        entries={entries}
        notes={notes}
        onOpenEvent={open}
        onOpenNote={(note) => {
          go('Notas rápidas');
          setPinnedNoteId(note.id);
        }}
      />

      <AnimatePresence>
        {splash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[90] grid place-items-center bg-[#08111bf7] backdrop-blur-xl"
          >
            <button
              onClick={() => setSplash(false)}
              aria-label="Omitir pantalla de carga"
              className="flex min-h-11 flex-col items-center gap-6 rounded-lg p-5 text-cyan"
            >
              <span className="relative grid size-32 place-items-center">
                <span className="absolute inset-0 animate-spin rounded-full border border-dashed border-cyan/35 border-t-cyan [animation-duration:5s]" />
                <span className="absolute inset-2 rounded-full border border-cyan/25" />
                <Mark size={62} />
              </span>
              <span className="font-mono text-sm tracking-[.18em]">
                ASUNA // SYSTEM INITIALIZING
              </span>
              <span className="h-1 w-40 overflow-hidden rounded-full bg-[#263a50]">
                <span className="block h-full origin-left animate-initialize bg-cyan" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
