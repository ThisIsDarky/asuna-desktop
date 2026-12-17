export type EventCategory = 'work' | 'university' | 'personal';
export type Kind = 'event' | 'task' | 'priority';
export type TagKind = 'note' | 'task' | 'priority' | 'link';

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
