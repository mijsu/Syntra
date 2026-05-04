package com.syntra.assistant;

import android.os.Bundle;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.pm.PackageManager;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createNotificationChannels();
    }

    private void createNotificationChannels() {
        NotificationManager notificationManager = getSystemService(NotificationManager.class);

        // Main reminders channel
        NotificationChannel remindersChannel = new NotificationChannel(
            "syntra_reminders",
            "Reminders",
            NotificationManager.IMPORTANCE_HIGH
        );
        remindersChannel.setDescription("Reminder notifications from Syntra");
        remindersChannel.enableVibration(true);
        remindersChannel.enableLights(true);
        remindersChannel.setLightColor(0x8A57FA);
        remindersChannel.setShowBadge(true);
        notificationManager.createNotificationChannel(remindersChannel);

        // Task notifications channel
        NotificationChannel tasksChannel = new NotificationChannel(
            "syntra_tasks",
            "Tasks",
            NotificationManager.IMPORTANCE_DEFAULT
        );
        tasksChannel.setDescription("Task notifications from Syntra");
        tasksChannel.enableVibration(true);
        tasksChannel.enableLights(true);
        tasksChannel.setLightColor(0x8A57FA);
        tasksChannel.setShowBadge(true);
        notificationManager.createNotificationChannel(tasksChannel);

        // AI suggestions channel
        NotificationChannel suggestionsChannel = new NotificationChannel(
            "syntra_suggestions",
            "AI Suggestions",
            NotificationManager.IMPORTANCE_LOW
        );
        suggestionsChannel.setDescription("Proactive AI suggestions from Syntra");
        suggestionsChannel.setShowBadge(false);
        notificationManager.createNotificationChannel(suggestionsChannel);

        // General channel
        NotificationChannel generalChannel = new NotificationChannel(
            "syntra_general",
            "General",
            NotificationManager.IMPORTANCE_DEFAULT
        );
        generalChannel.setDescription("General notifications from Syntra");
        notificationManager.createNotificationChannel(generalChannel);
    }
}
