import { memo, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { UpdaterStatusPayload } from '../../../electron/preload';
import {
  auth,
  isFirebaseConfigured,
  registerOrLinkAccount,
  signInWithEmailAndPassword,
  signOut,
} from '../../services/firebase';
import { triggerSystemNotification } from '../../services/notificationScheduler';
import { useAsunaStore } from '../../store/useAsunaStore';
import type {
  AccentColor,
  BlurIntensity,
  DefaultView,
  UiDensity,
} from '../../types/models';
import { Icon, primary, secondary, surface } from '../ui/AsunaPrimitives';
import {
  CustomInput,
  CustomSelect,
  CustomTimePicker,
  ToggleSwitch,
} from '../ui/CustomControls';

type SettingsTab =
  | 'appearance'
  | 'system'
  | 'notifications'
  | 'account'
  | 'backup';

const TABS: Array<{ id: SettingsTab; label: string; icon: string; desc: string }> = [
  {
    id: 'appearance',
    label: 'Apariencia',
    icon: 'palette',
    desc: 'Acentos, efecto cristal y densidad visual',
  },
  {
    id: 'system',
    label: 'Comportamiento y Sistema',
    icon: 'settings',
    desc: 'Inicio con Windows, bandeja y atajos',
  },
  {
    id: 'notifications',
    label: 'Notificaciones y Alertas',
    icon: 'bell',
    desc: 'Avisos nativos y horario silencioso',
  },
  {
    id: 'account',
    label: 'Cuenta y Sincronización',
    icon: 'user',
    desc: 'Firebase Cloud y sesión multi-dispositivo',
  },
  {
    id: 'backup',
    label: 'Datos y Respaldo',
    icon: 'database',
    desc: 'Exportar/Importar JSON y restablecer',
  },
];

const ACCENT_PRESETS: Array<{ value: AccentColor; name: string; hex: string }> = [
  { value: '#00d8ff', name: 'Cian Asuna', hex: '#00D8FF' },
  { value: '#9f9aff', name: 'Violeta Nebula', hex: '#9F9AFF' },
  { value: '#10b981', name: 'Esmeralda Pulso', hex: '#10B981' },
  { value: '#ff9f1c', name: 'Ámbar Solar', hex: '#FF9F1C' },
];

export const SettingsView = memo(function SettingsView({
  today,
  autoLaunch,
  onToggleAutoLaunch,
  onTriggerSplash,
}: {
  today: string;
  autoLaunch: boolean;
  onToggleAutoLaunch: (enabled: boolean) => void;
  onTriggerSplash: () => void;
}) {
  const userId = useAsunaStore((s) => s.userId);
  const userEmail = useAsunaStore((s) => s.userEmail);
  const isAnonymous = useAsunaStore((s) => s.isAnonymous);
  const syncStatus = useAsunaStore((s) => s.syncStatus);
  const preferences = useAsunaStore((s) => s.preferences);
  const updatePreferences = useAsunaStore((s) => s.updatePreferences);
  const resetPreferences = useAsunaStore((s) => s.resetPreferences);
  const exportBackupData = useAsunaStore((s) => s.exportBackupData);
  const importBackupData = useAsunaStore((s) => s.importBackupData);

  const [activeTab, setActiveTab] = useState<SettingsTab>('appearance');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [backupStatusMsg, setBackupStatusMsg] = useState<string | null>(null);
  const [authStatusMsg, setAuthStatusMsg] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [updaterState, setUpdaterState] = useState<UpdaterStatusPayload>({
    status: 'idle',
    version: '2.0.0',
    isPackaged: false,
    message: 'Sistema al día',
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!window.asunaAPI) return;
    if (window.asunaAPI.getUpdaterStatus) {
      void window.asunaAPI.getUpdaterStatus().then((st) => {
        if (st) setUpdaterState(st);
      });
    }
    if (window.asunaAPI.onUpdaterStatus) {
      return window.asunaAPI.onUpdaterStatus((payload) => {
        setUpdaterState(payload);
      });
    }
  }, []);

  const handleCheckUpdates = async () => {
    if (!window.asunaAPI?.checkForUpdates) {
      setUpdaterState((prev) => ({
        ...prev,
        status: 'not-available',
        message: 'Ejecutando en entorno web • v2.0.0 al día.',
      }));
      return;
    }
    const next = await window.asunaAPI.checkForUpdates();
    if (next) setUpdaterState(next);
  };

  const handleDownloadUpdate = async () => {
    if (!window.asunaAPI?.downloadUpdate) return;
    await window.asunaAPI.downloadUpdate();
  };

  const handleInstallUpdate = async () => {
    if (!window.asunaAPI?.installUpdate) return;
    await window.asunaAPI.installUpdate();
  };

  const handleAuthSubmit = async (
    e: FormEvent<HTMLFormElement>,
    mode: 'login' | 'register'
  ) => {
    e.preventDefault();
    if (!auth) {
      setAuthStatusMsg(
        'Configura tus claves VITE_FIREBASE_* en el archivo .env para sincronizar en la nube.'
      );
      return;
    }
    const email = emailInput.trim();
    const password = passwordInput;
    if (!email || password.length < 6) {
      setAuthStatusMsg('Ingresa un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }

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
      setPasswordInput('');
    } catch (err) {
      setAuthStatusMsg(
        err instanceof Error ? err.message : 'Error al autenticar con Firebase.'
      );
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
    setBackupStatusMsg(`Respaldo exportado correctamente: asuna-backup-${today}.json`);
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
    <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Navegación lateral de sub-pestañas de Configuración */}
      <aside className={`${surface} p-3`}>
        <div className="mb-2.5 flex items-center gap-2 px-2 pt-1">
          <span className="size-1.5 rounded-full bg-cyan shadow-[0_0_6px_#00d8ff]" />
          <span className="font-mono text-[11px] font-semibold tracking-wider text-muted">
            PANEL DE AJUSTES
          </span>
        </div>
        <nav aria-label="Secciones de configuración" className="space-y-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-cyan/40 bg-[#12283d] text-ink shadow-[inset_2px_0_0_#00d8ff]'
                    : 'border-transparent text-muted hover:bg-white/4 hover:text-ink'
                }`}
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                    active
                      ? 'border-cyan/35 bg-cyan/15 text-cyan'
                      : 'border-white/8 bg-[#0d1726] text-muted'
                  }`}
                >
                  <Icon name={tab.icon} size={15} />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold">{tab.label}</div>
                  <div className="truncate text-[11px] text-muted">{tab.desc}</div>
                </div>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Panel de contenido de la pestaña activa */}
      <section className={`${surface} p-5 sm:p-6`}>
        {activeTab === 'appearance' && (
          <div className="space-y-6">
            <div className="border-b border-white/8 pb-4">
              <h2 className="font-display text-3xl font-bold">Apariencia e Interfaz</h2>
              <p className="mt-1 text-sm text-muted">
                Personaliza el color de acento, la intensidad del cristal translúcido y las
                animaciones.
              </p>
            </div>

            <div>
              <span className="mb-2.5 block text-xs font-medium tracking-wide text-muted">
                COLOR DE ACENTO DEL SISTEMA
              </span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {ACCENT_PRESETS.map((preset) => {
                  const selected = preferences.accentColor === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        updatePreferences({ accentColor: preset.value })
                      }
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-cyan bg-[#13263b] shadow-[0_0_16px_rgba(0,216,255,0.15)]'
                          : 'border-white/8 bg-[#0e1828]/80 hover:border-white/20'
                      }`}
                    >
                      <span
                        className="size-5 shrink-0 rounded-full border border-white/20"
                        style={{
                          backgroundColor: preset.value,
                          boxShadow: `0 0 10px ${preset.value}80`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-ink">
                          {preset.name}
                        </div>
                        <div className="font-mono text-[10px] text-muted">
                          {preset.hex}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <CustomSelect<BlurIntensity>
                label="Intensidad del efecto cristal (Blur)"
                value={preferences.blurIntensity}
                onChange={(val) => updatePreferences({ blurIntensity: val })}
                options={[
                  { value: 'high', label: 'Alto (Máxima inmersión visual)' },
                  { value: 'balanced', label: 'Balanceado (Recomendado)' },
                  { value: 'performance', label: 'Rendimiento (Sin blur para PCs lentas)' },
                ]}
              />

              <CustomSelect<UiDensity>
                label="Tamaño de fuente y densidad"
                value={preferences.density}
                onChange={(val) => updatePreferences({ density: val })}
                options={[
                  { value: 'compact', label: 'Compacto (Más información en pantalla)' },
                  { value: 'normal', label: 'Normal (Estándar)' },
                  { value: 'comfortable', label: 'Amplio (Mayor legibilidad)' },
                ]}
              />
            </div>

            <div className="space-y-3">
              <ToggleSwitch
                label="Animar transiciones entre pantallas"
                description="Desliza suavemente las vistas con aceleración por GPU (transform / opacity)."
                checked={preferences.animateTransitions}
                onChange={(val) => updatePreferences({ animateTransitions: val })}
              />
              <ToggleSwitch
                label="Mostrar reloj en la cabecera"
                description="Muestra la hora actual en tiempo real junto al progreso de tareas."
                checked={preferences.showClock}
                onChange={(val) => updatePreferences({ showClock: val })}
              />
            </div>
          </div>
        )}

        {activeTab === 'system' && (
          <div className="space-y-6">
            <div className="border-b border-white/8 pb-4">
              <h2 className="font-display text-3xl font-bold">
                Comportamiento y Sistema
              </h2>
              <p className="mt-1 text-sm text-muted">
                Controla cómo se ejecuta Asuna en segundo plano y los atajos globales de
                escritorio.
              </p>
            </div>

            <div className="space-y-3">
              <ToggleSwitch
                label="Iniciar automáticamente con Windows"
                description="Arranca Asuna en segundo plano (--hidden) directamente en la Bandeja del Sistema."
                checked={autoLaunch}
                onChange={onToggleAutoLaunch}
              />
              <ToggleSwitch
                label="Minimizar a la bandeja del sistema al cerrar"
                description="Al pulsar el botón X, mantiene Asuna activa en el System Tray para alertas y notas rápidas."
                checked={preferences.minimizeToTray}
                onChange={(val) => updatePreferences({ minimizeToTray: val })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <CustomSelect<string>
                label="Atajo global para Notas Rápidas (Sticky Note)"
                value={preferences.globalShortcut}
                onChange={(val) => updatePreferences({ globalShortcut: val })}
                options={[
                  {
                    value: 'CommandOrControl+Shift+A',
                    label: 'Ctrl + Shift + A (Predeterminado)',
                  },
                  {
                    value: 'CommandOrControl+Shift+N',
                    label: 'Ctrl + Shift + N',
                  },
                  {
                    value: 'Alt+Shift+A',
                    label: 'Alt + Shift + A',
                  },
                  {
                    value: 'CommandOrControl+Alt+N',
                    label: 'Ctrl + Alt + N',
                  },
                ]}
              />

              <CustomSelect<DefaultView>
                label="Vista inicial al abrir Asuna"
                value={preferences.defaultView}
                onChange={(val) => updatePreferences({ defaultView: val })}
                options={[
                  { value: 'Calendario', label: 'Calendario (Centro de mando)' },
                  { value: 'Eventos', label: 'Eventos y Lienzos' },
                  { value: 'Notas rápidas', label: 'Notas rápidas' },
                  { value: 'Alertas', label: 'Prioridades y Alertas' },
                ]}
              />
            </div>

            {/* Sección de Actualizaciones Automáticas (electron-updater) */}
            <div className="space-y-4 rounded-xl border border-white/8 bg-[#0e192b]/90 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="size-2 rounded-full bg-cyan shadow-[0_0_8px_#00d8ff]" />
                    <h3 className="font-display text-xl font-bold text-ink">
                      Actualizaciones de Asuna
                    </h3>
                    <span className="rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 font-mono text-xs text-cyan">
                      v{updaterState.version}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {updaterState.message || 'Comprobación automática con GitHub Releases.'}
                  </p>
                </div>

                <span
                  className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium ${
                    updaterState.status === 'available' ||
                    updaterState.status === 'downloaded'
                      ? 'border-amber/45 bg-amber/15 text-[#ffd090]'
                      : updaterState.status === 'error'
                      ? 'border-[#ff6b81]/45 bg-[#ff6b81]/15 text-[#ff6b81]'
                      : 'border-white/10 bg-[#0b1320] text-cyan'
                  }`}
                >
                  {updaterState.status === 'checking'
                    ? 'Buscando…'
                    : updaterState.status === 'available'
                    ? `Nueva v${updaterState.availableVersion}`
                    : updaterState.status === 'downloading'
                    ? `Descargando ${updaterState.progressPercent ?? 0}%`
                    : updaterState.status === 'downloaded'
                    ? 'Lista para instalar'
                    : updaterState.status === 'error'
                    ? 'Error'
                    : 'Al día'}
                </span>
              </div>

              {updaterState.status === 'downloading' && (
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#09121e]">
                  <div
                    className="h-full w-full origin-left bg-cyan shadow-[0_0_12px_#00d8ff] transition-transform duration-200 ease-out"
                    style={{
                      transform: `scaleX(${(updaterState.progressPercent ?? 0) / 100})`,
                    }}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={
                    updaterState.status === 'checking' ||
                    updaterState.status === 'downloading'
                  }
                  onClick={() => void handleCheckUpdates()}
                  className={`${secondary} disabled:opacity-50`}
                >
                  <Icon name="cloud" size={16} /> Buscar actualizaciones
                </button>

                {updaterState.status === 'available' && (
                  <button
                    type="button"
                    onClick={() => void handleDownloadUpdate()}
                    className={primary}
                  >
                    <Icon name="download" size={16} /> Descargar ahora (v
                    {updaterState.availableVersion})
                  </button>
                )}

                {updaterState.status === 'downloaded' && (
                  <button
                    type="button"
                    onClick={() => void handleInstallUpdate()}
                    className={primary}
                  >
                    <Icon name="activity" size={16} /> Reiniciar e instalar
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-6">
            <div className="border-b border-white/8 pb-4">
              <h2 className="font-display text-3xl font-bold">
                Notificaciones y Alertas
              </h2>
              <p className="mt-1 text-sm text-muted">
                Configura los avisos nativos del sistema operativo y el horario de silencio.
              </p>
            </div>

            <div className="space-y-3">
              <ToggleSwitch
                label="Activar notificaciones nativas del sistema"
                description="Envía avisos de Windows/macOS para eventos programados y tarjetas de prioridad."
                checked={preferences.notificationsEnabled}
                onChange={(val) => updatePreferences({ notificationsEnabled: val })}
              />

              <ToggleSwitch
                label="Modo silencio por horario (No molestar)"
                description="Pausa las notificaciones automáticas durante tus horas de descanso o concentración."
                checked={preferences.quietHoursEnabled}
                onChange={(val) => updatePreferences({ quietHoursEnabled: val })}
              />
            </div>

            {preferences.quietHoursEnabled && (
              <div className="grid grid-cols-2 gap-4 rounded-xl border border-white/8 bg-[#0c1626]/90 p-4">
                <CustomTimePicker
                  label="Inicio de horario silencioso"
                  value={preferences.quietHoursStart}
                  onChange={(val) => updatePreferences({ quietHoursStart: val })}
                />
                <CustomTimePicker
                  label="Fin de horario silencioso"
                  value={preferences.quietHoursEnd}
                  onChange={(val) => updatePreferences({ quietHoursEnd: val })}
                />
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                className={secondary}
                onClick={() =>
                  void triggerSystemNotification(
                    'Asuna • Command Deck',
                    'Las notificaciones nativas de escritorio están funcionando correctamente.',
                    'normal'
                  )
                }
              >
                <Icon name="bell" size={16} /> Enviar notificación de prueba
              </button>
            </div>
          </div>
        )}

        {activeTab === 'account' && (
          <div className="space-y-6">
            <div className="border-b border-white/8 pb-4">
              <h2 className="font-display text-3xl font-bold">
                Cuenta y Sincronización Cloud
              </h2>
              <p className="mt-1 text-sm text-muted">
                Sincroniza tus eventos, lienzos y notas en tiempo real con Firebase
                Firestore.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/8 bg-[#0e192b]/90 p-4">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl border border-cyan/25 bg-cyan/10 text-cyan">
                  <Icon name="cloud" size={19} />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {isFirebaseConfigured
                        ? isAnonymous
                          ? 'Sesión Anónima Activa'
                          : `Conectado como ${userEmail}`
                        : 'Modo Local Offline-First'}
                    </span>
                    <span className="rounded border border-cyan/30 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] text-cyan">
                      {syncStatus === 'synced'
                        ? 'ONLINE'
                        : syncStatus === 'offline-cache'
                        ? 'CACHÉ INDEXEDDB'
                        : 'LOCAL'}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    ID: {userId.slice(0, 14)}
                    {isAnonymous && isFirebaseConfigured
                      ? ' • Crea una cuenta abajo para vincular tus datos actuales sin perderlos.'
                      : ''}
                  </p>
                </div>
              </div>

              {userEmail && !isAnonymous && (
                <button
                  type="button"
                  className={secondary}
                  onClick={() => auth && void signOut(auth)}
                >
                  Cerrar sesión
                </button>
              )}
            </div>

            {(!userEmail || isAnonymous) && (
              <form
                onSubmit={(e) => void handleAuthSubmit(e, 'login')}
                className="space-y-4 rounded-xl border border-white/8 bg-[#0d1626]/70 p-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <CustomInput
                    label="Correo electrónico"
                    name="email"
                    type="email"
                    required
                    clearable
                    icon="user"
                    value={emailInput}
                    onChange={setEmailInput}
                    placeholder="usuario@asuna.app"
                  />
                  <CustomInput
                    label="Contraseña"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    icon="shield"
                    value={passwordInput}
                    onChange={setPasswordInput}
                    placeholder="Mínimo 6 caracteres"
                  />
                </div>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button type="submit" className={primary}>
                    Iniciar sesión
                  </button>
                  <button
                    type="button"
                    className={secondary}
                    onClick={(e) =>
                      void handleAuthSubmit(
                        e as unknown as FormEvent<HTMLFormElement>,
                        'register'
                      )
                    }
                  >
                    {isAnonymous && isFirebaseConfigured
                      ? 'Vincular cuenta actual (Sin perder datos)'
                      : 'Crear cuenta nueva'}
                  </button>
                </div>
              </form>
            )}

            {authStatusMsg && (
              <p className="rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-2.5 text-xs text-cyan">
                {authStatusMsg}
              </p>
            )}
          </div>
        )}

        {activeTab === 'backup' && (
          <div className="space-y-6">
            <div className="border-b border-white/8 pb-4">
              <h2 className="font-display text-3xl font-bold">
                Datos, Respaldo y Restablecimiento
              </h2>
              <p className="mt-1 text-sm text-muted">
                Exporta copias de seguridad completas en formato JSON o restaura tus
                preferencias.
              </p>
            </div>

            <div className="grid gap-4 rounded-xl border border-white/8 bg-[#0e192b]/90 p-4 sm:grid-cols-2">
              <div className=" flex flex-col justify-between space-y-3">
                <div>
                  <h3 className="font-display text-xl font-bold text-ink">
                    Exportar respaldo (.json)
                  </h3>
                  <p className="mt-1 text-xs text-muted">
                    Descarga un archivo con todos tus eventos, cajas de lienzo, tarjetas,
                    notas rápidas y preferencias actuales.
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    className={primary}
                    onClick={handleExportBackup}
                  >
                    <Icon name="download" size={16} /> Descargar asuna-backup-{today}.json
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between space-y-3 border-t border-white/8 pt-4 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0">
                <div className="space-y-2.5">
                  <h3 className="font-display text-xl font-bold text-ink">
                    Importar respaldo (.json)
                  </h3>
                  <CustomSelect<'merge' | 'replace'>
                    label="Modo al importar"
                    value={importMode}
                    onChange={setImportMode}
                    options={[
                      { value: 'merge', label: 'Combinar con mis datos actuales' },
                      { value: 'replace', label: 'Reemplazar todos los datos actuales' },
                    ]}
                  />
                </div>
                <div>
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Icon name="upload" size={16} /> Seleccionar archivo .json
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => void handleImportFile(e)}
                  />
                </div>
              </div>
            </div>

            {backupStatusMsg && (
              <p className="rounded-xl border border-cyan/30 bg-cyan/10 px-4 py-2.5 text-xs text-cyan">
                {backupStatusMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#0d1626]/70 p-4">
              <div>
                <div className="text-sm font-semibold text-ink">
                  Opciones del sistema
                </div>
                <p className="text-xs text-muted">
                  Vuelve a los valores predeterminados de apariencia o visualiza la
                  animación de bienvenida.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={secondary}
                  onClick={onTriggerSplash}
                >
                  <Icon name="activity" size={15} /> Ver pantalla de inicio
                </button>
                <button
                  type="button"
                  className={`${secondary} hover:border-amber/60 hover:text-amber`}
                  onClick={() => {
                    resetPreferences();
                    setBackupStatusMsg(
                      'Preferencias restablecidas a los valores predeterminados.'
                    );
                  }}
                >
                  Restablecer preferencias
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
});
