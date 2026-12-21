# ASUNA 2.0 • COMMAND DECK

Aplicación de escritorio de organización personal (**Trabajo + Universidad + Personal**) con estética **Dark Glassmorphism**, ejecución en segundo plano (**System Tray**), ventanas flotantes **Sticky Notes Always-on-Top** y arquitectura **Offline-First con Firebase v10+ (Firestore + Auth)**.

## Características de Arquitectura

- **Electron Seguro y Rápido:** `contextIsolation: true`, `nodeIntegration: false`, comunicación asíncrona mediante `contextBridge` (`ipcRenderer.invoke` / `ipcMain.handle`) sin bloquear el hilo principal.
- **Offline-First + Cloud Sync:** Configurado con Firebase v10+ (`initializeFirestore` + `persistentLocalCache` + `persistentMultipleTabManager`) y Zustand. Toda escritura es instantánea localmente y se sincroniza en segundo plano con Firestore.
- **Modo Segundo Plano y Sticky Notes:**
  - Al cerrar la ventana principal, Asuna permanece activa en la **Bandeja del Sistema (Tray)**.
  - Atajo global configurable (**`Ctrl+Shift+A`** por defecto) para invocar una ventana secundaria sin bordes, translúcida y *Always-on-Top* para notas rápidas fijadas en pantalla.
- **Lienzo Interactivo (Canvas) por Evento:**
  - Cajas arrastrables en coordenadas `(x, y)` aceleradas por GPU (`translate3d`) y persistidas en Firestore.
  - Tarjetas / Tags arrastrables entre cajas de 4 tipos: `note` (idea), `task` (con checkbox), `priority` (color ámbar + hora de alerta nativa) y `link` (abre URLs externas con `shell.openExternal`).

## Desarrollo e Instalación

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Configurar credenciales de Firebase
cp .env.example .env

# 3. Iniciar en modo desarrollo (Vite + Electron)
npm run dev

# 4. Compilar para producción
npm run build:vite
```
