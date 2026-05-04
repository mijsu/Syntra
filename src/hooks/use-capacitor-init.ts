'use client';

import { useEffect, useRef } from 'react';
import {
  isCapacitorNative,
  isCapacitorAndroid,
  initializeNotifications,
} from '@/lib/capacitor-notifications';
import { initializeCapacitorApi, setCapacitorServerUrl, checkCapacitorApiStatus } from '@/lib/capacitor-api';
import { db } from '@/lib/offline-db';

/**
 * Hook to initialize Capacitor native features when the app starts.
 * Handles:
 * - Notification permission setup
 * - Push notification registration (FCM)
 * - Notification channel creation
 * - Android status bar configuration
 */
export function useCapacitorInit() {
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const init = async () => {
      if (!isCapacitorNative()) {
        console.log('[CapacitorInit] Not running on native platform, skipping init');
        return;
      }

      console.log('[CapacitorInit] Initializing Capacitor native features...');

      // 1. Initialize API routing (MUST be first — patches fetch for /api/ URLs)
      try {
        initializeCapacitorApi();
        const apiStatus = checkCapacitorApiStatus();
        console.log('[CapacitorInit] API routing status:', apiStatus.message);
      } catch (e) {
        console.error('[CapacitorInit] API routing init failed:', e);
      }

      // 2. Configure status bar
      if (isCapacitorAndroid()) {
        try {
          const { StatusBar, Style } = await import('@capacitor/status-bar');
          await StatusBar.setStyle({ style: Style.Dark });
          await StatusBar.setBackgroundColor({ color: '#17181C' });
          console.log('[CapacitorInit] Status bar configured');
        } catch (e) {
          console.warn('[CapacitorInit] Status bar setup failed:', e);
        }
      }

      // 3. Configure splash screen
      try {
        const { SplashScreen } = await import('@capacitor/splash-screen');
        await SplashScreen.hide({ fadeOutDuration: 500 });
        console.log('[CapacitorInit] Splash screen hidden');
      } catch (e) {
        console.warn('[CapacitorInit] Splash screen hide failed:', e);
      }

      // 4. Handle app state changes (background/foreground)
      try {
        const { App } = await import('@capacitor/app');
        App.addListener('appStateChange', async (state) => {
          if (state.isActive) {
            // App came to foreground — reschedule notifications + sync API config
            console.log('[CapacitorInit] App resumed, rescheduling notifications...');
            try {
              const { scheduleAllNotifications, isNotificationGranted } = await import('@/lib/capacitor-notifications');
              const granted = await isNotificationGranted();
              if (granted) {
                const allReminders = await db.reminders.toArray();
                const allTasks = await db.tasks.toArray();
                await scheduleAllNotifications(allReminders, allTasks);
                console.log('[CapacitorInit] Notifications rescheduled');
              }
            } catch (e) {
              console.error('[CapacitorInit] Failed to reschedule notifications:', e);
            }
            // Re-sync server URL from persisted config (in case it changed)
            try {
              const { getCapacitorServerUrl } = await import('@/lib/capacitor-api');
              const url = getCapacitorServerUrl();
              if (url) setCapacitorServerUrl(url);
            } catch {}
          }
        });

        // Handle back button on Android
        App.addListener('backButton', ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            // Don't exit the app on back press — just minimize
            App.exitApp?.();
          }
        });
        console.log('[CapacitorInit] App state listeners configured');
      } catch (e) {
        console.warn('[CapacitorInit] App listener setup failed:', e);
      }

      // 5. Initialize notification system
      try {
        const permStatus = await initializeNotifications();
        console.log('[CapacitorInit] Notification permission:', permStatus);

        if (permStatus === 'granted') {
          // Schedule all existing reminders and tasks
          const allReminders = await db.reminders.toArray();
          const allTasks = await db.tasks.toArray();
          const { scheduleAllNotifications } = await import('@/lib/capacitor-notifications');
          await scheduleAllNotifications(allReminders, allTasks);
          console.log('[CapacitorInit] Initial notifications scheduled');
        }
      } catch (e) {
        console.error('[CapacitorInit] Notification init failed:', e);
      }

      // 6. Listen for navigation events from notification taps
      window.addEventListener('syntra:navigate', ((event: CustomEvent) => {
        console.log('[CapacitorInit] Navigate event from notification:', event.detail);
        // The event contains { screen, tab } — handled by the app's navigation
      }) as EventListener);

      console.log('[CapacitorInit] ✅ Capacitor initialization complete');
    };

    init();
  }, []);
}
