package com.dahabplay.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.pm.PackageManager;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;

import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final int REQUEST_ADHAN_AUDIO = 4102;
    private WebView webView;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setGeolocationEnabled(true);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equalsIgnoreCase(uri.getScheme()) &&
                    "dahab-play.zozosa03.workers.dev".equalsIgnoreCase(uri.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) { }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                callback.invoke(origin, true, false);
            }
        });
        webView.addJavascriptInterface(new DahabBridge(this), "DahabNative");
        setContentView(webView);
        webView.loadUrl("https://dahab-play.zozosa03.workers.dev/");
        requestNotificationPermission();
        requestExactAlarmPermissionIfNeeded();
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 4101);
        }
    }

    private void requestExactAlarmPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 31) {
            AlarmManager manager = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            if (manager != null && !manager.canScheduleExactAlarms()) {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                        Uri.parse("package:" + getPackageName()));
                    startActivity(intent);
                } catch (Exception ignored) { }
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode != REQUEST_ADHAN_AUDIO) return;
        boolean saved = false;
        if (resultCode == RESULT_OK && data != null && data.getData() != null) {
            Uri uri = data.getData();
            String type = getContentResolver().getType(uri);
            if (type != null && type.startsWith("audio/")) {
                File target = new File(getFilesDir(), "adhan_audio");
                try (InputStream in = getContentResolver().openInputStream(uri); FileOutputStream out = new FileOutputStream(target)) {
                    if (in != null) {
                        byte[] buffer = new byte[8192]; int read; long total = 0;
                        while ((read = in.read(buffer)) != -1) {
                            total += read; if (total > 30L * 1024L * 1024L) throw new IllegalStateException("Audio file too large");
                            out.write(buffer, 0, read);
                        }
                        saved = total > 0;
                    }
                } catch (Exception error) { target.delete(); }
            }
        }
        if (webView != null) {
            final boolean result = saved;
            webView.post(() -> webView.evaluateJavascript("window.onNativeAdhanAudioSelected && window.onNativeAdhanAudioSelected(" + result + ")", null));
        }
    }

    public static class DahabBridge {
        private final MainActivity activity;
        private final Context context;
        DahabBridge(MainActivity activity) {
            this.activity = activity;
            this.context = activity.getApplicationContext();
        }

        @JavascriptInterface
        public void pickAdhanAudio() {
            activity.runOnUiThread(() -> {
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("audio/*");
                activity.startActivityForResult(pick, REQUEST_ADHAN_AUDIO);
            });
        }

        @JavascriptInterface
        public void setAdhanEnabled(boolean enabled) {
            context.getSharedPreferences(PrayerScheduler.PREFS, Context.MODE_PRIVATE).edit().putBoolean("adhan_enabled", enabled).apply();
        }
        @JavascriptInterface
        public void schedulePrayerAlarms(String json) {
            try {
                JSONObject data = new JSONObject(json);
                PrayerScheduler.saveAndSchedule(context, data);
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void requestPrayerPermissions() {
            activity.runOnUiThread(() -> {
                activity.requestNotificationPermission();
                activity.requestExactAlarmPermissionIfNeeded();
            });
        }

        @JavascriptInterface
        public void openAlarmPermissionSettings() {
            activity.runOnUiThread(activity::requestExactAlarmPermissionIfNeeded);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
