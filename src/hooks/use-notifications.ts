'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  isNotificationGranted,
  requestNotificationPermission,
  scheduleAllNotifications,
  cancelAllScheduledNotifications,
  initializeNotifications,
  isCapacitorNative,
  type NotificationPermissionStatus,
} from '@/lib/capacitor-notifications';
import { db } from '@/lib/offline-db';
import type { OfflineReminder, OfflineTask } from '@/lib/offline-db';

type PermissionStatus = 'granted' | 'denied' | 'default' | 'unsupported';

interface UseNotificationsReturn {
  permissionStatus: PermissionStatus;
  requestPermission: () => Promise<PermissionStatus>;
  scheduleAll: () => Promise<void>;
  clearAll: () => Promise<void>;
  isNative: boolean;
}

function getInitialPermissionStatus(): PermissionStatus {
  if (typeof window === 'undefined') return 'default';
  // For Capacitor, we'll check asynchronously later
  if ((window as any).Capacitor?.isNativePlatform?.()) return 'default'; // Will be resolved by init
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission as PermissionStatus;
}

export function useNotifications(): UseNotificationsReturn {
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>(getInitialPermissionStatus);
  const [isNative, setIsNative] = useState(false);
  const scheduledTimeoutsRef = useRef<number[]>([]);
  const initializedRef = useRef(false);

  // Initialize on mount
  useEffect(() => {
    const init = async () => {
      if (initializedRef.current) return;
      initializedRef.current = true;

      const native = isCapacitorNative();
      setIsNative(native);

      if (native) {
        // Check current permission on native
        const granted = await isNotificationGranted();
        setPermissionStatus(granted ? 'granted' : 'default');

        // If already granted, initialize push notifications
        if (granted) {
          await initializeNotifications();
          setPermissionStatus('granted');
        }
      } else {
        // Browser: check current permission
        if (typeof window !== 'undefined' && 'Notification' in window) {
          setPermissionStatus(Notification.permission as PermissionStatus);
        }
      }
    };

    init();
  }, []);

  // Request permission
  const requestPerm = useCallback(async (): Promise<PermissionStatus> => {
    if (isCapacitorNative()) {
      // Full initialization including push notifications
      const result = await initializeNotifications();
      setPermissionStatus(result);
      return result;
    }

    // Browser fallback
    const result = await requestNotificationPermission();
    setPermissionStatus(result as PermissionStatus);
    return result as PermissionStatus;
  }, []);

  // Clear all scheduled notifications
  const clearAll = useCallback(async () => {
    // Clear tracked timeout IDs (browser fallback)
    for (const tid of scheduledTimeoutsRef.current) {
      window.clearTimeout(tid);
    }
    scheduledTimeoutsRef.current = [];

    // Cancel Capacitor native notifications
    if (isCapacitorNative()) {
      await cancelAllScheduledNotifications();
    }
  }, []);

  // Schedule all pending reminder/task notifications from IndexedDB
  const scheduleAll = useCallback(async () => {
    // Clear previously scheduled notifications
    await clearAll();

    const granted = await isNotificationGranted();
    if (!granted) return;

    try {
      // Read all reminders and tasks from IndexedDB
      const allReminders: OfflineReminder[] = await db.reminders.toArray();
      const allTasks: OfflineTask[] = await db.tasks.toArray();

      if (isCapacitorNative()) {
        // Use Capacitor local notifications
        await scheduleAllNotifications(allReminders, allTasks);
        console.log('[useNotifications] Scheduled native notifications for',
          allReminders.filter(r => !r.completed).length, 'reminders and',
          allTasks.filter(t => !t.completed).length, 'tasks');
      } else {
        // Browser fallback: use the old notifications.ts for setTimeout-based scheduling
        const { scheduleReminderNotifications, scheduleTaskNotifications } = await import('@/lib/notifications');
        const reminderTimeouts = scheduleReminderNotifications(allReminders);
        const taskTimeouts = scheduleTaskNotifications(allTasks);
        scheduledTimeoutsRef.current = [...reminderTimeouts, ...taskTimeouts];
      }
    } catch (error) {
      console.error('[useNotifications] Failed to schedule notifications:', error);
    }
  }, [clearAll]);

  // Auto-schedule when permission is granted
  useEffect(() => {
    if (permissionStatus === 'granted') {
      scheduleAll();
    }
    // Cleanup on unmount
    return () => {
      clearAll();
    };
  }, [permissionStatus, scheduleAll, clearAll]);

  return {
    permissionStatus,
    requestPermission: requestPerm,
    scheduleAll,
    clearAll,
    isNative,
  };
}
