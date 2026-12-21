export type EventCategory = 'work' | 'university' | 'personal';
export type Kind = 'event' | 'task' | 'priority';
export type TagKind = 'note' | 'task' | 'priority' | 'link';
export type AccentColor = '#00d8ff' | '#9f9aff' | '#10b981' | '#ff9f1c';
export type BlurIntensity = 'high' | 'balanced' | 'performance';
export type UiDensity = 'compact' | 'normal' | 'comfortable';
export type DefaultView = 'Calendario' | 'Eventos' | 'Notas rápidas' | 'Alertas';

export interface UserPreferences {
  // Apariencia
  accentColor: AccentColor;
  blurIntensity: BlurIntensity;
  density: UiDensity;
  animateTransitions: boolean;
  showClock: boolean;
  // Comportamiento y Sistema
  minimizeToTray: boolean;
  globalShortcut: string;
  defaultView: DefaultView;
  // Notificaciones y Alertas
  notificationsEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
}

export interface CanvasTag {
  id: string;
  userId: string;
  eventId: string;
  boxId: string;
  kind: TagKind;
  text: string;
  order: number;
  done?: boolean;          // Para kind === 'task'
  alertAt?: string | null; // ISO Date/Time o HH:mm para kind === 'priority'
  alertNotified?: boolean;
  url?: string;            // Para kind === 'link'
   updatedAt: number;
}

export interface CanvasBox {
  id: string;
  userId: string;
  eventId: string;
  title: string;
  x: number;
  y: number;
  order: number;
  items: CanvasTag[];
  updatedAt: number;
}

export interface AsunaEvent {
  id: string;
  userId: string;
  title: string;
  date: string;            // "YYYY-MM-DD"
  time: string;            // "HH:mm"
  kind: Kind;              // 'event' | 'task' | 'priority'
  category: EventCategory; // 'work' | 'university' | 'personal'
  description: string;
  reminderAt?: string | null;
  reminderNotified?: boolean;
  boxes: CanvasBox[];
  updatedAt: number;
}

export interface QuickNote {
  id: string;
  userId: string;
  title: string;
  text: string;
  isPinnedInApp?: boolean;
  isDetachedWindow?: boolean;
  windowBounds?: {
    x?: number;
    y?: number;
    width: number;
    height: number;
  };
  updatedAt: number;
}
