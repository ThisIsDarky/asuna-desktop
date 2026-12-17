import type { AsunaEvent } from '../types/models';
import { dateKey } from '../components/ui/CardinalPrimitives';

const notifiedIds = new Set<string>();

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
 * Verifica cada minuto si algún Evento o Tag de Prioridad coincide con la hora actual
 */
export function checkDueNotifications(entries: AsunaEvent[], now: Date) {
  const today = dateKey(now);
  const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  for (const entry of entries) {
    if (entry.date !== today) continue;

    // 1. Alerta de Evento del día
    const eventTriggerTime = entry.reminderAt || entry.time;
    const eventKey = `event-${entry.id}-${today}-${eventTriggerTime}`;
    if (
      eventTriggerTime === currentHHMM &&
      !notifiedIds.has(eventKey)
    ) {
      notifiedIds.add(eventKey);
      void triggerSystemNotification(
        `Asuna // ${entry.kind === 'priority' ? 'PRIORIDAD' : 'Evento'}: ${entry.title}`,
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
              `Alerta de Prioridad // ${entry.title}`,
              `${item.text} (Caja: ${box.title})`,
              'critical'
            );
          }
        }
      }
    }
  }
}
