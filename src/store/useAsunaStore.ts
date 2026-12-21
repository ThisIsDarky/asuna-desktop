import { create } from 'zustand';
import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  auth,
  isFirebaseConfigured,
  ensureAnonymousSession,
  onAuthStateChanged,
} from '../services/firebase';
import type {
  AsunaEvent,
  CanvasBox,
  QuickNote,
  UserPreferences,
} from '../types/models';
import { dateKey, parseDay } from '../components/ui/AsunaPrimitives';

const STORAGE_EVENTS_KEY = 'asuna_v2_events';
const STORAGE_NOTES_KEY = 'asuna_v2_notes';
const STORAGE_PREFS_KEY = 'asuna_v2_preferences';

export const DEFAULT_PREFERENCES: UserPreferences = {
  accentColor: '#00d8ff',
  blurIntensity: 'balanced',
  density: 'normal',
  animateTransitions: true,
  showClock: true,
  minimizeToTray: true,
  globalShortcut: 'CommandOrControl+Shift+A',
  defaultView: 'Calendario',
  notificationsEnabled: true,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
};

export function applyPreferencesToDOM(prefs: UserPreferences) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--color-cyan', prefs.accentColor);
  root.setAttribute('data-blur-mode', prefs.blurIntensity);
  root.setAttribute('data-density', prefs.density);

  if (window.asunaAPI?.setSystemBehavior) {
    void window.asunaAPI.setSystemBehavior({
      minimizeToTray: prefs.minimizeToTray,
      globalShortcut: prefs.globalShortcut,
    });
  }
}

function loadInitialPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      const merged = { ...DEFAULT_PREFERENCES, ...parsed };
      applyPreferencesToDOM(merged);
      return merged;
    }
  } catch {}
  applyPreferencesToDOM(DEFAULT_PREFERENCES);
  return DEFAULT_PREFERENCES;
}

// Timers de debounce para evitar escrituras síncronas en localStorage y llamadas a Firestore en cada tecla/frame
const eventPersistTimers = new Map<string, ReturnType<typeof setTimeout>>();
const notePersistTimers = new Map<string, ReturnType<typeof setTimeout>>();
const noteIpcTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function createSeedEvents(now: Date): AsunaEvent[] {
  const date = dateKey(now);
  const userId = 'local-user';
  const workBoxes: CanvasBox[] = [
    {
      id: 'prep',
      userId,
      eventId: 'expo',
      title: 'Preparación',
      x: 36,
      y: 36,
      order: 0,
      updatedAt: Date.now(),
      items: [
        {
          id: 'p1',
          userId,
          eventId: 'expo',
          boxId: 'prep',
          kind: 'note',
          text: 'Explorar cámaras sin espejo y objetivos compactos.',
          order: 0,
          updatedAt: Date.now(),
        },
        {
          id: 'p2',
          userId,
          eventId: 'expo',
          boxId: 'prep',
          kind: 'task',
          text: 'Registrar la entrada a la expo',
          done: true,
          order: 1,
          updatedAt: Date.now(),
        },
        {
          id: 'p3',
          userId,
          eventId: 'expo',
          boxId: 'prep',
          kind: 'task',
          text: 'Cargar baterías y formatear tarjetas',
          done: false,
          order: 2,
          updatedAt: Date.now(),
        },
      ],
    },
    {
      id: 'ideas',
      userId,
      eventId: 'expo',
      title: 'Ideas y referencias',
      x: 346,
      y: 75,
      order: 1,
      updatedAt: Date.now(),
      items: [
        {
          id: 'p4',
          userId,
          eventId: 'expo',
          boxId: 'ideas',
          kind: 'note',
          text: 'Anotar modelos para compararlos después.',
          order: 0,
          updatedAt: Date.now(),
        },
        {
          id: 'p5',
          userId,
          eventId: 'expo',
          boxId: 'ideas',
          kind: 'priority',
          text: 'Confirmar el horario de la demostración.',
          alertAt: '10:00',
          order: 1,
          updatedAt: Date.now(),
        },
        {
          id: 'p6',
          userId,
          eventId: 'expo',
          boxId: 'ideas',
          kind: 'link',
          text: 'Documentación oficial de lentes Sony Alpha',
          url: 'https://www.sony.es/electronics/objetivos',
          order: 2,
          updatedAt: Date.now(),
        },
      ],
    },
  ];

  const todayEntries: AsunaEvent[] = [
    {
      id: 'expo',
      userId,
      title: 'Expo de Cámaras',
      date,
      time: '10:00',
      kind: 'event',
      category: 'personal',
      description: 'Proyecto personal',
      boxes: workBoxes,
      updatedAt: Date.now(),
    },
    {
      id: 'repaso',
      userId,
      title: 'Repasar apuntes',
      date,
      time: '13:30',
      kind: 'task',
      category: 'university',
      description: 'Estudio universitario',
      boxes: [
        {
          id: 'study',
          userId,
          eventId: 'repaso',
          title: 'Sesión de estudio',
          x: 36,
          y: 36,
          order: 0,
          updatedAt: Date.now(),
          items: [
            {
              id: 's1',
              userId,
              eventId: 'repaso',
              boxId: 'study',
              kind: 'task',
              text: 'Reunir los apuntes',
              done: true,
              order: 0,
              updatedAt: Date.now(),
            },
            {
              id: 's2',
              userId,
              eventId: 'repaso',
              boxId: 'study',
              kind: 'task',
              text: 'Preparar el resumen',
              done: true,
              order: 1,
              updatedAt: Date.now(),
            },
          ],
        },
      ],
      updatedAt: Date.now(),
    },
    {
      id: 'entrega',
      userId,
      title: 'Entrega de portafolio',
      date,
      time: '17:00',
      kind: 'priority',
      category: 'work',
      description: 'Fecha límite',
      boxes: [
        {
          id: 'deadline',
          userId,
          eventId: 'entrega',
          title: 'Entrega',
          x: 36,
          y: 36,
          order: 0,
          updatedAt: Date.now(),
          items: [
            {
              id: 'd1',
              userId,
              eventId: 'entrega',
              boxId: 'deadline',
              kind: 'task',
              text: 'Enviar la versión final',
              done: false,
              order: 0,
              updatedAt: Date.now(),
            },
          ],
        },
      ],
      updatedAt: Date.now(),
    },
  ];

  const sample: [number, string, AsunaEvent['kind'], string, AsunaEvent['category']][] = [
    [3, 'Plan semanal', 'task', '09:00', 'work'],
    [5, 'Sesión de enfoque', 'event', '11:00', 'university'],
    [8, 'Revisión de proyecto', 'event', '10:30', 'work'],
    [10, 'Lectura técnica', 'task', '14:00', 'university'],
    [12, 'Fecha límite', 'priority', '16:00', 'work'],
    [15, 'Bloque creativo', 'event', '12:00', 'personal'],
    [18, 'Organizar recursos', 'task', '09:30', 'university'],
    [21, 'Taller de diseño', 'event', '11:00', 'work'],
    [24, 'Revisión final', 'priority', '15:00', 'university'],
    [27, 'Plan de estudio', 'task', '10:00', 'university'],
    [29, 'Notas del mes', 'event', '12:00', 'personal'],
  ];

  return [
    ...todayEntries,
    ...sample.flatMap(([day, title, kind, time, category], i) => {
      const key = dateKey(new Date(now.getFullYear(), now.getMonth(), day));
      return key === date || parseDay(key).getMonth() !== now.getMonth()
        ? []
        : [
            {
              id: `demo-${i}`,
              userId,
              title,
              kind,
              category,
              time,
              date: key,
              description:
                category === 'university'
                  ? 'Universidad'
                  : category === 'work'
                  ? 'Trabajo'
                  : 'Agenda personal',
              boxes: [],
              updatedAt: Date.now(),
            },
          ];
    }),
  ];
}

const seedNotes: QuickNote[] = [
  {
    id: 'note-1',
    userId: 'local-user',
    title: 'Ideas al vuelo',
    text: 'Preguntar por los objetivos de segunda mano en la expo.\nRevisar referencias para el próximo proyecto.',
    updatedAt: Date.now(),
  },
  {
    id: 'note-2',
    userId: 'local-user',
    title: 'Para esta semana',
    text: 'Reservar un bloque de enfoque para terminar el portafolio.',
    updatedAt: Date.now(),
  },
];

function loadInitialEvents(): AsunaEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_EVENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AsunaEvent[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return createSeedEvents(new Date());
}

function loadInitialNotes(): QuickNote[] {
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as QuickNote[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return seedNotes;
}

export interface AsunaBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'Asuna • Command Deck';
  events: AsunaEvent[];
  boxes: CanvasBox[];
  tags: AsunaEvent['boxes'][number]['items'];
  quickNotes: QuickNote[];
  preferences?: UserPreferences;
}

interface AsunaState {
  userId: string;
  userEmail: string | null;
  isAnonymous: boolean;
  syncStatus: 'local' | 'connecting' | 'synced' | 'offline-cache';
  entries: AsunaEvent[];
  notes: QuickNote[];
  pinnedNoteId: string | null;
  preferences: UserPreferences;

  // Actions
  initRealtimeSync: () => () => void;
  upsertEvent: (entry: AsunaEvent) => Promise<void>;
  updateEvent: (
    eventId: string,
    updates: Partial<
      Pick<
        AsunaEvent,
        'title' | 'date' | 'time' | 'reminderAt' | 'category' | 'kind' | 'description'
      >
    >
  ) => Promise<void>;
  deleteEvent: (eventId: string) => Promise<void>;
  upsertNote: (note: QuickNote, fromExternalIpc?: boolean) => Promise<void>;
  deleteNote: (noteId: string) => Promise<void>;
  setPinnedNoteId: (noteId: string | null) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetPreferences: () => void;
  exportBackupData: () => string;
  importBackupData: (
    rawJson: string,
    mode: 'merge' | 'replace'
  ) => Promise<{ eventsCount: number; notesCount: number }>;
}

export const useAsunaStore = create<AsunaState>((set, get) => ({
  userId: 'local-user',
  userEmail: null,
  isAnonymous: true,
  syncStatus: isFirebaseConfigured ? 'connecting' : 'local',
  entries: loadInitialEvents(),
  notes: loadInitialNotes(),
  pinnedNoteId: null,
  preferences: loadInitialPreferences(),

  initRealtimeSync: () => {
    const cleanups: Array<() => void> = [];

    // Suscribirse a actualizaciones IPC entre la ventana principal y las Sticky Notes flotantes
    if (window.asunaAPI) {
      const offNoteUpdate = window.asunaAPI.onExternalNoteUpdate((payload) => {
        set((state) => {
          const exists = state.notes.some((n) => n.id === payload.noteId);
          const nextNotes = exists
            ? state.notes.map((n) =>
                n.id === payload.noteId
                  ? { ...n, title: payload.title, text: payload.text, updatedAt: Date.now() }
                  : n
              )
            : [
                ...state.notes,
                {
                  id: payload.noteId,
                  userId: state.userId,
                  title: payload.title,
                  text: payload.text,
                  updatedAt: Date.now(),
                },
              ];
          localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(nextNotes));
          return { notes: nextNotes };
        });
      });

      const offBounds = window.asunaAPI.onStickyBoundsChanged(({ noteId, bounds }) => {
        const note = get().notes.find((n) => n.id === noteId);
        if (note) {
          void get().upsertNote({ ...note, windowBounds: bounds }, true);
        }
      });

      cleanups.push(offNoteUpdate, offBounds);
    }

    // Sincronización con Firebase v10+ (Firestore Offline-First con IndexedDB)
    if (isFirebaseConfigured && auth && db) {
      let unsubEvents: (() => void) | null = null;
      let unsubNotes: (() => void) | null = null;

      void ensureAnonymousSession();

      const unsubAuth = onAuthStateChanged(auth, (user) => {
        unsubEvents?.();
        unsubNotes?.();

        if (!user || !db) {
          set({
            userId: 'local-user',
            userEmail: null,
            isAnonymous: true,
            syncStatus: 'local',
          });
          return;
        }

        set({
          userId: user.uid,
          userEmail: user.email,
          isAnonymous: user.isAnonymous,
          syncStatus: 'connecting',
        });

        const eventsRef = collection(db, 'users', user.uid, 'events');
        unsubEvents = onSnapshot(
          eventsRef,
          { includeMetadataChanges: true },
          (snapshot) => {
            const syncStatus = snapshot.metadata.fromCache ? 'offline-cache' : 'synced';
            if (snapshot.empty) {
              // Sembrar eventos iniciales en Firestore del usuario nuevo
              const current = get().entries;
              const batch = writeBatch(db!);
              current.forEach((entry) => {
                batch.set(doc(db!, 'users', user.uid, 'events', entry.id), {
                  ...entry,
                  userId: user.uid,
                });
              });
              void batch.commit();
              set({ syncStatus });
              return;
            }
            const loaded = snapshot.docs.map((d) => d.data() as AsunaEvent);
            localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(loaded));
            set({ entries: loaded, syncStatus });
          },
          () => {
            set({ syncStatus: 'offline-cache' });
          }
        );

        const notesRef = collection(db, 'users', user.uid, 'quickNotes');
        unsubNotes = onSnapshot(
          notesRef,
          (snapshot) => {
            if (snapshot.empty) {
              const currentNotes = get().notes;
              const batch = writeBatch(db!);
              currentNotes.forEach((note) => {
                batch.set(doc(db!, 'users', user.uid, 'quickNotes', note.id), {
                  ...note,
                  userId: user.uid,
                });
              });
              void batch.commit();
              return;
            }
            const loadedNotes = snapshot.docs.map((d) => d.data() as QuickNote);
            localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(loadedNotes));
            set({ notes: loadedNotes });
          }
        );
      });

      cleanups.push(() => {
        unsubAuth();
        unsubEvents?.();
        unsubNotes?.();
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  },

  upsertEvent: async (entry) => {
    const updated: AsunaEvent = {
      ...entry,
      userId: get().userId,
      updatedAt: Date.now(),
    };

    // 1. Actualización optimista inmediata en memoria (0ms, sin bloquear el hilo con JSON.stringify en cada frame)
    set((state) => {
      const exists = state.entries.some((e) => e.id === updated.id);
      const next = exists
        ? state.entries.map((e) => (e.id === updated.id ? updated : e))
        : [...state.entries, updated];
      return { entries: next };
    });

    // 2. Persistencia con debounce (300ms) en localStorage + Firestore
    const prevTimer = eventPersistTimers.get(updated.id);
    if (prevTimer) clearTimeout(prevTimer);

    eventPersistTimers.set(
      updated.id,
      setTimeout(async () => {
        eventPersistTimers.delete(updated.id);
        try {
          localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(get().entries));
        } catch {}

        if (isFirebaseConfigured && db && auth?.currentUser) {
          try {
            await setDoc(
              doc(db, 'users', auth.currentUser.uid, 'events', updated.id),
              updated,
              { merge: true }
            );
          } catch (err) {
            console.warn('[Firestore Offline] Evento guardado en caché local:', err);
          }
        }
      }, 300)
    );
  },

  updateEvent: async (eventId, updates) => {
    const existing = get().entries.find((e) => e.id === eventId);
    if (!existing) return;
    const updated: AsunaEvent = {
      ...existing,
      ...updates,
      reminderAt: updates.reminderAt ?? updates.time ?? existing.reminderAt,
      updatedAt: Date.now(),
    };
    await get().upsertEvent(updated);
  },

  deleteEvent: async (eventId) => {
    const pending = eventPersistTimers.get(eventId);
    if (pending) {
      clearTimeout(pending);
      eventPersistTimers.delete(eventId);
    }
    set((state) => {
      const next = state.entries.filter((e) => e.id !== eventId);
      localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(next));
      return { entries: next };
    });

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'events', eventId));
      } catch (err) {
        console.warn('[Firestore Offline] Eliminación en cola:', err);
      }
    }
  },

  upsertNote: async (note, fromExternalIpc = false) => {
    const updated: QuickNote = {
      ...note,
      userId: get().userId,
      updatedAt: Date.now(),
    };

    // 1. Actualización instantánea en memoria (0ms)
    set((state) => {
      const exists = state.notes.some((n) => n.id === updated.id);
      const next = exists
        ? state.notes.map((n) => (n.id === updated.id ? updated : n))
        : [...state.notes, updated];
      return { notes: next };
    });

    // 2. Broadcast IPC con debounce corto (120ms) para sincronizar con StickyNoteWindow sin saturar el puente IPC
    if (!fromExternalIpc && window.asunaAPI) {
      const prevIpc = noteIpcTimers.get(updated.id);
      if (prevIpc) clearTimeout(prevIpc);
      noteIpcTimers.set(
        updated.id,
        setTimeout(() => {
          noteIpcTimers.delete(updated.id);
          void window.asunaAPI?.broadcastNoteUpdate({
            noteId: updated.id,
            title: updated.title,
            text: updated.text,
          });
        }, 120)
      );
    }

    // 3. Persistencia con debounce (350ms) en localStorage + Firestore
    const prevPersist = notePersistTimers.get(updated.id);
    if (prevPersist) clearTimeout(prevPersist);
    notePersistTimers.set(
      updated.id,
      setTimeout(async () => {
        notePersistTimers.delete(updated.id);
        try {
          localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(get().notes));
        } catch {}

        if (isFirebaseConfigured && db && auth?.currentUser) {
          try {
            await setDoc(
              doc(db, 'users', auth.currentUser.uid, 'quickNotes', updated.id),
              updated,
              { merge: true }
            );
          } catch (err) {
            console.warn('[Firestore Offline] Nota guardada en caché local:', err);
          }
        }
      }, 350)
    );
  },

  deleteNote: async (noteId) => {
    set((state) => {
      const next = state.notes.filter((n) => n.id !== noteId);
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(next));
      return {
        notes: next,
        pinnedNoteId: state.pinnedNoteId === noteId ? null : state.pinnedNoteId,
      };
    });

    if (window.asunaAPI) {
      void window.asunaAPI.closeStickyNote(noteId);
    }

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'quickNotes', noteId));
      } catch (err) {
        console.warn('[Firestore Offline] Eliminación de nota en cola:', err);
      }
    }
  },

  setPinnedNoteId: (noteId) => set({ pinnedNoteId: noteId }),

  updatePreferences: (patch) => {
    const next: UserPreferences = { ...get().preferences, ...patch };
    set({ preferences: next });
    applyPreferencesToDOM(next);
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(next));
    } catch {}
  },

  resetPreferences: () => {
    set({ preferences: DEFAULT_PREFERENCES });
    applyPreferencesToDOM(DEFAULT_PREFERENCES);
    try {
      localStorage.setItem(
        STORAGE_PREFS_KEY,
        JSON.stringify(DEFAULT_PREFERENCES)
      );
    } catch {}
  },

  exportBackupData: () => {
    const { entries, notes, preferences } = get();
    const boxes = entries.flatMap((e) => e.boxes);
    const tags = boxes.flatMap((b) => b.items);
    const payload: AsunaBackupPayload = {
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      app: 'Asuna • Command Deck',
      events: entries,
      boxes,
      tags,
      quickNotes: notes,
      preferences,
    };
    return JSON.stringify(payload, null, 2);
  },

  importBackupData: async (rawJson, mode) => {
    let parsed: Partial<AsunaBackupPayload>;
    try {
      parsed = JSON.parse(rawJson) as Partial<AsunaBackupPayload>;
    } catch {
      throw new Error('El archivo no es un JSON válido.');
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.events) ||
      !Array.isArray(parsed.quickNotes)
    ) {
      throw new Error(
        'Estructura de respaldo inválida: debe incluir los arreglos "events" y "quickNotes".'
      );
    }

    const currentUserId = get().userId;
    const incomingEvents: AsunaEvent[] = parsed.events
      .filter((e) => e && typeof e.id === 'string' && typeof e.title === 'string')
      .map((e) => ({
        ...e,
        userId: currentUserId,
        boxes: Array.isArray(e.boxes) ? e.boxes : [],
        updatedAt: Date.now(),
      }));

    const incomingNotes: QuickNote[] = parsed.quickNotes
      .filter((n) => n && typeof n.id === 'string' && typeof n.title === 'string')
      .map((n) => ({
        ...n,
        userId: currentUserId,
        text: typeof n.text === 'string' ? n.text : '',
        updatedAt: Date.now(),
      }));

    let nextEvents: AsunaEvent[];
    let nextNotes: QuickNote[];

    if (mode === 'replace') {
      nextEvents = incomingEvents;
      nextNotes = incomingNotes;
    } else {
      const eventMap = new Map<string, AsunaEvent>(
        get().entries.map((e) => [e.id, e])
      );
      incomingEvents.forEach((e) => eventMap.set(e.id, e));
      nextEvents = Array.from(eventMap.values());

      const noteMap = new Map<string, QuickNote>(
        get().notes.map((n) => [n.id, n])
      );
      incomingNotes.forEach((n) => noteMap.set(n.id, n));
      nextNotes = Array.from(noteMap.values());
    }

    set({ entries: nextEvents, notes: nextNotes });
    try {
      localStorage.setItem(STORAGE_EVENTS_KEY, JSON.stringify(nextEvents));
      localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(nextNotes));
    } catch {}

    if (isFirebaseConfigured && db && auth?.currentUser) {
      try {
        const uid = auth.currentUser.uid;
        const batch = writeBatch(db);
        if (mode === 'replace') {
          get().entries.forEach((oldE) => {
            if (!nextEvents.some((ne) => ne.id === oldE.id)) {
              batch.delete(doc(db!, 'users', uid, 'events', oldE.id));
            }
          });
          get().notes.forEach((oldN) => {
            if (!nextNotes.some((nn) => nn.id === oldN.id)) {
              batch.delete(doc(db!, 'users', uid, 'quickNotes', oldN.id));
            }
          });
        }
        nextEvents.forEach((ev) => {
          batch.set(doc(db!, 'users', uid, 'events', ev.id), ev, { merge: true });
        });
        nextNotes.forEach((nt) => {
          batch.set(doc(db!, 'users', uid, 'quickNotes', nt.id), nt, { merge: true });
        });
        await batch.commit();
      } catch (err) {
        console.warn('[Firestore Backup] Respaldo aplicado en caché local:', err);
      }
    }

    return {
      eventsCount: incomingEvents.length,
      notesCount: incomingNotes.length,
    };
  },
}));
