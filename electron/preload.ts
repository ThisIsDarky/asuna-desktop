import { contextBridge, ipcRenderer } from 'electron';

export interface StickyBounds {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export interface NoteUpdatePayload {
  noteId: string;
  title: string;
  text: string;
}

export type UpdaterStatusState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error';

export interface UpdaterStatusPayload {
  status: UpdaterStatusState;
  version: string;
  availableVersion?: string;
  releaseNotes?: string;
  progressPercent?: number;
  bytesPerSecond?: number;
  transferred?: number;
  total?: number;
  message?: string;
  isPackaged: boolean;
}

/**
 * Puente seguro (contextIsolation: true, nodeIntegration: false)
 * Expone únicamente métodos asíncronos basados en ipcRenderer.invoke
 */
const asunaAPI = {
  isElectron: true,

  // Sticky Notes (Ventanas secundarias sin bordes Always-on-Top)
  openStickyNote: (noteId: string, bounds?: StickyBounds) =>
    ipcRenderer.invoke('sticky:open', { noteId, bounds }),

  closeStickyNote: (noteId: string) =>
    ipcRenderer.invoke('sticky:close', { noteId }),

  toggleStickyAlwaysOnTop: (noteId: string, alwaysOnTop: boolean) =>
    ipcRenderer.invoke('sticky:toggle-pin', { noteId, alwaysOnTop }),

  broadcastNoteUpdate: (payload: NoteUpdatePayload) =>
    ipcRenderer.invoke('notes:broadcast-update', payload),

  // Listeners de eventos desde el proceso principal hacia React
  onExternalNoteUpdate: (callback: (payload: NoteUpdatePayload) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: NoteUpdatePayload) =>
      callback(payload);
    ipcRenderer.on('notes:external-update', listener);
    return () => {
      ipcRenderer.removeListener('notes:external-update', listener);
    };
  },

  onStickyClosed: (callback: (payload: { noteId: string }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: { noteId: string }) =>
      callback(payload);
    ipcRenderer.on('sticky:closed', listener);
    return () => {
      ipcRenderer.removeListener('sticky:closed', listener);
    };
  },

  onStickyBoundsChanged: (
    callback: (payload: { noteId: string; bounds: Required<StickyBounds> }) => void
  ) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: { noteId: string; bounds: Required<StickyBounds> }
    ) => callback(payload);
    ipcRenderer.on('sticky:bounds-changed', listener);
    return () => {
      ipcRenderer.removeListener('sticky:bounds-changed', listener);
    };
  },

  onGlobalQuickNoteShortcut: (callback: () => void) => {
    const listener = () => callback();
    ipcRenderer.on('shortcut:quick-note', listener);
    return () => {
      ipcRenderer.removeListener('shortcut:quick-note', listener);
    };
  },

  // Notificaciones Nativas del Sistema y Enlaces Externos
  sendNotification: (payload: {
    title: string;
    body: string;
    urgency?: 'normal' | 'critical';
  }) => ipcRenderer.invoke('system:notify', payload),

  openExternalUrl: (url: string) => ipcRenderer.invoke('system:open-external', url),

  showMainWindow: () => ipcRenderer.invoke('window:show-main'),

  // Controles de la Barra de Título Frameless
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),

  maximizeWindow: () => ipcRenderer.invoke('window:maximize'),

  closeWindow: () => ipcRenderer.invoke('window:close'),

  onMaximizeChange: (callback: (payload: { isMaximized: boolean }) => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: { isMaximized: boolean }
    ) => callback(payload);
    ipcRenderer.on('window:maximized-changed', listener);
    return () => {
      ipcRenderer.removeListener('window:maximized-changed', listener);
    };
  },

  // Inicio automático con el sistema operativo (Auto-launch)
  getAutoLaunch: () => ipcRenderer.invoke('app:getAutoLaunch'),

  setAutoLaunch: (openAtLogin: boolean) =>
    ipcRenderer.invoke('app:setAutoLaunch', { openAtLogin }),

  setSystemBehavior: (payload: {
    minimizeToTray?: boolean;
    globalShortcut?: string;
  }) => ipcRenderer.invoke('app:setSystemBehavior', payload),

  // Actualizaciones Automáticas (electron-updater)
  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),

  getUpdaterStatus: () => ipcRenderer.invoke('updater:getStatus'),

  checkForUpdates: () => ipcRenderer.invoke('updater:check'),

  downloadUpdate: () => ipcRenderer.invoke('updater:download'),

  installUpdate: () => ipcRenderer.invoke('updater:install'),

  onUpdaterStatus: (callback: (payload: UpdaterStatusPayload) => void) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: UpdaterStatusPayload
    ) => callback(payload);
    ipcRenderer.on('updater:status', listener);
    return () => {
      ipcRenderer.removeListener('updater:status', listener);
    };
  },
};

contextBridge.exposeInMainWorld('asunaAPI', asunaAPI);
