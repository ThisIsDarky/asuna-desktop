import {
  app,
  BrowserWindow,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  globalShortcut,
  Notification,
  shell,
  screen,
} from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setupAutoUpdater } from './updater';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env.APP_ROOT = path.join(__dirname, '..');

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL'];
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist');
export const VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST;

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let minimizeToTray = true;
let activeGlobalShortcut = 'CommandOrControl+Shift+A';
const startHidden = process.argv.includes('--hidden');

const stickyWindows = new Map<string, BrowserWindow>();

/**
 * Genera el icono de aplicación Asuna si no se encuentra favicon.png
 */
function getAppIcon() {
  const iconPath = path.join(VITE_PUBLIC, 'favicon.png');
  const icon = nativeImage.createFromPath(iconPath);
  if (!icon.isEmpty()) {
    return icon;
  }
  // Fallback seguro en base64 (16x16 cyan dot) para evitar errores en Tray
  return nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAABMSURBVDhPYxgFo2AUkAswMjIy/icmZqCvrw8DAwMDMRpA8gC4AciG4DKA5AFwA3AagMsAmAG4DMBpAMwAXAbADMBpAMwAXAbADAAAr68RERTN51AAAAAElFTkSuQmCC'
  );
}

/**
 * Crea la ventana principal de Asuna
 */
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    backgroundColor: '#0b101b',
    icon: getAppIcon(),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!startHidden) {
      mainWindow?.show();
    }
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', { isMaximized: true });
  });

  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized-changed', { isMaximized: false });
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && minimizeToTray) {
      event.preventDefault();
      mainWindow?.hide();
      if (Notification.isSupported()) {
        new Notification({
          title: 'Asuna • Command Deck',
          body: 'Ejecutándose en segundo plano. Usa tu atajo global para abrir una Nota Rápida.',
          silent: true,
        }).show();
      }
    } else if (!minimizeToTray) {
      isQuitting = true;
    }
  });

  if (VITE_DEV_SERVER_URL) {
    void mainWindow.loadURL(VITE_DEV_SERVER_URL);
  } else {
    void mainWindow.loadFile(path.join(RENDERER_DIST, 'index.html'));
  }
}

/**
 * Crea o enfoca una ventana flotante Sticky Note (Sin bordes, Translúcida y Always-on-Top)
 */
function createOrFocusStickyWindow(
  noteId: string,
  bounds?: { x?: number; y?: number; width?: number; height?: number }
) {
  const existing = stickyWindows.get(noteId);
  if (existing && !existing.isDestroyed()) {
    existing.show();
    existing.focus();
    return existing;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenW } = primaryDisplay.workAreaSize;
  const offset = stickyWindows.size * 28;

  const stickyWin = new BrowserWindow({
    width: bounds?.width ?? 360,
    height: bounds?.height ?? 320,
    x: bounds?.x ?? Math.max(40, screenW - 400 - offset),
    y: bounds?.y ?? 80 + offset,
    minWidth: 260,
    minHeight: 200,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: false,
    hasShadow: true,
    backgroundColor: '#00000000',
    icon: getAppIcon(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: true,
    },
  });

  stickyWin.setAlwaysOnTop(true, 'floating');

  const queryHash = `#sticky?noteId=${encodeURIComponent(noteId)}`;
  if (VITE_DEV_SERVER_URL) {
    void stickyWin.loadURL(`${VITE_DEV_SERVER_URL}${queryHash}`);
  } else {
    void stickyWin.loadFile(path.join(RENDERER_DIST, 'index.html'), {
      hash: `sticky?noteId=${encodeURIComponent(noteId)}`,
    });
  }

  // Notificar cambios de coordenadas con debounce (250ms) cuando el usuario mueve o redimensiona la Sticky Note
  let boundsTimer: NodeJS.Timeout | null = null;
  const emitBoundsUpdate = () => {
    if (stickyWin.isDestroyed()) return;
    if (boundsTimer) clearTimeout(boundsTimer);
    boundsTimer = setTimeout(() => {
      if (stickyWin.isDestroyed()) return;
      const currentBounds = stickyWin.getBounds();
      mainWindow?.webContents.send('sticky:bounds-changed', {
        noteId,
        bounds: currentBounds,
      });
    }, 250);
  };

  stickyWin.on('moved', emitBoundsUpdate);
  stickyWin.on('resized', emitBoundsUpdate);

  // Ocultar y reutilizar la instancia en memoria en lugar de destruirla para re-apertura instantánea (<15ms)
  stickyWin.on('close', (event) => {
    if (!isQuitting) {
      event.preventDefault();
      stickyWin.hide();
      mainWindow?.webContents.send('sticky:closed', { noteId });
    }
  });

  stickyWin.on('closed', () => {
    if (boundsTimer) clearTimeout(boundsTimer);
    stickyWindows.delete(noteId);
    mainWindow?.webContents.send('sticky:closed', { noteId });
  });

  stickyWindows.set(noteId, stickyWin);
  return stickyWin;
}

/**
 * Configura la Bandeja del Sistema (System Tray) para ejecución en segundo plano
 */
function setupSystemTray() {
  const icon = getAppIcon().resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.setToolTip('Asuna 2.0 • Command Deck');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Abrir Centro de Mando (Asuna)',
      click: () => {
        if (!mainWindow) {
          createMainWindow();
        } else {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: 'Nueva Nota Rápida Flotante (Ctrl+Shift+A)',
      click: () => {
        mainWindow?.webContents.send('shortcut:quick-note');
        createOrFocusStickyWindow(`quick-${Date.now()}`);
      },
    },
    { type: 'separator' },
    {
      label: 'Salir de Asuna',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.isVisible() ? mainWindow.focus() : mainWindow.show();
    }
  });
}

/**
 * Registra los atajos globales del sistema (Global Shortcuts)
 */
function registerGlobalShortcuts(shortcutStr = activeGlobalShortcut) {
  try {
    globalShortcut.unregisterAll();
    activeGlobalShortcut = shortcutStr;
    globalShortcut.register(shortcutStr, () => {
      if (stickyWindows.size > 0) {
        for (const win of stickyWindows.values()) {
          if (!win.isDestroyed()) {
            win.show();
            win.focus();
          }
        }
      } else {
        mainWindow?.webContents.send('shortcut:quick-note');
        createOrFocusStickyWindow('note-1');
      }
    });
  } catch (err) {
    console.warn('[Asuna Shortcut] No se pudo registrar el atajo:', err);
  }
}

/**
 * Registra todos los canales IPC asíncronos (ipcMain.handle) sin bloquear el Main Process
 */
function registerIpcHandlers() {
  // 1. Abrir / Desacoplar una Sticky Note en ventana flotante Always-on-Top
  ipcMain.handle(
    'sticky:open',
    async (
      _event,
      payload: {
        noteId: string;
        bounds?: { x?: number; y?: number; width?: number; height?: number };
      }
    ) => {
      createOrFocusStickyWindow(payload.noteId, payload.bounds);
      return { ok: true, noteId: payload.noteId };
    }
  );

  // 2. Ocultar una Sticky Note flotante específica (reutilizable en memoria)
  ipcMain.handle('sticky:close', async (_event, payload: { noteId: string }) => {
    const win = stickyWindows.get(payload.noteId);
    if (win && !win.isDestroyed()) {
      win.hide();
    }
    mainWindow?.webContents.send('sticky:closed', { noteId: payload.noteId });
    return { ok: true };
  });

  // 3. Alternar estado Always-on-Top de una Sticky Note
  ipcMain.handle(
    'sticky:toggle-pin',
    async (_event, payload: { noteId: string; alwaysOnTop: boolean }) => {
      const win = stickyWindows.get(payload.noteId);
      if (win && !win.isDestroyed()) {
        win.setAlwaysOnTop(payload.alwaysOnTop, 'floating');
        return { ok: true, alwaysOnTop: win.isAlwaysOnTop() };
      }
      return { ok: false, alwaysOnTop: false };
    }
  );

  // 4. Sincronización instantánea entre la ventana principal y las ventanas Sticky Notes
  ipcMain.handle(
    'notes:broadcast-update',
    async (_event, payload: { noteId: string; title: string; text: string }) => {
      mainWindow?.webContents.send('notes:external-update', payload);
      for (const [, win] of stickyWindows) {
        if (!win.isDestroyed()) {
          win.webContents.send('notes:external-update', payload);
        }
      }
      return { ok: true };
    }
  );

  // 5. Disparar Notificación Nativa del Sistema Operativo (Eventos y Tags de Prioridad)
  ipcMain.handle(
    'system:notify',
    async (
      _event,
      payload: { title: string; body: string; urgency?: 'normal' | 'critical' }
    ) => {
      if (!Notification.isSupported()) {
        return { ok: false, reason: 'Notifications not supported' };
      }
      const notification = new Notification({
        title: payload.title,
        body: payload.body,
        icon: getAppIcon(),
      });
      notification.on('click', () => {
        mainWindow?.show();
        mainWindow?.focus();
      });
      notification.show();
      return { ok: true };
    }
  );

  // 6. Abrir URLs de estudio o trabajo (Tags tipo 'link') en el navegador predeterminado
  ipcMain.handle('system:open-external', async (_event, url: string) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return { ok: true };
    }
    return { ok: false, error: 'URL inválida. Debe iniciar con http:// o https://' };
  });

  // 7. Mostrar y enfocar la ventana principal desde una Sticky Note
  ipcMain.handle('window:show-main', async () => {
    mainWindow?.show();
    mainWindow?.focus();
    return { ok: true };
  });

  // 8. Controles de la Barra de Título Personalizada (Frameless Window)
  ipcMain.handle('window:minimize', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    win?.minimize();
    return { ok: true };
  });

  ipcMain.handle('window:maximize', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    if (!win) return { ok: false, isMaximized: false };
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
    return { ok: true, isMaximized: win.isMaximized() };
  });

  ipcMain.handle('window:close', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    win?.close();
    return { ok: true };
  });

  // 9. Inicio automático con Windows (Auto-launch en segundo plano con --hidden)
  ipcMain.handle('app:getAutoLaunch', async () => {
    try {
      const settings = app.getLoginItemSettings({ args: ['--hidden'] });
      return { ok: true, openAtLogin: settings.openAtLogin };
    } catch {
      return { ok: false, openAtLogin: false };
    }
  });

  ipcMain.handle(
    'app:setAutoLaunch',
    async (_event, payload: { openAtLogin: boolean }) => {
      try {
        app.setLoginItemSettings({
          openAtLogin: Boolean(payload.openAtLogin),
          args: ['--hidden'],
        });
        const updated = app.getLoginItemSettings({ args: ['--hidden'] });
        return { ok: true, openAtLogin: updated.openAtLogin };
      } catch (err) {
        return {
          ok: false,
          openAtLogin: false,
          error: err instanceof Error ? err.message : 'No se pudo configurar Auto-Launch',
        };
      }
    }
  );

  ipcMain.handle(
    'app:setSystemBehavior',
    async (
      _event,
      payload: { minimizeToTray?: boolean; globalShortcut?: string }
    ) => {
      if (typeof payload.minimizeToTray === 'boolean') {
        minimizeToTray = payload.minimizeToTray;
      }
      if (payload.globalShortcut && payload.globalShortcut !== activeGlobalShortcut) {
        registerGlobalShortcuts(payload.globalShortcut);
      }
      return {
        ok: true,
        minimizeToTray,
        globalShortcut: activeGlobalShortcut,
      };
    }
  );
}

app.whenReady().then(() => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.asuna.workspace');
  }

  registerIpcHandlers();
  createMainWindow();
  setupSystemTray();
  registerGlobalShortcuts();
  setupAutoUpdater(
    () => mainWindow,
    () => {
      isQuitting = true;
    }
  );

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    } else {
      mainWindow?.show();
    }
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
