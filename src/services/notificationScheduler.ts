import type { AsunaEvent, UserPreferences } from '../types/models';
import { dateKey } from '../components/ui/AsunaPrimitives';

const notifiedIds = new Set<string>();

function isWithinQuietHours(currentHHMM: string, prefs?: UserPreferences): boolean {
  if (!prefs?.quietHoursEnabled) return false;
  const start = prefs.quietHoursStart || '22:00';
  const end = prefs.quietHoursEnd || '07:00';
  if (start <= end) {
    return currentHHMM >= start && currentHHMM < end;
  }
  // Rango nocturno que cruza medianoche (ej. 22:00 a 07:00)
  return currentHHMM >= start || currentHHMM < end;
}

/**
 * Envía una notificación nativa del sistema operativo a través de Electron IPC
 * o usando la Notification API estándar si se ejecuta en navegador.
 */
export async function triggerSystemNotification(
  title: string,
  body: string,
  urgency: 'normal' | 'critical' = 'normal'
) {
  if (window.asunaAPI) {
    await window.asunaAPI.sendNotification({ title, body, urgency });
    return;
  }
  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        new Notification(title, { body });
      }
    }
  }
}

/**
 * Verifica si algún Evento o Tag de Prioridad coincide con la hora actual
 */
export function checkDueNotifications(
  entries: AsunaEvent[],
  now: Date,
  preferences?: UserPreferences
) {
  if (preferences && !preferences.notificationsEnabled) return;

  const today = dateKey(now);
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  if (isWithinQuietHours(currentHHMM, preferences)) return;

  for (const entry of entries) {
    if (entry.date !== today) continue;

    // 1. Alerta de Evento del día
    const eventTriggerTime = entry.reminderAt || entry.time;
    const eventKey = `event-${entry.id}-${today}-${eventTriggerTime}`;
    if (eventTriggerTime === currentHHMM && !notifiedIds.has(eventKey)) {
      notifiedIds.add(eventKey);
      void triggerSystemNotification(
        `Asuna • ${entry.kind === 'priority' ? 'Prioridad' : 'Evento'}: ${entry.title}`,
        entry.description || `Programado para hoy a las ${entry.time}`,
        entry.kind === 'priority' ? 'critical' : 'normal'
      );
    }

    // 2. Alertas de Tags de Prioridad dentro del lienzo del evento
    for (const box of entry.boxes) {
      for (const item of box.items) {
        if (item.kind === 'priority' && item.alertAt === currentHHMM) {
          const tagKey = `tag-${item.id}-${today}-${item.alertAt}`;
          if (!notifiedIds.has(tagKey)) {
            notifiedIds.add(tagKey);
            void triggerSystemNotification(
              `Asuna • Alerta en ${entry.title}`,
              `${item.text} (Caja: ${box.title})`,
              'critical'
            );
          }
        }
      }
    }
  }
}
