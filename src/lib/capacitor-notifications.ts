/**
 * Capacitor Notification Service for Syntra
 *
 * Replaces browser Web Notifications with Capacitor Local Notifications
 * for native Android push notification support.
 * Works both in Capacitor native context and falls back to browser in web.
 */

import type { OfflineReminder, OfflineTask } from '@/lib/offline-db';

/* ─── Platform Detection ─── */

export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  return !!(window as any).Capacitor?.isNativePlatform?.();
}

export function isCapacitorAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  return (window as any).Capacitor?.getPlatform?.() === 'android';
}

/* ─── Lazy-loaded Capacitor Plugins ─── */

async function getLocalNotifications() {
  if (!isCapacitorNative()) return null;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  return LocalNotifications;
}

async function getPushNotifications() {
  if (!isCapacitorNative()) return null;
  const { PushNotifications } = await import('@capacitor/push-notifications');
  return PushNotifications;
}

async function getHaptics() {
  if (!isCapacitorNative()) return null;
  const { Haptics } = await import('@capacitor/haptics');
  return Haptics;
}

/* ─── Permission Helpers ─── */

export type NotificationPermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported';

export async function isNotificationSupported(): Promise<boolean> {
  if (isCapacitorNative()) return true;
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function isNotificationGranted(): Promise<boolean> {
  if (isCapacitorNative()) {
    const LocalNotifications = await getLocalNotifications();
    if (!LocalNotifications) return false;
    try {
      const result = await LocalNotifications.checkPermissions();
      return result.display === 'granted';
    } catch {
      return false;
    }
  }
  // Browser fallback
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  return Notification.permission === 'granted';
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
  // Capacitor native path
  if (isCapacitorNative()) {
    const LocalNotifications = await getLocalNotifications();
    if (!LocalNotifications) return 'unsupported';

    try {
      const result = await LocalNotifications.requestPermissions();
      if (result.display === 'granted') {
        // Trigger haptic feedback on permission grant
        const Haptics = await getHaptics();
        if (Haptics) {
          try { await Haptics.notification({ style: 'SUCCESS' }); } catch {}
        }
        return 'granted';
      }
      return result.display === 'denied' ? 'denied' : 'default';
    } catch (e) {
      console.error('[CapacitorNotifications] Permission request failed:', e);
      return 'denied';
    }
  }

  // Browser fallback
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  const result = await Notification.requestPermission();
  return result as NotificationPermissionStatus;
}

/* ─── Initialize Push Notifications (FCM for Android) ─── */

export async function initializePushNotifications(): Promise<void> {
  if (!isCapacitorAndroid()) return;

  const PushNotifications = await getPushNotifications();
  if (!PushNotifications) return;

  try {
    // Register for push notifications
    PushNotifications.addListener('registration', (token) => {
      console.log('[CapacitorNotifications] Push registration success, token:', token.value);
      // Store token for server-side use if needed
      localStorage.setItem('syntra_fcm_token', token.value);
    });

    PushNotifications.addListener('registrationError', (error) => {
      console.error('[CapacitorNotifications] Push registration error:', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('[CapacitorNotifications] Push notification received:', notification);
      // Trigger haptic on notification received
      getHaptics().then(Haptics => {
        if (Haptics) Haptics.notification({ style: 'WARNING' }).catch(() => {});
      });
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('[CapacitorNotifications] Push notification action:', action);
      // Handle notification tap — navigate to relevant screen
      handleNotificationTap(action.notification.data);
    });

    await PushNotifications.register();
    console.log('[CapacitorNotifications] Push notifications registered');
  } catch (e) {
    console.error('[CapacitorNotifications] Push init failed:', e);
  }
}

/* ─── Handle Notification Tap ─── */

function handleNotificationTap(data: Record<string, any> | undefined) {
  if (!data) return;

  // Navigate to the relevant screen based on notification type
  const type = data.type as string;
  if (type === 'reminder') {
    // Could dispatch a global event or use a navigation store
    window.dispatchEvent(new CustomEvent('syntra:navigate', { detail: { screen: 'planner', tab: 'reminders' } }));
  } else if (type === 'task') {
    window.dispatchEvent(new CustomEvent('syntra:navigate', { detail: { screen: 'planner' } }));
  }
}

/* ─── Local Notification Scheduling ─── */

// Track scheduled notification IDs for cancellation
const scheduledIds = new Set<number>();

function generateNotificationId(): number {
  // Generate a unique positive integer ID
  const id = Date.now() % 2147483647;
  return id;
}

/**
 * Schedule a local notification for a specific time using Capacitor.
 * Falls back to browser notifications when not on native.
 */
export async function scheduleNotification(
  title: string,
  body: string,
  scheduledTime: Date,
  extra?: Record<string, any>,
): Promise<number | null> {
  const granted = await isNotificationGranted();
  if (!granted) return null;

  // Capacitor native path
  if (isCapacitorNative()) {
    const LocalNotifications = await getLocalNotifications();
    if (!LocalNotifications) return null;

    const now = Date.now();
    const scheduled = scheduledTime.getTime();

    if (scheduled <= now) {
      // Show immediately
      await showImmediateNotification(title, body, extra);
      return null;
    }

    const notifId = generateNotificationId();

    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id: notifId,
            schedule: { at: new Date(scheduled) },
            sound: undefined,
            smallIcon: 'ic_stat_syntra',
            iconColor: '#8A57FA',
            extra: {
              type: extra?.type || 'general',
              ...extra,
            },
          },
        ],
      });

      scheduledIds.add(notifId);

      // Auto-remove from tracking after it fires
      const delay = scheduled - now;
      setTimeout(() => scheduledIds.delete(notifId), delay + 5000);

      return notifId;
    } catch (e) {
      console.error('[CapacitorNotifications] Schedule failed:', e);
      return null;
    }
  }

  // Browser fallback
  if (typeof window === 'undefined' || !('Notification' in window)) return null;

  const now = Date.now();
  const scheduled = scheduledTime.getTime();

  if (scheduled <= now) {
    showBrowserNotification(title, body);
    return null;
  }

  const delay = scheduled - now;
  if (delay > 24 * 60 * 60 * 1000) return null;

  const timeoutId = window.setTimeout(() => {
    showBrowserNotification(title, body);
  }, delay);

  return timeoutId;
}

/**
 * Show an immediate local notification.
 */
export async function showImmediateNotification(
  title: string,
  body: string,
  extra?: Record<string, any>,
): Promise<void> {
  // Capacitor native path
  if (isCapacitorNative()) {
    const LocalNotifications = await getLocalNotifications();
    if (!LocalNotifications) return;

    try {
      const notifId = generateNotificationId();
      await LocalNotifications.schedule({
        notifications: [
          {
            title,
            body,
            id: notifId,
            sound: undefined,
            smallIcon: 'ic_stat_syntra',
            iconColor: '#8A57FA',
            extra: {
              type: extra?.type || 'general',
              ...extra,
            },
          },
        ],
      });

      // Haptic feedback
      const Haptics = await getHaptics();
      if (Haptics) {
        try { await Haptics.notification({ style: 'SUCCESS' }); } catch {}
      }
    } catch (e) {
      console.error('[CapacitorNotifications] Immediate notification failed:', e);
    }
    return;
  }

  // Browser fallback
  showBrowserNotification(title, body);
}

/**
 * Cancel a previously scheduled notification.
 */
export async function cancelScheduledNotification(id: number): Promise<void> {
  if (isCapacitorNative()) {
    const LocalNotifications = await getLocalNotifications();
    if (!LocalNotifications) return;

    try {
      await LocalNotifications.cancel({ notifications: [{ id }] });
      scheduledIds.delete(id);
    } catch (e) {
      console.error('[CapacitorNotifications] Cancel failed:', e);
    }
    return;
  }

  // Browser fallback
  window.clearTimeout(id);
}

/**
 * Cancel all scheduled notifications from this app.
 */
export async function cancelAllScheduledNotifications(): Promise<void> {
  if (isCapacitorNative()) {
    const LocalNotifications = await getLocalNotifications();
    if (!LocalNotifications) return;

    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map(n => ({ id: n.id })),
        });
      }
      scheduledIds.clear();
    } catch (e) {
      console.error('[CapacitorNotifications] Cancel all failed:', e);
    }
    return;
  }

  // Browser: handled by useNotifications hook timeout tracking
}

/* ─── Time Parsing (shared between native and browser) ─── */

/**
 * Parse a reminder time string into a Date for today (or tomorrow if already passed).
 * Supports formats like: "8:00 AM", "2:00 PM", "8:00 AM daily", "14:30"
 */
function parseReminderTime(timeStr: string): Date | null {
  if (!timeStr || !timeStr.trim()) return null;

  const cleaned = timeStr.replace(/\b(daily|weekly|monthly|every\s+day)\b/i, '').trim();

  // Try formats: "8:00 AM", "2:00 PM", "8 AM", "2 PM"
  const ampmMatch = cleaned.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
    const period = ampmMatch[3].toLowerCase();

    if (period === 'am' && hours === 12) hours = 0;
    if (period === 'pm' && hours !== 12) hours += 12;

    if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      if (date.getTime() <= Date.now()) {
        date.setDate(date.getDate() + 1);
      }
      return date;
    }
  }

  // Try 24h format: "14:30", "8:00"
  const h24Match = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const hours = parseInt(h24Match[1], 10);
    const minutes = parseInt(h24Match[2], 10);

    if (hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60) {
      const date = new Date();
      date.setHours(hours, minutes, 0, 0);
      if (date.getTime() <= Date.now()) {
        date.setDate(date.getDate() + 1);
      }
      return date;
    }
  }

  return null;
}

/**
 * Parse a task time string and combine with task date.
 */
function parseTaskTime(dateStr: string, timeStr: string): Date | null {
  if (!timeStr || !timeStr.trim()) return null;

  const datePart = dateStr ? new Date(dateStr) : null;
  if (!datePart || isNaN(datePart.getTime())) return null;

  const parsedTime = parseReminderTime(timeStr);
  if (!parsedTime) return null;

  const combined = new Date(datePart);
  combined.setHours(parsedTime.getHours(), parsedTime.getMinutes(), 0, 0);

  if (combined.getTime() <= Date.now()) return null;

  return combined;
}

/* ─── Batch Scheduling ─── */

/**
 * Schedule local notifications for all active (non-completed) reminders.
 * Supports recurring reminders by scheduling the next occurrence.
 */
export async function scheduleReminderNotifications(reminders: OfflineReminder[]): Promise<number[]> {
  const timeoutIds: number[] = [];
  const granted = await isNotificationGranted();
  if (!granted) return timeoutIds;

  for (const reminder of reminders) {
    if (reminder.completed) continue;

    const scheduledTime = parseReminderTime(reminder.time);
    if (!scheduledTime) continue;

    // Check recurring end date
    if (reminder.recurringEndDate) {
      const endDate = new Date(reminder.recurringEndDate);
      if (endDate < new Date()) continue;
    }

    const title = '🔔 Syntra Reminder';
    const body = reminder.title + (reminder.description ? ` — ${reminder.description}` : '');

    const tid = await scheduleNotification(title, body, scheduledTime, {
      type: 'reminder',
      reminderId: reminder.id,
      recurring: reminder.recurring,
    });
    if (tid !== null) {
      timeoutIds.push(tid);
    }

    // Schedule recurring reminders for the next 7 occurrences
    if (reminder.recurring && reminder.recurring !== '') {
      const recurringTimes = generateRecurringTimes(scheduledTime, reminder.recurring, 7);
      for (const rTime of recurringTimes) {
        const rTid = await scheduleNotification(
          title,
          body,
          rTime,
          { type: 'reminder', reminderId: reminder.id, recurring: reminder.recurring },
        );
        if (rTid !== null) timeoutIds.push(rTid);
      }
    }
  }

  return timeoutIds;
}

/**
 * Generate future recurring times based on the pattern.
 */
function generateRecurringTimes(startTime: Date, recurring: string, count: number): Date[] {
  const times: Date[] = [];
  let current = new Date(startTime);

  for (let i = 0; i < count; i++) {
    switch (recurring) {
      case 'daily':
        current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
        break;
      case 'weekly':
        current = new Date(current.getTime() + 7 * 24 * 60 * 60 * 1000);
        break;
      case 'monthly':
        current = new Date(current);
        current.setMonth(current.getMonth() + 1);
        break;
      default:
        return times; // Unknown pattern, stop
    }
    times.push(new Date(current));
  }

  return times;
}

/**
 * Schedule local notifications for tasks that have times set.
 */
export async function scheduleTaskNotifications(tasks: OfflineTask[]): Promise<number[]> {
  const timeoutIds: number[] = [];
  const granted = await isNotificationGranted();
  if (!granted) return timeoutIds;

  for (const task of tasks) {
    if (task.completed) continue;
    if (!task.time || !task.time.trim()) continue;

    const scheduledTime = parseTaskTime(task.date, task.time);
    if (!scheduledTime) continue;

    // Schedule 15-minute advance warning
    const warningTime = new Date(scheduledTime.getTime() - 15 * 60 * 1000);
    const isWarningInFuture = warningTime.getTime() > Date.now();

    if (isWarningInFuture) {
      const warningTid = await scheduleNotification(
        '⏰ Upcoming Task',
        `${task.title} starts in 15 minutes`,
        warningTime,
        { type: 'task', taskId: task.id, action: 'warning' },
      );
      if (warningTid !== null) timeoutIds.push(warningTid);
    }

    // Schedule at-time notification
    const title = '📋 Syntra Task';
    const body = task.title + (task.description ? ` — ${task.description}` : '');

    const tid = await scheduleNotification(title, body, scheduledTime, {
      type: 'task',
      taskId: task.id,
    });
    if (tid !== null) {
      timeoutIds.push(tid);
    }
  }

  return timeoutIds;
}

/* ─── Browser Fallback ─── */

function showBrowserNotification(title: string, body: string): void {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const notification = new Notification(title, {
    body,
    icon: '/syntra-icon.png',
    badge: '/syntra-icon.png',
    tag: `syntra-${Date.now()}`,
  });

  notification.onclick = () => {
    window.focus();
    notification.close();
  };

  setTimeout(() => notification.close(), 10000);
}

/* ─── Full Initialization ─── */

/**
 * Initialize the complete notification system.
 * Call this once when the app starts on a native platform.
 */
export async function initializeNotifications(): Promise<NotificationPermissionStatus> {
  if (!isCapacitorNative()) {
    // Browser: just check current permission
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission as NotificationPermissionStatus;
    }
    return 'unsupported';
  }

  console.log('[CapacitorNotifications] Initializing native notifications...');

  // 1. Request local notification permission
  const permStatus = await requestNotificationPermission();
  console.log('[CapacitorNotifications] Permission status:', permStatus);

  if (permStatus !== 'granted') return permStatus;

  // 2. Initialize push notifications (FCM)
  await initializePushNotifications();

  // 3. Set up local notification action listener
  const LocalNotifications = await getLocalNotifications();
  if (LocalNotifications) {
    LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      console.log('[CapacitorNotifications] Local notification action:', action);
      handleNotificationTap(action.notification.extra);
    });
  }

  return permStatus;
}

/**
 * Schedule all pending reminder/task notifications.
 * Re-schedules everything from IndexedDB.
 */
export async function scheduleAllNotifications(
  reminders: OfflineReminder[],
  tasks: OfflineTask[],
): Promise<number[]> {
  // Cancel all existing notifications first
  await cancelAllScheduledNotifications();

  const reminderIds = await scheduleReminderNotifications(reminders);
  const taskIds = await scheduleTaskNotifications(tasks);

  return [...reminderIds, ...taskIds];
}
