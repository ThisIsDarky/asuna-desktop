import type {
  StickyBounds,
  NoteUpdatePayload,
  UpdaterStatusPayload,
} from '../../electron/preload';

export interface AsunaElectronAPI {
  isElectron: boolean;
  openStickyNote: (
    noteId: string,
    bounds?: StickyBounds
  ) => Promise<{ ok: boolean; noteId: string }>;
  closeStickyNote: (noteId: string) => Promise<{ ok: boolean }>;
  toggleStickyAlwaysOnTop: (
    noteId: string,
    alwaysOnTop: boolean
  ) => Promise<{ ok: boolean; alwaysOnTop: boolean }>;
  broadcastNoteUpdate: (payload: NoteUpdatePayload) => Promise<{ ok: boolean }>;
  onExternalNoteUpdate: (callback: (payload: NoteUpdatePayload) => void) => () => void;
  onStickyClosed: (callback: (payload: { noteId: string }) => void) => () => void;
  onStickyBoundsChanged: (
    callback: (payload: { noteId: string; bounds: Required<StickyBounds> }) => void
  ) => () => void;
  onGlobalQuickNoteShortcut: (callback: () => void) => () => void;
  sendNotification: (payload: {
    title: string;
    body: string;
    urgency?: 'normal' | 'critical';
  }) => Promise<{ ok: boolean; reason?: string }>;
  openExternalUrl: (url: string) => Promise<{ ok: boolean; error?: string }>;
  showMainWindow: () => Promise<{ ok: boolean }>;
  minimizeWindow: () => Promise<{ ok: boolean }>;
  maximizeWindow: () => Promise<{ ok: boolean; isMaximized: boolean }>;
  closeWindow: () => Promise<{ ok: boolean }>;
  onMaximizeChange: (
    callback: (payload: { isMaximized: boolean }) => void
  ) => () => void;
  getAutoLaunch: () => Promise<{ ok: boolean; openAtLogin: boolean }>;
  setAutoLaunch: (
    openAtLogin: boolean
  ) => Promise<{ ok: boolean; openAtLogin: boolean; error?: string }>;
  setSystemBehavior: (payload: {
    minimizeToTray?: boolean;
    globalShortcut?: string;
  }) => Promise<{
    ok: boolean;
    minimizeToTray: boolean;
    globalShortcut: string;
  }>;
  getAppVersion: () => Promise<string>;
  getUpdaterStatus: () => Promise<UpdaterStatusPayload>;
  checkForUpdates: () => Promise<UpdaterStatusPayload>;
  downloadUpdate: () => Promise<{ ok: boolean; state: UpdaterStatusPayload }>;
  installUpdate: () => Promise<{ ok: boolean }>;
  onUpdaterStatus: (
    callback: (payload: UpdaterStatusPayload) => void
  ) => () => void;
}

declare global {
  interface Window {
    asunaAPI?: AsunaElectronAPI;
  }
}
