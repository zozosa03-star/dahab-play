package com.dahabplay.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.content.pm.PackageManager;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebResourceRequest;
import android.webkit.ValueCallback;

import org.json.JSONObject;
import android.content.pm.PackageInfo;
import android.content.pm.ApplicationInfo;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.webkit.URLUtil;
import androidx.core.content.FileProvider;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebMessageCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.Collections;


public class MainActivity extends Activity {
    private static final long MAX_APK_SIZE_BYTES = 3L * 1024L * 1024L * 1024L;
    private static final int REQUEST_ADHAN_AUDIO = 4102;
    private static final int REQUEST_LOCATION_PERMISSION = 4103;
    private static final int REQUEST_FILE_CHOOSER = 4104;
    private GeolocationPermissions.Callback pendingLocationCallback;
    private String pendingLocationOrigin;
    private boolean permissionDialogVisible;
    private WebView webView;
    private ValueCallback<Uri[]> pendingFileChooserCallback;
    private final ExecutorService apkExecutor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setMediaPlaybackRequiresUserGesture(false);
        webView.getSettings().setGeolocationEnabled(true);
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                CookieManager.getInstance().flush();
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (isTrustedStoreOrigin(uri)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) { }
                return true;
            }
        });
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (pendingFileChooserCallback != null) {
                    pendingFileChooserCallback.onReceiveValue(null);
                }
                pendingFileChooserCallback = filePathCallback;
                try {
                    Intent chooserIntent = fileChooserParams.createIntent();
                    startActivityForResult(chooserIntent, REQUEST_FILE_CHOOSER);
                    return true;
                } catch (ActivityNotFoundException error) {
                    pendingFileChooserCallback = null;
                    filePathCallback.onReceiveValue(null);
                    return false;
                }
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                Uri requestingOrigin = Uri.parse(origin == null ? "" : origin);
                if (!isTrustedStoreOrigin(requestingOrigin)) {
                    callback.invoke(origin, false, false);
                    return;
                }
                if (Build.VERSION.SDK_INT < 23 ||
                    activityHasLocationPermission(Manifest.permission.ACCESS_FINE_LOCATION) ||
                    activityHasLocationPermission(Manifest.permission.ACCESS_COARSE_LOCATION)) {
                    callback.invoke(origin, true, false);
                    return;
                }
                pendingLocationOrigin = origin;
                pendingLocationCallback = callback;
                new AlertDialog.Builder(MainActivity.this)
                    .setTitle("السماح بتحديد الموقع")
                    .setMessage("يحتاج دهب بلاي إلى موقعك فقط عند اختيار تحديد المدينة تلقائياً، ليعرض مواقيت الصلاة الصحيحة. يمكنك إدخال المدينة يدوياً بدلاً من ذلك.")
                    .setPositiveButton("متابعة", (dialog, which) -> requestPermissions(
                        new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
                        REQUEST_LOCATION_PERMISSION))
                    .setNegativeButton("ليس الآن", (dialog, which) -> finishLocationRequest(false))
                    .setOnCancelListener(dialog -> finishLocationRequest(false))
                    .show();
            }
        });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            DahabBridge nativeBridge = new DahabBridge(this);
            WebViewCompat.addWebMessageListener(webView, "DahabNativeTransport",
                Collections.singleton("https://dahab-play.zozosa03.workers.dev"),
                (view, message, sourceOrigin, isMainFrame, replyProxy) -> {
                    if (!isMainFrame || !isTrustedStoreOrigin(sourceOrigin)) return;
                    nativeBridge.handleMessage(message.getData(), replyProxy);
                });
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                String bridgeShim = "(function(){"
                    + "if(window.DahabNative||!window.DahabNativeTransport)return;"
                    + "var call=function(method,args){"
                    + "try{window.DahabNativeTransport.postMessage(JSON.stringify({method:method,args:Array.prototype.slice.call(args)}));}"
                    + "catch(error){console.error('Dahab Play native bridge error',error);}"
                    + "};"
                    + "window.DahabNative=Object.freeze({"
                    + "getAppStatus:function(){call('getAppStatus',arguments);},"
                    + "startApkDownload:function(){call('startApkDownload',arguments);},"
                    + "installDownloadedApk:function(){call('installDownloadedApk',arguments);},"
                    + "openInstalledApp:function(){call('openInstalledApp',arguments);},"
                    + "uninstallApp:function(){call('uninstallApp',arguments);},"
                    + "pickAdhanAudio:function(){call('pickAdhanAudio',arguments);},"
                    + "hasAdhanAudio:function(){call('hasAdhanAudio',arguments);},"
                    + "previewAdhan:function(){call('previewAdhan',arguments);},"
                    + "clearAdhanAudio:function(){call('clearAdhanAudio',arguments);},"
                    + "openDateTimeSettings:function(){call('openDateTimeSettings',arguments);},"
                    + "setAdhanEnabled:function(){call('setAdhanEnabled',arguments);},"
                    + "schedulePrayerAlarms:function(){call('schedulePrayerAlarms',arguments);},"
                    + "requestPrayerPermissions:function(){call('requestPrayerPermissions',arguments);},"
                    + "openAlarmPermissionSettings:function(){call('openAlarmPermissionSettings',arguments);}"
                    + "});"
                    + "})();";
                WebViewCompat.addDocumentStartJavaScript(webView, bridgeShim,
                    Collections.singleton("https://dahab-play.zozosa03.workers.dev"));
            }
        }
        setContentView(webView);
        if (Build.VERSION.SDK_INT >= 35) {
            ViewCompat.setOnApplyWindowInsetsListener(webView, (view, windowInsets) -> {
                androidx.core.graphics.Insets bars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return windowInsets;
            });
            ViewCompat.requestApplyInsets(webView);
        }
        if (state == null || webView.restoreState(state) == null) {
            webView.loadUrl("https://dahab-play.zozosa03.workers.dev/");
        }
        requestNotificationPermission();
        requestExactAlarmPermissionIfNeeded();
    }

    private static boolean isTrustedStoreOrigin(Uri origin) {
        return origin != null &&
            "https".equalsIgnoreCase(origin.getScheme()) &&
            "dahab-play.zozosa03.workers.dev".equalsIgnoreCase(origin.getHost()) &&
            (origin.getPort() == -1 || origin.getPort() == 443) &&
            origin.getUserInfo() == null;
    }

    private boolean activityHasLocationPermission(String permission) {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private void finishLocationRequest(boolean granted) {
        if (pendingLocationCallback != null) {
            pendingLocationCallback.invoke(pendingLocationOrigin, granted, false);
            pendingLocationCallback = null;
            pendingLocationOrigin = null;
        }
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED &&
            !permissionDialogVisible) {
            permissionDialogVisible = true;
            new AlertDialog.Builder(this)
                .setTitle("السماح بالإشعارات")
                .setMessage("حتى يصلك تنبيه دخول وقت الصلاة ورسائل وتنبيهات دهب بلاي، نحتاج إذن الإشعارات. يمكنك رفضه، لكن لن تظهر التنبيهات.")
                .setPositiveButton("متابعة", (dialog, which) -> {
                    permissionDialogVisible = false;
                    requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 4101);
                })
                .setNegativeButton("ليس الآن", (dialog, which) -> permissionDialogVisible = false)
                .setOnCancelListener(dialog -> permissionDialogVisible = false)
                .show();
        }
    }

    private void requestExactAlarmPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 31) {
            AlarmManager manager = (AlarmManager) getSystemService(Context.ALARM_SERVICE);
            if (manager != null && !manager.canScheduleExactAlarms() && !permissionDialogVisible) {
                permissionDialogVisible = true;
                new AlertDialog.Builder(this)
                    .setTitle("السماح بمواعيد الصلاة الدقيقة")
                    .setMessage("لإرسال تنبيه الصلاة في وقته حتى عندما يكون التطبيق مغلقاً، يحتاج دهب بلاي إلى السماح بالمنبهات الدقيقة من إعدادات الهاتف.")
                    .setPositiveButton("فتح إعدادات الإذن", (dialog, which) -> {
                        permissionDialogVisible = false;
                        try {
                            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                                Uri.parse("package:" + getPackageName()));
                            startActivity(intent);
                        } catch (Exception ignored) { }
                    })
                    .setNegativeButton("لاحقاً", (dialog, which) -> permissionDialogVisible = false)
                    .setOnCancelListener(dialog -> permissionDialogVisible = false)
                    .show();
            }
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 4101) {
            permissionDialogVisible = false;
            // Ask for exact-alarm access only after the notification permission dialog has closed.
            requestExactAlarmPermissionIfNeeded();
            return;
        }
        if (requestCode == REQUEST_LOCATION_PERMISSION) {
            boolean granted = false;
            for (int result : grantResults) {
                if (result == PackageManager.PERMISSION_GRANTED) { granted = true; break; }
            }
            finishLocationRequest(granted);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_FILE_CHOOSER) {
            if (pendingFileChooserCallback != null) {
                Uri[] results = WebChromeClient.FileChooserParams.parseResult(resultCode, data);
                pendingFileChooserCallback.onReceiveValue(results);
                pendingFileChooserCallback = null;
            }
            return;
        }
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

        void handleMessage(String rawMessage, JavaScriptReplyProxy replyProxy) {
            try {
                JSONObject message = new JSONObject(rawMessage);
                String method = message.optString("method", "");
                org.json.JSONArray args = message.optJSONArray("args");
                if (args == null) args = new org.json.JSONArray();
                switch (method) {
                    case "getAppStatus":
                        getAppStatus(args.optString(0), args.optString(1), args.optString(2));
                        break;
                    case "startApkDownload":
                        startApkDownload(args.optString(0), args.optString(1), args.optString(2), args.optString(3));
                        break;
                    case "installDownloadedApk":
                        installDownloadedApk(args.optString(0), args.optString(1), args.optString(2));
                        break;
                    case "openInstalledApp":
                        openInstalledApp(args.optString(0));
                        break;
                    case "uninstallApp":
                        uninstallApp(args.optString(0));
                        break;
                    case "pickAdhanAudio":
                        pickAdhanAudio();
                        break;
                    case "hasAdhanAudio":
                        JSONObject response = new JSONObject();
                        response.put("method", "hasAdhanAudio");
                        response.put("result", hasAdhanAudio());
                        replyProxy.postMessage(response.toString());
                        break;
                    case "previewAdhan":
                        previewAdhan();
                        break;
                    case "clearAdhanAudio":
                        clearAdhanAudio();
                        break;
                    case "openDateTimeSettings":
                        openDateTimeSettings();
                        break;
                    case "setAdhanEnabled":
                        setAdhanEnabled(args.optBoolean(0, false));
                        break;
                    case "schedulePrayerAlarms":
                        schedulePrayerAlarms(args.optString(0));
                        break;
                    case "requestPrayerPermissions":
                        requestPrayerPermissions();
                        break;
                    case "openAlarmPermissionSettings":
                        openAlarmPermissionSettings();
                        break;
                    default:
                        break;
                }
            } catch (Exception ignored) { }
        }

        private void sendJs(String function, JSONObject payload) {
            if (activity.webView == null) return;
            String json = payload == null ? "{}" : payload.toString();
            activity.runOnUiThread(() -> activity.webView.evaluateJavascript(
                "window." + function + " && window." + function + "(" + JSONObject.quote(json) + ")", null));
        }

        private boolean isValidDownloadedApk(File apk, String expectedPackageName) {
            if (apk == null || !apk.isFile() || apk.length() < 4) return false;
            try (InputStream in = new FileInputStream(apk)) {
                byte[] signature = new byte[4];
                if (in.read(signature) != 4 ||
                    signature[0] != 0x50 || signature[1] != 0x4b ||
                    signature[2] != 0x03 || signature[3] != 0x04) return false;
            } catch (Exception ignored) {
                return false;
            }
            try {
                PackageInfo archive = context.getPackageManager().getPackageArchiveInfo(apk.getAbsolutePath(), 0);
                if (archive == null || archive.packageName == null || archive.packageName.isEmpty()) return false;
                if (expectedPackageName == null || expectedPackageName.trim().isEmpty()) return false;
                if (!expectedPackageName.trim().equals(archive.packageName)) return false;
                // The Android package installer performs the cryptographic signer check at install time.
                // Here we require an explicit catalog package ID and reject unidentified APK archives.
                return archive.applicationInfo != null;
            } catch (Exception ignored) {
                return false;
            }
        }

        private File apkFile(String appId, String version) {
            String safeId = (appId == null ? "" : appId).replaceAll("[^A-Za-z0-9._-]", "_");
            String safeVersion = (version == null ? "" : version).replaceAll("[^A-Za-z0-9._-]", "_");
            String fileName = safeId + "-" + safeVersion + ".apk";
            File persistentDir = new File(context.getFilesDir(), "store-apks");
            if (!persistentDir.exists()) persistentDir.mkdirs();
            File target = new File(persistentDir, fileName);

            // Migrate previously downloaded APKs out of the evictable cache directory.
            File legacy = new File(new File(context.getCacheDir(), "store-apks"), fileName);
            if (!target.isFile() && legacy.isFile()) {
                if (!legacy.renameTo(target)) {
                    try (InputStream in = new FileInputStream(legacy);
                         FileOutputStream out = new FileOutputStream(target)) {
                        byte[] buffer = new byte[32768];
                        int count;
                        while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
                        out.getFD().sync();
                        legacy.delete();
                    } catch (Exception error) {
                        target.delete();
                    }
                }
            }
            return target;
        }

        public void getAppStatus(String appId, String packageName, String version) {
            JSONObject result = new JSONObject();
            try {
                File apk = apkFile(appId, version);
                boolean downloaded = false;
                String safeId = (appId == null ? "" : appId).replaceAll("[^A-Za-z0-9._-]", "_");
                android.content.SharedPreferences prefs = context.getSharedPreferences("dahab_app_packages", Context.MODE_PRIVATE);
                String resolvedPackage = packageName == null ? "" : packageName.trim();
                if (resolvedPackage.isEmpty()) resolvedPackage = prefs.getString("pkg:" + safeId, "");
                if (resolvedPackage.isEmpty() && apk.isFile()) {
                    PackageInfo archive = context.getPackageManager().getPackageArchiveInfo(apk.getAbsolutePath(), 0);
                    if (archive != null && archive.packageName != null) {
                        resolvedPackage = archive.packageName;
                        prefs.edit().putString("pkg:" + safeId, resolvedPackage).apply();
                    }
                } else if (!resolvedPackage.isEmpty()) {
                    prefs.edit().putString("pkg:" + safeId, resolvedPackage).apply();
                }
                downloaded = isValidDownloadedApk(apk, resolvedPackage);
                if (!downloaded && apk.exists()) apk.delete();
                result.put("appId", appId);
                result.put("packageName", resolvedPackage);
                result.put("downloaded", downloaded);
                result.put("downloadedBytes", downloaded ? apk.length() : 0);
                result.put("installed", false);
                result.put("versionName", "");
                result.put("launchable", false);
                if (resolvedPackage.matches("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+")) {
                    try {
                        PackageInfo info = context.getPackageManager().getPackageInfo(resolvedPackage, 0);
                        String installedVersion = info.versionName == null ? "" : info.versionName;
                        result.put("installed", true);
                        result.put("versionName", installedVersion);
                        result.put("launchable", context.getPackageManager().getLaunchIntentForPackage(resolvedPackage) != null);
                        if (version != null && !version.isEmpty() && installedVersion.equals(version)) {
                            if (apk.exists()) apk.delete();
                            result.put("downloaded", false);
                            result.put("downloadedBytes", 0);
                        }
                    } catch (PackageManager.NameNotFoundException ignored) { }
                }
            } catch (Exception ignored) { }
            sendJs("onDahabAppStatus", result);
        }

        public void startApkDownload(String urlText, String appId, String packageName, String version) {
            Uri downloadUri = null;
            try {
                if (urlText != null) downloadUri = Uri.parse(urlText);
            } catch (Exception ignored) { }
            if (downloadUri == null ||
                !"https".equalsIgnoreCase(downloadUri.getScheme()) ||
                !"dahab-play.zozosa03.workers.dev".equalsIgnoreCase(downloadUri.getHost()) ||
                downloadUri.getPort() != -1 && downloadUri.getPort() != 443 ||
                downloadUri.getUserInfo() != null ||
                appId == null || !appId.matches("[0-9a-fA-F-]{36}") ||
                !("/api/apps/" + appId + "/download").equals(downloadUri.getPath())) {
                JSONObject error = new JSONObject();
                try { error.put("appId", appId); error.put("error", "رابط التنزيل غير موثوق"); } catch (Exception ignored) { }
                sendJs("onDahabNativeDownloadProgress", error);
                return;
            }
            activity.apkExecutor.execute(() -> {
                HttpURLConnection connection = null;
                File target = apkFile(appId, version);
                if (target.isFile() && target.length() > 0) {
                    if (isValidDownloadedApk(target, packageName)) {
                        JSONObject existing = new JSONObject();
                        try {
                            existing.put("appId", appId);
                            existing.put("received", target.length());
                            existing.put("total", target.length());
                            existing.put("done", true);
                        } catch (Exception ignored) { }
                        sendJs("onDahabNativeDownloadProgress", existing);
                        return;
                    }
                    // Never offer a truncated, HTML, or mismatched APK as ready to install.
                    target.delete();
                }
                File temp = new File(target.getParentFile(), target.getName() + ".part");
                long received = 0;
                long total = -1;
                try {
                    File parent = target.getParentFile();
                    if (!parent.exists() && !parent.mkdirs()) throw new Exception("تعذر إنشاء مجلد التنزيل");
                    if (temp.exists()) temp.delete();
                    URL url = new URL(urlText);
                    connection = (HttpURLConnection) url.openConnection();
                    connection.setConnectTimeout(20000);
                    connection.setReadTimeout(30000);
                    connection.setInstanceFollowRedirects(false);
                    String cookie = CookieManager.getInstance().getCookie(urlText);
                    if (cookie != null) connection.setRequestProperty("Cookie", cookie);
                    connection.setRequestProperty("Accept", "application/vnd.android.package-archive, application/octet-stream");
                    int code = connection.getResponseCode();
                    if (code < 200 || code >= 300) throw new Exception("فشل الخادم (" + code + ")");
                    total = connection.getContentLengthLong();
                    if (total > MAX_APK_SIZE_BYTES) {
                        throw new Exception("حجم APK يتجاوز الحد المسموح (3 جيجابايت)");
                    }
                    String contentType = connection.getContentType();
                    if (contentType != null &&
                        !(contentType.toLowerCase(java.util.Locale.ROOT).contains("application/vnd.android.package-archive") ||
                          contentType.toLowerCase(java.util.Locale.ROOT).contains("application/octet-stream") ||
                          contentType.toLowerCase(java.util.Locale.ROOT).contains("application/zip"))) {
                        throw new Exception("نوع الملف الذي أعاده الخادم غير مقبول");
                    }
                    try (InputStream in = connection.getInputStream(); FileOutputStream out = new FileOutputStream(temp)) {
                        byte[] buffer = new byte[65536];
                        int count;
                        while ((count = in.read(buffer)) != -1) {
                            received += count;
                            if (received > MAX_APK_SIZE_BYTES) {
                                throw new Exception("حجم APK تجاوز الحد المسموح (3 جيجابايت)");
                            }
                            out.write(buffer, 0, count);
                            JSONObject progress = new JSONObject();
                            progress.put("appId", appId);
                            progress.put("received", received);
                            progress.put("total", total);
                            progress.put("done", false);
                            sendJs("onDahabNativeDownloadProgress", progress);
                        }
                        out.getFD().sync();
                    }
                    if (received <= 0 || (total > 0 && received != total)) {
                        throw new Exception("حجم الملف غير مكتمل؛ أُوقف التثبيت لحماية جهازك");
                    }
                    if (!isValidDownloadedApk(temp, packageName)) {
                        throw new Exception("الملف الذي وصل ليس APK صالحاً أو أن اسم الحزمة لا يطابق التطبيق؛ لم يتم حفظه للتثبيت.");
                    }
                    if (target.exists()) target.delete();
                    if (!temp.renameTo(target)) throw new Exception("تعذر حفظ ملف APK");
                    JSONObject done = new JSONObject();
                    done.put("appId", appId);
                    done.put("received", received);
                    done.put("total", total);
                    done.put("done", true);
                    sendJs("onDahabNativeDownloadProgress", done);
                } catch (Exception error) {
                    temp.delete();
                    JSONObject failed = new JSONObject();
                    try {
                        failed.put("appId", appId);
                        failed.put("received", received);
                        failed.put("total", total);
                        failed.put("error", error.getMessage() == null ? "تعذر التنزيل" : error.getMessage());
                    } catch (Exception ignored) { }
                    sendJs("onDahabNativeDownloadProgress", failed);
                } finally {
                    if (connection != null) connection.disconnect();
                }
            });
        }

        public void installDownloadedApk(String appId, String packageName, String version) {
            activity.runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
                        Intent settings = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + activity.getPackageName()));
                        activity.startActivity(settings);
                        return;
                    }
                    File apk = apkFile(appId, version);
                    if (!isValidDownloadedApk(apk, packageName)) throw new Exception("ملف APK غير موجود أو غير صالح أو لا يطابق التطبيق؛ أعد التنزيل.");
                    Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".files", apk);
                    Intent install = new Intent(Intent.ACTION_INSTALL_PACKAGE);
                    install.setData(uri);
                    install.setFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                    activity.startActivity(install);
                } catch (Exception error) {
                    JSONObject result = new JSONObject();
                    try { result.put("appId", appId); result.put("error", error.getMessage()); } catch (Exception ignored) { }
                    sendJs("onDahabNativeInstallError", result);
                }
            });
        }

        public void openInstalledApp(String packageName) {
            activity.runOnUiThread(() -> {
                try {
                    Intent launch = context.getPackageManager().getLaunchIntentForPackage(packageName);
                    if (launch != null) activity.startActivity(launch);
                } catch (Exception ignored) { }
            });
        }

        public void uninstallApp(String packageName) {
            activity.runOnUiThread(() -> {
                try {
                    Intent uninstall = new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + packageName));
                    activity.startActivity(uninstall);
                } catch (Exception ignored) { }
            });
        }

        public void pickAdhanAudio() {
            activity.runOnUiThread(() -> {
                Intent pick = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                pick.addCategory(Intent.CATEGORY_OPENABLE);
                pick.setType("audio/*");
                activity.startActivityForResult(pick, REQUEST_ADHAN_AUDIO);
            });
        }

        public boolean hasAdhanAudio() {
            File audio = new File(context.getFilesDir(), "adhan_audio");
            return audio.isFile() && audio.length() > 0;
        }

        public void previewAdhan() {
            activity.runOnUiThread(() -> {
                if (!hasAdhanAudio()) {
                    if (activity.webView != null) activity.webView.evaluateJavascript(
                        "window.onNativeAdhanPreviewResult && window.onNativeAdhanPreviewResult(false)", null);
                    return;
                }
                try {
                    Intent playback = new Intent(context, AdhanPlaybackService.class);
                    if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(playback);
                    else context.startService(playback);
                    if (activity.webView != null) activity.webView.evaluateJavascript(
                        "window.onNativeAdhanPreviewResult && window.onNativeAdhanPreviewResult(true)", null);
                } catch (Exception error) {
                    if (activity.webView != null) activity.webView.evaluateJavascript(
                        "window.onNativeAdhanPreviewResult && window.onNativeAdhanPreviewResult(false)", null);
                }
            });
        }

        public void clearAdhanAudio() {
            File audio = new File(context.getFilesDir(), "adhan_audio");
            boolean deleted = !audio.exists() || audio.delete();
            if (activity.webView != null) activity.webView.post(() -> activity.webView.evaluateJavascript(
                "window.onNativeAdhanAudioCleared && window.onNativeAdhanAudioCleared(" + deleted + ")",
                null));
        }

        public void openDateTimeSettings() {
            activity.runOnUiThread(() -> {
                try {
                    activity.startActivity(new Intent(Settings.ACTION_DATE_SETTINGS));
                } catch (ActivityNotFoundException error) {
                    try { activity.startActivity(new Intent(Settings.ACTION_SETTINGS)); }
                    catch (Exception ignored) { }
                }
            });
        }

        public void setAdhanEnabled(boolean enabled) {
            context.getSharedPreferences(PrayerScheduler.PREFS, Context.MODE_PRIVATE).edit().putBoolean("adhan_enabled", enabled).apply();
        }
        public void schedulePrayerAlarms(String json) {
            try {
                JSONObject data = new JSONObject(json);
                PrayerScheduler.saveAndSchedule(context, data);
            } catch (Exception ignored) { }
        }

        public void requestPrayerPermissions() {
            activity.runOnUiThread(() -> {
                activity.requestNotificationPermission();
                activity.requestExactAlarmPermissionIfNeeded();
            });
        }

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
    protected void onSaveInstanceState(Bundle outState) {
        if (webView != null) webView.saveState(outState);
        super.onSaveInstanceState(outState);
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        CookieManager.getInstance().flush();
        // Re-arm saved prayer alarms after returning from system settings or the installer.
        PrayerScheduler.restore(this);
        if (webView != null) {
            webView.onResume();
            webView.postDelayed(() -> webView.evaluateJavascript(
                "window.refreshDahabCurrentAppStatus && window.refreshDahabCurrentAppStatus()", null), 700);
        }
    }

    @Override
    protected void onDestroy() {
        if (pendingFileChooserCallback != null) {
            pendingFileChooserCallback.onReceiveValue(null);
            pendingFileChooserCallback = null;
        }
        CookieManager.getInstance().flush();
        if (webView != null) webView.destroy();
        super.onDestroy();
    }
}
