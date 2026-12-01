package com.dahabplay.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.Iterator;

final class PrayerScheduler {
    static final String PREFS = "dahab_prayer_native";
    static final String DATA = "schedule_json";

    static void saveAndSchedule(Context context, JSONObject data) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit().putString(DATA, data.toString()).apply();
        scheduleAll(context, data);
    }

    static void scheduleAll(Context context, JSONObject data) {
        JSONObject timings = data.optJSONObject("timings");
        JSONObject enabled = data.optJSONObject("enabled");
        if (timings == null || enabled == null) return;
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) return;

        String[] keys = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
        String[] labels = {"الفجر", "الظهر", "العصر", "المغرب", "العشاء"};
        for (int i = 0; i < keys.length; i++) {
            cancel(context, keys[i]);
            if (!enabled.optBoolean(keys[i], false)) continue;
            String value = timings.optString(keys[i], "");
            if (!value.matches("^\\d{1,2}:\\d{2}.*$")) continue;
            String[] parts = value.split(":");
            int hour = Integer.parseInt(parts[0]);
            int minute = Integer.parseInt(parts[1].substring(0, 2));
            schedule(context, manager, keys[i], labels[i], hour, minute, false);
        }
    }

    static void scheduleNext(Context context, String key, String label, int hour, int minute) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager != null) schedule(context, manager, key, label, hour, minute, true);
    }

    private static void schedule(Context context, AlarmManager manager, String key,
                                 String label, int hour, int minute, boolean tomorrow) {
        Calendar at = Calendar.getInstance();
        at.set(Calendar.HOUR_OF_DAY, hour);
        at.set(Calendar.MINUTE, minute);
        at.set(Calendar.SECOND, 0);
        at.set(Calendar.MILLISECOND, 0);
        if (tomorrow || at.getTimeInMillis() <= System.currentTimeMillis()) {
            at.add(Calendar.DAY_OF_YEAR, 1);
        }
        Intent intent = new Intent(context, PrayerAlarmReceiver.class);
        intent.putExtra("key", key);
        intent.putExtra("label", label);
        intent.putExtra("hour", hour);
        intent.putExtra("minute", minute);
        PendingIntent pending = PendingIntent.getBroadcast(context, key.hashCode(), intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (Build.VERSION.SDK_INT >= 23) {
            if (Build.VERSION.SDK_INT >= 31 && !manager.canScheduleExactAlarms()) {
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), pending);
            } else {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), pending);
            }
        } else {
            manager.setExact(AlarmManager.RTC_WAKEUP, at.getTimeInMillis(), pending);
        }
    }

    static void cancel(Context context, String key) {
        Intent intent = new Intent(context, PrayerAlarmReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(context, key.hashCode(), intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager != null) manager.cancel(pending);
    }

    static void restore(Context context) {
        String raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(DATA, null);
        if (raw == null) return;
        try { scheduleAll(context, new JSONObject(raw)); } catch (Exception ignored) { }
    }
}
