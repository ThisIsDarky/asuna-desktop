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
};

contextBridge.exposeInMainWorld('asunaAPI', asunaAPI);
