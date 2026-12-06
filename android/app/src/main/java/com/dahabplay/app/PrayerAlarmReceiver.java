package com.dahabplay.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class PrayerAlarmReceiver extends BroadcastReceiver {
    private static final String CHANNEL_ID = "dahab_prayer_times";
    private static final String SILENT_CHANNEL_ID = "dahab_prayer_times_silent";

    @Override
    public void onReceive(Context context, Intent intent) {
        String key = intent.getStringExtra("key");
        String label = intent.getStringExtra("label");
        int hour = intent.getIntExtra("hour", -1);
        int minute = intent.getIntExtra("minute", -1);
        if (key == null || label == null || hour < 0 || minute < 0) return;

        boolean adhanEnabled = context.getSharedPreferences(PrayerScheduler.PREFS, Context.MODE_PRIVATE)
            .getBoolean("adhan_enabled", false);
        String soundId = context.getSharedPreferences(PrayerScheduler.PREFS, Context.MODE_PRIVATE)
            .getString("adhan_sound_id", AdhanAudioCatalog.DEFAULT_ID);
        boolean playAdhan = adhanEnabled && AdhanAudioCatalog.isValid(soundId);
        String channelId = playAdhan ? SILENT_CHANNEL_ID : CHANNEL_ID;
        createChannel(context, playAdhan);
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        PendingIntent content = open == null ? null : PendingIntent.getActivity(context, 0, open,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder notification = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(context, channelId)
            : new Notification.Builder(context);
        notification.setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("حان الآن وقت صلاة " + label)
            .setContentText("حيّ على الصلاة · دهب بلاي")
            .setAutoCancel(true)
            .setVibrate(new long[]{0, 500, 250, 500});
        if (Build.VERSION.SDK_INT < 26) notification.setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE);
        if (content != null) notification.setContentIntent(content);
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(key.hashCode(), notification.build());

        if (playAdhan) {
            Intent playback = new Intent(context, AdhanPlaybackService.class);
            playback.putExtra("sound_id", soundId);
            if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(playback);
            else context.startService(playback);
        }

        PrayerScheduler.scheduleNext(context, key, label, hour, minute);
    }

    private void createChannel(Context context, boolean silent) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            String id = silent ? SILENT_CHANNEL_ID : CHANNEL_ID;
            if (manager != null && manager.getNotificationChannel(id) == null) {
                NotificationChannel channel = new NotificationChannel(id,
                    "تنبيهات مواقيت الصلاة", NotificationManager.IMPORTANCE_HIGH);
                channel.setDescription("تنبيه عند دخول وقت الصلاة");
                channel.enableVibration(true);
                if (silent) channel.setSound(null, null);
                else channel.setSound(android.provider.Settings.System.DEFAULT_NOTIFICATION_URI, null);
                manager.createNotificationChannel(channel);
            }
        }
    }
}
