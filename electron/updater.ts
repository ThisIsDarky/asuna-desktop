import { app, ipcMain, type BrowserWindow } from 'electron';
import electronUpdater from 'electron-updater';

const { autoUpdater } = electronUpdater;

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

let currentState: UpdaterStatusPayload = {
  status: 'idle',
  version: app.getVersion(),
  isPackaged: app.isPackaged,
  message: 'Sistema al día',
};

/**
 * Configura electron-updater con comprobación silenciosa al arrancar y cada 6 horas,
 * exponiendo los canales IPC seguros para el frontend.
 */
export function setupAutoUpdater(
  getMainWindow: () => BrowserWindow | null,
  onBeforeQuitAndInstall: () => void
) {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  const emitStatus = (patch: Partial<UpdaterStatusPayload>) => {
    currentState = {
      ...currentState,
      ...patch,
      version: app.getVersion(),
      isPackaged: app.isPackaged,
    };
    const win = getMainWindow();
    if (win && !win.isDestroyed()) {
      win.webContents.send('updater:status', currentState);
    }
  };

  // Eventos nativos de electron-updater
  autoUpdater.on('checking-for-update', () => {
    emitStatus({
      status: 'checking',
      message: 'Buscando nuevas actualizaciones en GitHub Releases…',
    });
  });

  autoUpdater.on('update-available', (info) => {
    emitStatus({
      status: 'available',
      availableVersion: info.version,
      releaseNotes:
        typeof info.releaseNotes === 'string' ? info.releaseNotes : undefined,
      progressPercent: 0,
      message: `Nueva versión v${info.version} disponible para descargar.`,
    });
  });

  autoUpdater.on('update-not-available', () => {
    emitStatus({
      status: 'not-available',
      message: `Tu versión (v${app.getVersion()}) está al día.`,
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    const pct = Math.round(progress.percent);
    emitStatus({
      status: 'downloading',
      progressPercent: pct,
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total,
      message: `Descargando actualización… ${pct}%`,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    emitStatus({
      status: 'downloaded',
      availableVersion: info.version,
      progressPercent: 100,
      message: `Actualización v${info.version} lista para instalar.`,
    });
  });

  autoUpdater.on('error', (err) => {
    emitStatus({
      status: 'error',
      message: err?.message || 'No se pudo comprobar o descargar la actualización.',
    });
  });

  // Función interna de búsqueda segura (solo consulta GitHub si app.isPackaged === true)
  const checkForUpdatesSafe = async (): Promise<UpdaterStatusPayload> => {
    if (!app.isPackaged) {
      emitStatus({
        status: 'not-available',
        message: `Modo desarrollo (v${app.getVersion()}) • El actualizador automático se activa en la versión instalada (.exe).`,
      });
      return currentState;
    }
    try {
      await autoUpdater.checkForUpdates();
    } catch (err) {
      emitStatus({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Error de red al buscar actualizaciones.',
      });
    }
    return currentState;
  };

  // Canales IPC asíncronos
  ipcMain.handle('app:getVersion', async () => {
    return app.getVersion();
  });

  ipcMain.handle('updater:getStatus', async () => {
    return currentState;
  });

  ipcMain.handle('updater:check', async () => {
    return checkForUpdatesSafe();
  });

  ipcMain.handle('updater:download', async () => {
    if (!app.isPackaged) {
      emitStatus({
        status: 'not-available',
        message: 'La descarga de actualizaciones solo está disponible en la app empaquetada.',
      });
      return { ok: false, state: currentState };
    }
    try {
      emitStatus({
        status: 'downloading',
        progressPercent: 0,
        message: 'Iniciando descarga de la actualización…',
      });
      await autoUpdater.downloadUpdate();
      return { ok: true, state: currentState };
    } catch (err) {
      emitStatus({
        status: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Error al descargar la actualización.',
      });
      return { ok: false, state: currentState };
    }
  });

  ipcMain.handle('updater:install', async () => {
    if (!app.isPackaged) {
      return { ok: false };
    }
    onBeforeQuitAndInstall();
    setImmediate(() => {
      autoUpdater.quitAndInstall(false, true);
    });
    return { ok: true };
  });

  // Revisión silenciosa al arrancar (10s después para no frenar el inicio) y luego cada 6 horas
  if (app.isPackaged) {
    setTimeout(() => {
      void checkForUpdatesSafe();
    }, 10_000);

    setInterval(
      () => {
        void checkForUpdatesSafe();
      },
      6 * 60 * 60 * 1000
    );
  }
}
