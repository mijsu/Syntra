package com.syntra.assistant;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/**
 * Receiver that handles device boot to reschedule pending notifications.
 * When the device restarts, all scheduled alarms are lost.
 * This receiver triggers a re-sync of notifications from the web layer.
 */
public class SyntraNotificationReceiver extends BroadcastReceiver {

    private static final String TAG = "SyntraNotifications";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            Log.i(TAG, "Device boot completed — notifications need to be rescheduled");
            // The web app's IndexedDB still has the reminder/task data.
            // When the app is opened next, the useNotifications hook will
            // re-schedule all notifications from IndexedDB.
            // No additional native action needed since we use Capacitor's
            // LocalNotifications which are scheduled from the JS layer.
        }
    }
}
