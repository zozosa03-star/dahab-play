package com.dahabplay.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Environment;
import android.view.Gravity;
import android.view.View;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import android.view.inputmethod.InputMethodManager;
import android.content.Context;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.widget.Button;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.text.method.HideReturnsTransformationMethod;
import android.text.method.PasswordTransformationMethod;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.io.DataOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.UUID;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class NativeStoreActivity extends Activity {
    private static final String BASE = "https://dahab-play.zozosa03.workers.dev";
    private int BG, PANEL, GOLD, TEXT, MUTED, BORDER;
    private static final int PRIMARY_TEXT = Color.rgb(32, 27, 17);
    private boolean isDarkMode = true;
    private String accountDisplayName = "حسابي";
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private String sessionCookie = "";
    private String activeCategory = "تواصل";
    private String activeView = "home";
    private String searchText = "";
    private boolean isOwner = false;
    private boolean isDeveloper = false;
    private String adminStatus = "pending_review";
    private String adminSection = "apps";
    private String adminUpdateStatus = "pending_review";
    private static final int REQUEST_UPDATE_APK = 7001;
    private String pendingUpdateAppId = "";
    private String pendingUpdateVersion = "";
    private LinearLayout root;
    private LinearLayout body;
    private ProgressBar progress;
    private TextView accountLabel;
    private JSONArray cachedApps = new JSONArray();
    private JSONArray cachedCategories = new JSONArray();
    private JSONArray cachedAds = new JSONArray();
    private LinearLayout adContainer;
    private WebView activeAdWebView;
    private final Handler adHandler = new Handler(Looper.getMainLooper());
    private int activeAdIndex = -1;
    private Runnable adRotationTask;

    @Override public void onCreate(Bundle state) {
        isDarkMode = getSharedPreferences("dahab_native", MODE_PRIVATE).getBoolean("dark_mode", true);
        setTheme(isDarkMode ? R.style.AppThemeDark : R.style.AppTheme);
        super.onCreate(state);
        applyPalette();
        updateSystemBars();
        sessionCookie = getSharedPreferences("dahab_native", MODE_PRIVATE).getString("session", "");
        buildShell();
        checkSession();
    }

    private void applyPalette() {
        if (isDarkMode) {
            BG = Color.rgb(17, 16, 14);
            PANEL = Color.rgb(31, 28, 23);
            GOLD = Color.rgb(218, 177, 78);
            TEXT = Color.rgb(247, 242, 229);
            MUTED = Color.rgb(174, 164, 143);
            BORDER = Color.rgb(65, 57, 42);
        } else {
            BG = Color.rgb(247, 245, 239);
            PANEL = Color.rgb(255, 255, 255);
            GOLD = Color.rgb(157, 111, 24);
            TEXT = Color.rgb(39, 35, 28);
            MUTED = Color.rgb(111, 103, 88);
            BORDER = Color.rgb(224, 216, 199);
        }
    }

    private void updateSystemBars() {
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        getWindow().getDecorView().setSystemUiVisibility(isDarkMode ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    }

    private void setThemeMode(boolean dark) {
        if (isDarkMode == dark) return;
        isDarkMode = dark;
        getSharedPreferences("dahab_native", MODE_PRIVATE).edit().putBoolean("dark_mode", dark).apply();
        applyPalette();
        setTheme(isDarkMode ? R.style.AppThemeDark : R.style.AppTheme);
        updateSystemBars();
        buildShell();
        renderCurrent();
    }

    private void buildShell() {
        updateSystemBars();
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        setContentView(root);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            ViewCompat.setOnApplyWindowInsetsListener(root, (view, windowInsets) -> {
                androidx.core.graphics.Insets bars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return windowInsets;
            });
            ViewCompat.requestApplyInsets(root);
        }

        LinearLayout header = new LinearLayout(this);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(dp(14), dp(10), dp(14), dp(10));
        header.setBackgroundColor(PANEL);
        Button menu = button("☰", false);
        menu.setTextSize(20);
        menu.setMinWidth(dp(48));
        menu.setOnClickListener(v -> showStoreDrawer());
        header.addView(menu, new LinearLayout.LayoutParams(dp(48), dp(48)));
        LinearLayout brandWrap = new LinearLayout(this);
        brandWrap.setOrientation(LinearLayout.VERTICAL);
        brandWrap.setPadding(dp(10), 0, dp(8), 0);
        brandWrap.addView(label("دهب بلاي", 20, GOLD, true));
        brandWrap.addView(label("اكتشف تطبيقاتك المفضلة", 10, MUTED, false));
        header.addView(brandWrap, new LinearLayout.LayoutParams(0, -2, 1));
        accountLabel = label("حسابي  ›", 13, TEXT, true);
        accountLabel.setGravity(Gravity.CENTER);
        accountLabel.setPadding(dp(10), dp(9), dp(10), dp(9));
        accountLabel.setBackground(round(BG, 18));
        accountLabel.setOnClickListener(v -> { activeView = "account"; renderCurrent(); });
        header.addView(accountLabel);
        root.addView(header);

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setIndeterminate(true);
        progress.setVisibility(View.GONE);
        root.addView(progress, new LinearLayout.LayoutParams(-1, dp(3)));

        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(16), dp(14), dp(16), dp(24));
        scroll.addView(body);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout nav = new LinearLayout(this);
        nav.setBackgroundColor(PANEL);
        nav.setPadding(dp(4), dp(6), dp(4), dp(6));
        String[][] items = {{"⌂\\nالرئيسية","home"},{"▦\\nالأقسام","catalog"},{"⇩\\nالتنزيلات","downloads"},{"▣\\nمكتبتي","library"},{"★\\nحسابي","account"}};
        for (String[] item : items) {
            Button b = button(item[0], false);
            b.setTextSize(11);
            b.setMinHeight(dp(54));
            b.setPadding(dp(2), dp(3), dp(2), dp(3));
            b.setOnClickListener(v -> {
                activeView = item[1];
                if (activeView.equals("catalog")) loadCatalog();
                else renderCurrent();
            });
            nav.addView(b, new LinearLayout.LayoutParams(0, dp(56), 1));
        }
        root.addView(nav);
        renderLoading("أهلاً بك في دهب بلاي");
    }

    private void checkSession() {
        request("GET", "/api/auth/session", null, (data, error) -> {
            if (error == null) {
                JSONObject user = data.optJSONObject("user");
                if (user != null && !user.isNull("uid")) {
                    String role = user.optString("role", "");
                    isOwner = "owner".equals(role);
                    isDeveloper = "developer".equals(role);
                    accountDisplayName = isOwner ? "مالك دهب ✦" : user.optString("display_name", "حسابي");
                    accountLabel.setText(accountDisplayName);
                } else {
                    accountDisplayName = "تسجيل الدخول";
                    accountLabel.setText(accountDisplayName);
                }
            }
            loadCatalog();
        });
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQUEST_UPDATE_APK && resultCode == RESULT_OK && data != null && data.getData() != null) {
            uploadDeveloperUpdate(data.getData(), pendingUpdateAppId, pendingUpdateVersion);
        }
    }

    private void loadCatalog() {
        setBusy(true);
        request("GET", "/api/categories", null, (cats, error) -> {
            if (error == null) cachedCategories = cats.optJSONArray("categories") == null ? new JSONArray() : cats.optJSONArray("categories");
            if (activeView.equals("home")) {
                request("GET", "/api/apps", null, (apps, appError) -> {
                    setBusy(false);
                    if (appError == null) cachedApps = apps.optJSONArray("apps") == null ? new JSONArray() : apps.optJSONArray("apps");
                    renderHome();
                });
                return;
            }
            request("GET", "/api/apps?category=" + enc(activeCategory) + "&q=" + enc(searchText), null, (data, appError) -> {
                setBusy(false);
                if (appError == null) cachedApps = data.optJSONArray("apps") == null ? new JSONArray() : data.optJSONArray("apps");
                renderCurrent();
            });
        });
    }


    private void showStoreDrawer() {
        final String[] labels = isOwner
            ? new String[]{"الرئيسية","الأقسام والتطبيقات","التنزيلات","مكتبتي","حسابي","النقاط والمكافآت","لوحة إدارة المتجر","الإعدادات"}
            : isDeveloper
            ? new String[]{"الرئيسية","الأقسام والتطبيقات","التنزيلات","مكتبتي","حسابي","النقاط والمكافآت","لوحة المطوّر","الإعدادات"}
            : new String[]{"الرئيسية","الأقسام والتطبيقات","التنزيلات","مكتبتي","حسابي","النقاط والمكافآت","الإعدادات"};
        final String[] routes = isOwner
            ? new String[]{"home","catalog","downloads","library","account","points","admin","settings"}
            : isDeveloper
            ? new String[]{"home","catalog","downloads","library","account","points","developer","settings"}
            : new String[]{"home","catalog","downloads","library","account","points","settings"};
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(18), dp(18), dp(18), dp(12));
        panel.setBackgroundColor(PANEL);
        TextView heading = label("✦ دهب بلاي", 23, GOLD, true);
        panel.addView(heading);
        panel.addView(label(accountDisplayName + "  •  عضوية برونزية", 13, MUTED, false), spaced());
        AlertDialog drawer = new AlertDialog.Builder(this).setView(panel).create();
        for (int i = 0; i < labels.length; i++) {
            final String route = routes[i];
            Button item = button(labels[i] + "  ←", false);
            item.setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
            item.setOnClickListener(v -> {
                drawer.dismiss();
                activeView = route;
                if ("catalog".equals(route)) loadCatalog(); else renderCurrent();
            });
            panel.addView(item, spacedSmall());
        }
        drawer.show();
        if (drawer.getWindow() != null) {
            drawer.getWindow().setBackgroundDrawableResource(android.R.color.transparent);
            drawer.getWindow().setLayout(getResources().getDisplayMetrics().widthPixels * 9 / 10, -2);
            drawer.getWindow().setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
        }
    }

    private void renderAccount() {
        body.removeAllViews();
        body.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        body.addView(label("حسابي", 23, GOLD, true));
        LinearLayout profile = new LinearLayout(this);
        profile.setOrientation(LinearLayout.VERTICAL);
        profile.setPadding(dp(18), dp(18), dp(18), dp(18));
        profile.setBackground(round(PANEL, 18));
        profile.addView(label("◉  " + accountDisplayName, 19, TEXT, true));
        profile.addView(label("المستوى: برونزي", 15, GOLD, true), spaced());
        profile.addView(label("ملفك ومكافآتك في دهب بلاي", 12, MUTED, false), spacedSmall());
        body.addView(profile, spaced());
        if (sessionCookie.isEmpty()) {
            body.addView(label("سجّل الدخول للوصول إلى رصيدك ومكتبتك ومزايا حسابك.", 13, MUTED, false), spaced());
            body.addView(actionButton("تسجيل الدخول أو إنشاء حساب", true, v -> showAuthDialog()), spaced());
        } else {
            body.addView(actionButton("رصيد النقاط والمستوى", true, v -> { activeView = "points"; renderCurrent(); }), spaced());
            body.addView(actionButton("مكتبتي", false, v -> { activeView = "library"; renderCurrent(); }), spaced());
            body.addView(actionButton("تسجيل الخروج", false, v -> logout()), spaced());
        }
        body.addView(actionButton("الإعدادات", false, v -> { activeView = "settings"; renderCurrent(); }), spaced());
    }

    private void renderCurrent() {
        if (!activeView.equals("home")) stopAdRotation();
        if (activeView.equals("home")) { loadCatalog(); return; }
        if (activeView.equals("account")) { renderAccount(); return; }
        if (activeView.equals("catalog")) { renderCatalog(); return; }
        if (activeView.equals("downloads")) { renderDownloads(); return; }
        if (activeView.equals("library")) { loadLibrary(); return; }
        if (activeView.equals("points")) { loadPoints(); return; }
        if (activeView.equals("admin")) { renderAdmin(); return; }
        if (activeView.equals("developer")) { renderDeveloper(); return; }
        renderSettings();
    }

    private void renderHome() {
        stopAdRotation();
        body.removeAllViews();
        body.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        LinearLayout hero = new LinearLayout(this);
        hero.setOrientation(LinearLayout.VERTICAL);
        hero.setPadding(dp(18), dp(20), dp(18), dp(20));
        hero.setBackground(round(PANEL, 20));
        hero.addView(label("متجر دهب بلاي", 25, GOLD, true));
        hero.addView(label("كل تطبيقاتك وألعابك المفضلة بمكان واحد", 14, TEXT, false), spacedSmall());
        Button browse = button("اكتشف المتجر  ←", true);
        browse.setOnClickListener(v -> { activeView = "catalog"; loadCatalog(); });
        hero.addView(browse, spaced());
        body.addView(hero);

        EditText search = new EditText(this);
        search.setSingleLine(true);
        search.setTextColor(TEXT);
        search.setHintTextColor(MUTED);
        search.setHint("ابحث عن تطبيق أو لعبة...");
        search.setText(searchText);
        search.setGravity(Gravity.RIGHT | Gravity.CENTER_VERTICAL);
        search.setPadding(dp(16), 0, dp(16), 0);
        search.setBackground(round(PANEL, 14));
        body.addView(search, spaced());
        Button searchButton = button("بحث", true);
        searchButton.setOnClickListener(v -> {
            searchText = search.getText().toString().trim();
            activeView = "catalog";
            ((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(search.getWindowToken(), 0);
            loadCatalog();
        });
        body.addView(searchButton, spacedSmall());

        body.addView(label("تصفّح حسب القسم", 19, TEXT, true), spaced());
        body.addView(buildCategoryChips(), spacedSmall());

        adContainer = new LinearLayout(this);
        adContainer.setOrientation(LinearLayout.VERTICAL);
        adContainer.setPadding(dp(12), dp(12), dp(12), dp(12));
        adContainer.setBackground(round(PANEL, 16));
        body.addView(adContainer, new LinearLayout.LayoutParams(-1, dp(220)));
        loadAds();

        body.addView(label("مختارات المتجر", 20, GOLD, true), spaced());
        int shown = 0;
        for (int i = 0; i < cachedApps.length() && shown < 8; i++) {
            JSONObject app = cachedApps.optJSONObject(i);
            if (app != null) { addAppCard(app); shown++; }
        }
        if (shown == 0) body.addView(label("نعمل على تجهيز التطبيقات المنشورة لتظهر هنا.", 13, MUTED, false), spaced());
        Button allApps = button("عرض كل التطبيقات والألعاب", false);
        allApps.setOnClickListener(v -> { activeView = "catalog"; loadCatalog(); });
        body.addView(allApps, spaced());
    }

    private HorizontalScrollView buildCategoryChips() {
        HorizontalScrollView categories = new HorizontalScrollView(this);
        categories.setHorizontalScrollBarEnabled(false);
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        if (cachedCategories != null && cachedCategories.length() > 0) {
            for (int i = 0; i < cachedCategories.length(); i++) {
                JSONObject item = cachedCategories.optJSONObject(i);
                if (item == null) continue;
                String category = item.optString("name", "").trim();
                if (category.isEmpty()) continue;
                Button chip = button(category, category.equals(activeCategory));
                chip.setOnClickListener(v -> {
                    activeCategory = category;
                    activeView = "catalog";
                    loadCatalog();
                });
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(42));
                lp.setMargins(0, 0, dp(8), 0);
                row.addView(chip, lp);
            }
        } else {
            String[] defaults = {"تواصل","ألعاب","أدوات","تعليم","تعديل","ترفيه","كتب","تسوق","خدمات","سفر","رياضة"};
            for (String category : defaults) {
                Button chip = button(category, category.equals(activeCategory));
                chip.setOnClickListener(v -> {
                    activeCategory = category;
                    activeView = "catalog";
                    loadCatalog();
                });
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, dp(42));
                lp.setMargins(0, 0, dp(8), 0);
                row.addView(chip, lp);
            }
        }
        categories.addView(row);
        categories.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        return categories;
    }

    private void renderCatalog() {
        stopAdRotation();
        body.removeAllViews();
        body.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        body.addView(label("الأقسام والتطبيقات", 22, GOLD, true));
        EditText search = new EditText(this);
        search.setSingleLine(true);
        search.setTextColor(TEXT);
        search.setHintTextColor(MUTED);
        search.setHint("ابحث داخل الأقسام عن تطبيق أو لعبة...");
        search.setText(searchText);
        search.setPadding(dp(14), 0, dp(14), 0);
        search.setBackground(round(PANEL, 14));
        body.addView(search, spaced());
        Button searchButton = button("بحث", true);
        searchButton.setOnClickListener(v -> {
            searchText = search.getText().toString().trim();
            ((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(search.getWindowToken(), 0);
            loadCatalog();
        });
        body.addView(searchButton, spacedSmall());
        body.addView(buildCategoryChips(), spaced());
        body.addView(label("قسم " + activeCategory, 18, GOLD, true), spaced());
        if (cachedApps.length() == 0) {
            body.addView(label("لا توجد تطبيقات منشورة في هذا القسم حالياً.", 14, MUTED, false), spaced());
        }
        for (int i = 0; i < cachedApps.length(); i++) {
            JSONObject app = cachedApps.optJSONObject(i);
            if (app != null) addAppCard(app);
        }
    }

    private void loadAds() {
        request("GET", "/api/ads", null, (data, error) -> {
            if (!activeView.equals("home") || adContainer == null) return;
            cachedAds = error == null && data.optJSONArray("ads") != null
                ? data.optJSONArray("ads") : new JSONArray();
            if (cachedAds.length() == 0) {
                stopAdRotation();
                adContainer.removeAllViews();
                adContainer.addView(label("لا توجد إعلانات منشورة حالياً.", 14, MUTED, false));
                return;
            }
            activeAdIndex = cachedAds.length() > 1
                ? (int)(Math.random() * cachedAds.length()) : 0;
            showAd(activeAdIndex);
            scheduleAdRotation();
        });
    }

    private void showAd(int index) {
        if (!activeView.equals("home") || adContainer == null) return;
        JSONObject ad = cachedAds.optJSONObject(index);
        if (ad == null) return;
        String html = ad.optString("html_code", "");
        if (html.trim().isEmpty()) return;

        if (activeAdWebView != null) {
            activeAdWebView.stopLoading();
            activeAdWebView.destroy();
            activeAdWebView = null;
        }
        adContainer.removeAllViews();
        adContainer.addView(label(ad.optString("title", "إعلان"), 14, GOLD, true), spacedSmall());

        WebView web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setDomStorageEnabled(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportMultipleWindows(false);
        web.setBackgroundColor(PANEL);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                try {
                    Uri target = Uri.parse(url);
                    if ("https".equalsIgnoreCase(target.getScheme())) openUrl(url);
                } catch (Exception ignored) { }
                return true;
            }
        });
        activeAdWebView = web;
        adContainer.addView(web, new LinearLayout.LayoutParams(-1, dp(215)));
        web.loadDataWithBaseURL(BASE + "/", html, "text/html", "UTF-8", null);
    }

    private void scheduleAdRotation() {
        stopAdRotation();
        if (cachedAds.length() < 2 || !activeView.equals("home")) return;
        adRotationTask = new Runnable() {
            @Override public void run() {
                if (!activeView.equals("home") || cachedAds.length() < 2) return;
                activeAdIndex = (activeAdIndex + 1) % cachedAds.length();
                showAd(activeAdIndex);
                adHandler.postDelayed(this, 10000);
            }
        };
        adHandler.postDelayed(adRotationTask, 10000);
    }

    private void stopAdRotation() {
        if (adRotationTask != null) {
            adHandler.removeCallbacks(adRotationTask);
            adRotationTask = null;
        }
    }

    private void addAppCard(JSONObject app) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.HORIZONTAL);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(dp(14), dp(14), dp(14), dp(14));
        card.setBackground(round(PANEL, 17));
        card.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        TextView appIcon = label("✦", 25, GOLD, true);
        appIcon.setGravity(Gravity.CENTER);
        appIcon.setBackground(round(BG, 14));
        card.addView(appIcon, new LinearLayout.LayoutParams(dp(54), dp(54)));
        LinearLayout info = new LinearLayout(this);
        info.setOrientation(LinearLayout.VERTICAL);
        info.setPadding(dp(12), 0, dp(8), 0);
        TextView name = label(app.optString("name", "تطبيق"), 16, TEXT, true);
        info.addView(name);
        TextView details = label(app.optString("category", "") + "  •  " + app.optString("developer", "مطور"), 11, GOLD, false);
        info.addView(details, spacedSmall());
        TextView desc = label(app.optString("description", ""), 12, MUTED, false);
        desc.setMaxLines(2);
        info.addView(desc, spacedSmall());
        card.addView(info, new LinearLayout.LayoutParams(0, -2, 1));
        Button open = button("عرض", true);
        open.setTextSize(12);
        open.setMinWidth(dp(64));
        open.setOnClickListener(v -> showAppDetails(app));
        card.addView(open);
        body.addView(card, spaced());
    }

    private void showAppDetails(JSONObject app) {
        String source = app.optString("source_url", "");
        String download = app.optString("download_url", "");
        boolean officialDirect = "official_direct".equals(app.optString("source_kind", ""))
            && source.startsWith("https://");
        String sourceExplanation = officialDirect
            ? "رابط تنزيل مباشر من خوادم الشركة الناشرة؛ دهب بلاي لا يستضيف الملف ولا يعيد توزيعه."
            : app.optString("source_reason", "التنزيل غير متاح حالياً.");
        String message = app.optString("description", "") + "\n\nالإصدار: " + app.optString("version", "غير محدد")
            + "\nالمطور: " + app.optString("developer", "غير محدد")
            + "\n\n" + (download.isEmpty() ? sourceExplanation : "ملف التنزيل متاح من دهب بلاي.");
        if (!source.isEmpty() && !download.isEmpty()) message += "\\n\\nالمصدر الرسمي: " + source;
        AlertDialog.Builder dialog = new AlertDialog.Builder(this)
            .setTitle(app.optString("name", "تفاصيل التطبيق"))
            .setMessage(message)
            .setNegativeButton("إغلاق", null);
        if (!download.isEmpty()) dialog.setPositiveButton("تنزيل APK", (d,w) -> enqueueVerifiedDownload(app, download));
        else if (officialDirect) dialog.setPositiveButton("تنزيل من خوادم الشركة", (d,w) -> openUrl(source));
        else if (!source.isEmpty()) dialog.setPositiveButton("فتح الموقع الرسمي", (d,w) -> openUrl(source));
        if (!app.optString("id", "").isEmpty()) dialog.setNeutralButton("حفظ بمكتبتي", (d,w) -> saveToLibrary(app));
        dialog.show();
    }

    private void enqueueVerifiedDownload(JSONObject app, String relativePath) {
        // Accept only the store's verified APK endpoint, never arbitrary URLs.
        if (!relativePath.startsWith("/api/apps/") || relativePath.contains("..") || relativePath.contains("\\")) {
            Toast.makeText(this, "رابط التنزيل غير صالح.", Toast.LENGTH_LONG).show();
            return;
        }
        try {
            Uri uri = Uri.parse(BASE + relativePath);
            if (!"https".equals(uri.getScheme()) || !"dahab-play.zozosa03.workers.dev".equals(uri.getHost())) {
                Toast.makeText(this, "مصدر التنزيل غير موثوق.", Toast.LENGTH_LONG).show();
                return;
            }
            DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            if (manager == null) throw new IllegalStateException("download_manager_unavailable");
            String appName = app.optString("name", "Dahab Play").replaceAll("[^\\p{L}\\p{N}._ -]", "").trim();
            if (appName.isEmpty()) appName = "Dahab-Play";
            DownloadManager.Request request = new DownloadManager.Request(uri);
            request.setTitle(appName + ".apk");
            request.setDescription("تنزيل موثّق من دهب بلاي");
            request.setMimeType("application/vnd.android.package-archive");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(false);
            if (!sessionCookie.isEmpty()) request.addRequestHeader("Cookie", sessionCookie);
            request.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS,
                "dahabplay-" + System.currentTimeMillis() + ".apk");
            long downloadId = manager.enqueue(request);
            rememberDownload(downloadId);
            Toast.makeText(this, "بدأ التنزيل. يمكنك متابعة حالته من قسم التنزيلات.", Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, "تعذر بدء التنزيل. حاول مرة ثانية.", Toast.LENGTH_LONG).show();
        }
    }

    private static final String DOWNLOAD_HISTORY_KEY = "download_history_ids";

    private void rememberDownload(long id) {
        Set<String> ids = new HashSet<>(getSharedPreferences("dahab_native", MODE_PRIVATE)
            .getStringSet(DOWNLOAD_HISTORY_KEY, new HashSet<>()));
        ids.add(String.valueOf(id));
        getSharedPreferences("dahab_native", MODE_PRIVATE).edit()
            .putStringSet(DOWNLOAD_HISTORY_KEY, ids).apply();
    }

    private void forgetDownload(long id) {
        Set<String> ids = new HashSet<>(getSharedPreferences("dahab_native", MODE_PRIVATE)
            .getStringSet(DOWNLOAD_HISTORY_KEY, new HashSet<>()));
        ids.remove(String.valueOf(id));
        getSharedPreferences("dahab_native", MODE_PRIVATE).edit()
            .putStringSet(DOWNLOAD_HISTORY_KEY, ids).apply();
    }

    private void renderDownloads() {
        body.removeAllViews();
        body.addView(label("التنزيلات", 22, GOLD, true));
        body.addView(label("تابع حالة ملفات APK التي بدأت تنزيلها من دهب بلاي على هذا الجهاز.", 13, MUTED, false), spaced());
        body.addView(actionButton("تحديث الحالات", false, v -> renderDownloads()), spacedSmall());
        Set<String> ids = new HashSet<>(getSharedPreferences("dahab_native", MODE_PRIVATE)
            .getStringSet(DOWNLOAD_HISTORY_KEY, new HashSet<>()));
        if (ids.isEmpty()) {
            body.addView(label("لا توجد تنزيلات مسجلة بعد. عند تنزيل تطبيق سيظهر هنا.", 14, MUTED, false), spaced());
            return;
        }
        DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
        if (manager == null) {
            body.addView(label("مدير التنزيلات غير متاح على هذا الجهاز.", 14, MUTED, false), spaced());
            return;
        }
        java.util.ArrayList<Long> stale = new java.util.ArrayList<>();
        for (String value : ids) {
            long id;
            try { id = Long.parseLong(value); } catch (Exception ignored) { continue; }
            DownloadManager.Query query = new DownloadManager.Query().setFilterById(id);
            try (Cursor cursor = manager.query(query)) {
                if (cursor == null || !cursor.moveToFirst()) {
                    stale.add(id);
                    continue;
                }
                int status = cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long downloaded = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long total = cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                String title = cursor.getString(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TITLE));
                String state;
                if (status == DownloadManager.STATUS_SUCCESSFUL) state = "اكتمل التنزيل";
                else if (status == DownloadManager.STATUS_FAILED) state = "فشل التنزيل (رمز " + cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)) + ")";
                else if (status == DownloadManager.STATUS_PAUSED) state = "متوقف مؤقتاً";
                else if (status == DownloadManager.STATUS_PENDING) state = "بانتظار البدء";
                else state = "جارٍ التنزيل";
                LinearLayout card = new LinearLayout(this);
                card.setOrientation(LinearLayout.VERTICAL);
                card.setPadding(dp(12), dp(12), dp(12), dp(12));
                card.setBackground(round(PANEL, 12));
                TextView name = label(title == null ? "ملف APK" : title, 15, TEXT, true);
                card.addView(name);
                card.addView(label(state, 13, status == DownloadManager.STATUS_FAILED ? 0xFFFF7777 : GOLD, false), spacedSmall());
                if (total > 0) {
                    int percent = (int) Math.max(0, Math.min(100, downloaded * 100 / total));
                    ProgressBar bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
                    bar.setMax(100);
                    bar.setProgress(percent);
                    card.addView(bar, spacedSmall());
                    card.addView(label(percent + "%  •  " + android.text.format.Formatter.formatFileSize(this, downloaded)
                        + " من " + android.text.format.Formatter.formatFileSize(this, total), 12, MUTED, false));
                } else if (status != DownloadManager.STATUS_SUCCESSFUL && status != DownloadManager.STATUS_FAILED) {
                    card.addView(label(android.text.format.Formatter.formatFileSize(this, downloaded) + " تم تنزيله", 12, MUTED, false));
                }
                if (status == DownloadManager.STATUS_SUCCESSFUL) {
                    card.addView(actionButton("فتح ملف APK", true, v -> {
                        try {
                            Uri fileUri = manager.getUriForDownloadedFile(id);
                            if (fileUri == null) throw new IllegalStateException("missing_download_uri");
                            Intent open = new Intent(Intent.ACTION_VIEW);
                            open.setDataAndType(fileUri, "application/vnd.android.package-archive");
                            open.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(open);
                        } catch (Exception e) {
                            Toast.makeText(this, "تعذر فتح الملف. يمكنك العثور عليه في مجلد تنزيلات دهب بلاي.", Toast.LENGTH_LONG).show();
                        }
                    }), spacedSmall());
                }
                card.addView(actionButton("إزالة من السجل", false, v -> {
                    new AlertDialog.Builder(this).setTitle("إزالة التنزيل")
                        .setMessage("هل تريد إزالة هذا الملف من سجل التنزيلات وحذف الملف المحلي؟")
                        .setNegativeButton("إلغاء", null)
                        .setPositiveButton("إزالة", (dialog, which) -> {
                            manager.remove(id);
                            forgetDownload(id);
                            renderDownloads();
                        }).show();
                }), spacedSmall());
                body.addView(card, spaced());
            } catch (Exception e) {
                stale.add(id);
            }
        }
        for (Long id : stale) forgetDownload(id);
        if (body.getChildCount() == 3) {
            body.addView(label("لا توجد تنزيلات نشطة أو مكتملة محفوظة في سجل النظام.", 13, MUTED, false), spaced());
        }
    }

    private void saveToLibrary(JSONObject app) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("app_id", app.optString("id", ""));
            request("POST", "/api/account/library", payload, (data, error) -> {
                if (error != null) Toast.makeText(this, error, Toast.LENGTH_LONG).show();
                else Toast.makeText(this, data.optString("message", "تم حفظ التطبيق في مكتبتك."), Toast.LENGTH_SHORT).show();
            });
        } catch (Exception e) {
            Toast.makeText(this, "تعذر حفظ التطبيق حالياً.", Toast.LENGTH_SHORT).show();
        }
    }

    private void loadLibrary() {
        setBusy(true);
        request("GET", "/api/account/library", null, (data,error) -> {
            setBusy(false);
            body.removeAllViews();
            body.addView(label("مكتبتي", 22, GOLD, true));
            JSONArray apps = data.optJSONArray("apps");
            if (error != null) body.addView(label(error, 14, MUTED, false), spaced());
            else if (apps == null || apps.length() == 0) body.addView(label("لم تحفظ أي تطبيق بعد.", 14, MUTED, false), spaced());
            else for(int i=0;i<apps.length();i++) {
                JSONObject a=apps.optJSONObject(i);
                if(a!=null) body.addView(label(a.optString("name") + "  •  " + a.optString("version",""),16,TEXT,true), spaced());
            }
        });
    }

    private void loadPoints() {
        setBusy(true);
        request("GET", "/api/points", null, (data,error) -> {
            setBusy(false);
            body.removeAllViews();
            body.addView(label("نقاط دهب", 22, GOLD, true));
            if(error!=null) {
                body.addView(label(error,14,MUTED,false), spaced());
                body.addView(actionButton("تسجيل الدخول",true, v -> showAuthDialog()), spaced());
                return;
            }
            int balance=data.optInt("balance",0);
            body.addView(label("رصيدك: " + balance + " نقطة", 25, TEXT, true), spaced());
            body.addView(label("مستواك: " + data.optString("level","برونزي"),18,GOLD,true), spacedSmall());
            JSONObject levels=data.optJSONObject("levels");
            String next=data.optString("next_level","");
            if(!next.isEmpty() && levels!=null) {
                int start=levels.optInt("bronze_points",0);
                if("فضي".equals(data.optString("level"))) start=levels.optInt("silver_points",0);
                else if("ذهبي".equals(data.optString("level"))) start=levels.optInt("gold_points",0);
                int target=data.optInt("next_level_points",balance);
                ProgressBar progressBar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
                progressBar.setMax(100);
                progressBar.setProgress(target<=start?100:Math.max(0,Math.min(100,(balance-start)*100/(target-start))));
                body.addView(progressBar,new LinearLayout.LayoutParams(-1,dp(9)));
                body.addView(label("التقدم نحو " + next + ": " + balance + " / " + target,12,MUTED,false),spacedSmall());
            } else if ("جوهري".equals(data.optString("level"))) {
                body.addView(label("المستوى الحصري لحساب المالك ✦",13,MUTED,false),spacedSmall());
            }
            body.addView(label("عروض التحميل والمكافآت",18,GOLD,true),spaced());
            JSONArray offers=data.optJSONArray("offers");
            if(offers==null || offers.length()==0) body.addView(label("لا توجد عروض متاحة حالياً.",13,MUTED,false),spacedSmall());
            else for(int i=0;i<offers.length();i++) {
                JSONObject offer=offers.optJSONObject(i);
                if(offer==null) continue;
                LinearLayout card=new LinearLayout(this);
                card.setOrientation(LinearLayout.VERTICAL);
                card.setPadding(dp(13),dp(12),dp(13),dp(12));
                card.setBackground(round(PANEL,14));
                card.addView(label(offer.optString("title","عرض نقاط"),16,TEXT,true));
                card.addView(label(offer.optString("app_name","تطبيق"),13,GOLD,false),spacedSmall());
                card.addView(label(offer.optString("description",""),13,MUTED,false),spacedSmall());
                card.addView(label("مكافأة إكمال التنزيل: +" + offer.optInt("points",0) + " نقطة",14,GOLD,true),spacedSmall());
                JSONObject offerApp=new JSONObject();
                try { offerApp.put("id",offer.optString("app_id","")); offerApp.put("name",offer.optString("app_name","Dahab Play")); } catch(Exception ignored) {}
                String offerId=offer.optString("id","");
                card.addView(actionButton("تنزيل وإكمال العرض",true,v -> enqueueVerifiedDownload(offerApp,"/api/apps/"+offerApp.optString("id")+"/download?offer_id="+enc(offerId))),spaced());
                body.addView(card,spaced());
            }
            body.addView(label("سجل النقاط",18,GOLD,true),spaced());
            JSONArray history=data.optJSONArray("history");
            if(history!=null && history.length()>0) for(int i=0;i<history.length();i++) {
                JSONObject item=history.optJSONObject(i);
                if(item!=null) body.addView(label((item.optInt("delta")>0?"+":"")+item.optInt("delta")+" نقطة  •  "+("reward_offer".equals(item.optString("reason"))?"عرض مكافأة":item.optString("reason","")),14,MUTED,false),spacedSmall());
            } else body.addView(label("لا يوجد سجل نقاط بعد.",13,MUTED,false),spacedSmall());
        });
    }

    private void renderSettings() {
        body.removeAllViews();
        body.addView(label("الإعدادات",22,GOLD,true));
        body.addView(label("إعدادات الحساب والتطبيق",14,MUTED,false), spaced());
        body.addView(label("المظهر",18,GOLD,true), spaced());
        body.addView(label("اختر المظهر الذي تفضله، وسيُحفظ اختيارك على هذا الهاتف.",13,MUTED,false), spacedSmall());
        LinearLayout themeOptions = new LinearLayout(this);
        themeOptions.setOrientation(LinearLayout.HORIZONTAL);
        Button darkMode = button(isDarkMode ? "الوضع الليلي ✓" : "الوضع الليلي", isDarkMode);
        Button lightMode = button(!isDarkMode ? "الوضع النهاري ✓" : "الوضع النهاري", !isDarkMode);
        darkMode.setOnClickListener(v -> setThemeMode(true));
        lightMode.setOnClickListener(v -> setThemeMode(false));
        themeOptions.addView(darkMode, new LinearLayout.LayoutParams(0, dp(48), 1));
        themeOptions.addView(lightMode, new LinearLayout.LayoutParams(0, dp(48), 1));
        body.addView(themeOptions, spaced());
        body.addView(actionButton("الحساب / تسجيل الدخول",true, v -> showAuthDialog()), spaced());
        if (isOwner) body.addView(actionButton("إدارة المتجر ومراجعة التطبيقات",true, v -> { activeView="admin"; adminSection="apps"; renderAdmin(); }), spaced());
        if (isDeveloper) body.addView(actionButton("لوحة المطوّر وتطبيقاتي",true, v -> { activeView="developer"; renderDeveloper(); }), spaced());
        body.addView(actionButton("الأذان والتنبيهات",false, v -> startActivity(new Intent(this, NativePrayerActivity.class))), spaced());
        body.addView(actionButton("تسجيل الخروج",false, v -> logout()), spaced());
        body.addView(label("إعدادات الصلاة والأذان تعمل الآن من شاشة Android أصلية.",13,MUTED,false), spaced());
    }


    private void renderDeveloper() {
        if (!isDeveloper) { activeView = "settings"; renderSettings(); return; }
        setBusy(true);
        request("GET", "/api/developer/apps", null, (data,error) -> {
            setBusy(false);
            body.removeAllViews();
            body.addView(label("لوحة المطوّر",22,GOLD,true));
            body.addView(label("تطبيقاتك وحالة مراجعتها في دهب بلاي",13,MUTED,false), spaced());
            body.addView(actionButton("تحديث القائمة",false, v -> renderDeveloper()), spacedSmall());
            if (error != null) {
                body.addView(label(error,14,MUTED,false), spaced());
                return;
            }
            JSONArray apps = data.optJSONArray("apps");
            if (apps == null || apps.length() == 0) {
                body.addView(label("ما عندك تطبيقات مسجلة حالياً.",15,MUTED,false), spaced());
                return;
            }
            for (int i=0; i<apps.length(); i++) {
                JSONObject app = apps.optJSONObject(i);
                if (app == null) continue;
                String status = app.optString("status","");
                String statusLabel = "approved".equals(status) ? "منشور"
                    : "pending_review".equals(status) ? "بانتظار مراجعة الإدارة"
                    : "rejected".equals(status) ? "مرفوض"
                    : "suspended".equals(status) ? "موقوف" : status;
                LinearLayout card = new LinearLayout(this);
                card.setOrientation(LinearLayout.VERTICAL);
                card.setPadding(dp(14),dp(12),dp(14),dp(12));
                card.setBackground(round(PANEL,14));
                card.addView(label(app.optString("name","تطبيق بدون اسم"),17,TEXT,true));
                card.addView(label("الإصدار: "+app.optString("version","—"),13,GOLD,false), spacedSmall());
                card.addView(label("الحالة: "+statusLabel,13,MUTED,false), spacedSmall());
                if ("approved".equals(status)) {
                    card.addView(actionButton("رفع تحديث APK",true,v -> chooseDeveloperUpdate(app.optString("id",""))),spaced());
                }
                body.addView(card,spaced());
            }
        });
    }

    private void chooseDeveloperUpdate(String appId) {
        if (!isDeveloper || appId == null || appId.isEmpty()) return;
        EditText version = field("رقم الإصدار الجديد");
        new AlertDialog.Builder(this).setTitle("رفع تحديث التطبيق").setMessage("أدخل رقم الإصدار الجديد، ثم اختر ملف APK.")
            .setView(version).setPositiveButton("اختيار ملف APK",(dialog,which)->{
                String value=version.getText().toString().trim();
                if(value.isEmpty()){Toast.makeText(this,"أدخل رقم الإصدار أولاً.",Toast.LENGTH_LONG).show();return;}
                pendingUpdateAppId=appId;
                pendingUpdateVersion=value;
                Intent picker=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                picker.addCategory(Intent.CATEGORY_OPENABLE);
                picker.setType("application/vnd.android.package-archive");
                picker.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                try{startActivityForResult(picker,REQUEST_UPDATE_APK);}
                catch(Exception e){Toast.makeText(this,"تعذر فتح مدير الملفات.",Toast.LENGTH_LONG).show();}
            }).setNegativeButton("إلغاء",null).show();
    }

    private String getDisplayName(Uri uri) {
        Cursor cursor=null;
        try {
            cursor=getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null);
            if(cursor!=null && cursor.moveToFirst()){
                int index=cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if(index>=0)return cursor.getString(index);
            }
        } catch(Exception ignored) {
        } finally { if(cursor!=null)cursor.close(); }
        return "update.apk";
    }

    private void uploadDeveloperUpdate(Uri uri,String appId,String version) {
        if(!isDeveloper || appId==null || appId.isEmpty() || version==null || version.trim().isEmpty()) return;
        setBusy(true);
        io.execute(()->{
            HttpURLConnection connection=null;
            String failure=null;
            JSONObject result=new JSONObject();
            try {
                String fileName=getDisplayName(uri).replaceAll("[^A-Za-z0-9._-]","_");
                if(!fileName.toLowerCase().endsWith(".apk")) throw new IllegalArgumentException("اختر ملفاً بامتداد APK.");
                String boundary="----DahabPlay"+UUID.randomUUID().toString().replace("-","");
                URL url=new URL(BASE+"/api/developer/apps/"+appId+"/updates");
                connection=(HttpURLConnection)url.openConnection();
                connection.setRequestMethod("POST");
                connection.setConnectTimeout(20000);
                connection.setReadTimeout(120000);
                connection.setDoOutput(true);
                connection.setChunkedStreamingMode(64*1024);
                connection.setRequestProperty("Accept","application/json");
                connection.setRequestProperty("Content-Type","multipart/form-data; boundary="+boundary);
                if(!sessionCookie.isEmpty())connection.setRequestProperty("Cookie",sessionCookie);
                try(DataOutputStream out=new DataOutputStream(connection.getOutputStream())){
                    writeMultipartField(out,boundary,"version",version);
                    out.writeBytes("--"+boundary+"\r\n");
                    out.writeBytes("Content-Disposition: form-data; name=\"apk\"; filename=\""+fileName.replace("\"","")+"\"\r\n");
                    out.writeBytes("Content-Type: application/vnd.android.package-archive\r\n\r\n");
                    InputStream input=getContentResolver().openInputStream(uri);
                    if(input==null)throw new IllegalArgumentException("تعذر قراءة ملف APK.");
                    try(InputStream in=input){
                        byte[] buffer=new byte[8192];int count;long total=0;
                        while((count=in.read(buffer))!=-1){
                            total+=count;
                            if(total>100L*1024L*1024L)throw new IllegalArgumentException("حجم APK يتجاوز 100 ميغابايت.");
                            out.write(buffer,0,count);
                        }
                    }
                    out.writeBytes("\r\n--"+boundary+"--\r\n");
                    out.flush();
                }
                String setCookie=connection.getHeaderField("Set-Cookie");
                if(setCookie!=null && setCookie.contains("=")){
                    sessionCookie=setCookie.split(";",2)[0];
                    getSharedPreferences("dahab_native",MODE_PRIVATE).edit().putString("session",sessionCookie).apply();
                }
                int status=connection.getResponseCode();
                InputStream stream=status>=400?connection.getErrorStream():connection.getInputStream();
                if(stream!=null){
                    BufferedReader reader=new BufferedReader(new InputStreamReader(stream,"UTF-8"));
                    StringBuilder responseText=new StringBuilder();String line;
                    while((line=reader.readLine())!=null)responseText.append(line);
                    reader.close();
                    result=new JSONObject(responseText.toString());
                }
                if(status>=400)failure=result.optString("message","تعذر رفع التحديث.");
            }catch(IllegalArgumentException e){failure=e.getMessage();}
            catch(Exception e){failure="تعذر رفع ملف التحديث. تحقق من الاتصال وحاول مجدداً.";}
            finally{if(connection!=null)connection.disconnect();}
            final JSONObject response=result;final String error=failure;
            runOnUiThread(()->{
                setBusy(false);
                if(error!=null)Toast.makeText(this,error,Toast.LENGTH_LONG).show();
                else Toast.makeText(this,response.optString("message","تم إرسال التحديث للمراجعة."),Toast.LENGTH_LONG).show();
                renderDeveloper();
            });
        });
    }

    private void writeMultipartField(DataOutputStream out,String boundary,String name,String value) throws Exception {
        out.writeBytes("--"+boundary+"\r\n");
        out.writeBytes("Content-Disposition: form-data; name=\""+name+"\"\r\n\r\n");
        out.write(value.getBytes("UTF-8"));
        out.writeBytes("\r\n");
    }

    private void renderAdmin() {
        if (!isOwner) { activeView = "settings"; renderSettings(); return; }
        if ("updates".equals(adminSection)) { renderAdminUpdates(); return; }
        if ("ads".equals(adminSection)) { renderAdminAds(); return; }
        if ("rewards".equals(adminSection)) { renderAdminRewards(); return; }
        setBusy(true);
        request("GET", "/api/owner/apps?status=" + enc(adminStatus), null, (data,error) -> {
            setBusy(false);
            body.removeAllViews();
            body.addView(label("إدارة دهب بلاي",22,GOLD,true));
            body.addView(label("إدارة التطبيقات وحالات النشر",13,MUTED,false), spaced());
            LinearLayout sections = new LinearLayout(this);
            sections.setOrientation(LinearLayout.HORIZONTAL);
            Button appsTab = button("التطبيقات", true);
            Button updatesTab = button("تحديثات المطورين", false);
            appsTab.setOnClickListener(v -> { adminSection = "apps"; renderAdmin(); });
            updatesTab.setOnClickListener(v -> { adminSection = "updates"; renderAdminUpdates(); });
            sections.addView(appsTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            sections.addView(updatesTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            Button adsTab = button("الإعلانات", "ads".equals(adminSection));
            adsTab.setOnClickListener(v -> { adminSection = "ads"; renderAdminAds(); });
            sections.addView(adsTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            Button rewardsTab = button("المكافآت", "rewards".equals(adminSection));
            rewardsTab.setOnClickListener(v -> { adminSection = "rewards"; renderAdminRewards(); });
            sections.addView(rewardsTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            body.addView(sections, spaced());

            LinearLayout filters = new LinearLayout(this);
            filters.setOrientation(LinearLayout.HORIZONTAL);
            filters.setGravity(Gravity.CENTER_VERTICAL);
            String[][] statuses = {
                {"بانتظار المراجعة","pending_review"},
                {"منشورة","approved"},
                {"موقوفة","suspended"},
                {"مرفوضة","rejected"},
                {"الكل","all"}
            };
            for (String[] item : statuses) {
                Button filter = button(item[0], adminStatus.equals(item[1]));
                filter.setTextSize(11);
                filter.setOnClickListener(v -> { adminStatus = item[1]; renderAdmin(); });
                LinearLayout.LayoutParams fp = new LinearLayout.LayoutParams(-2, dp(42));
                fp.setMargins(0,0,dp(6),0);
                filters.addView(filter,fp);
            }
            HorizontalScrollView filterScroll = new HorizontalScrollView(this);
            filterScroll.setHorizontalScrollBarEnabled(false);
            filterScroll.addView(filters);
            body.addView(filterScroll, spaced());
            body.addView(actionButton("تحديث القائمة",false, v -> renderAdmin()), spacedSmall());

            if (error != null) {
                body.addView(label(error,14,MUTED,false), spaced());
                return;
            }
            JSONArray apps = data.optJSONArray("apps");
            if (apps == null || apps.length() == 0) {
                body.addView(label("لا توجد تطبيقات ضمن هذه القائمة حالياً.",15,MUTED,false), spaced());
                return;
            }
            for (int i=0; i<apps.length(); i++) {
                JSONObject app = apps.optJSONObject(i);
                if (app == null) continue;
                String id = app.optString("id","");
                String status = app.optString("status","");
                String statusLabel = "pending_review".equals(status) ? "بانتظار المراجعة"
                    : "approved".equals(status) ? "منشور"
                    : "suspended".equals(status) ? "موقوف"
                    : "rejected".equals(status) ? "مرفوض" : status;
                LinearLayout card = new LinearLayout(this);
                card.setOrientation(LinearLayout.VERTICAL);
                card.setPadding(dp(14),dp(12),dp(14),dp(12));
                card.setBackground(round(PANEL,14));
                card.addView(label(app.optString("name","تطبيق بدون اسم"),17,TEXT,true));
                card.addView(label(app.optString("description",""),13,MUTED,false), spacedSmall());
                card.addView(label("الحالة: "+statusLabel+"  •  الإصدار: "+app.optString("version","—"),12,GOLD,false), spacedSmall());
                card.addView(label("التنزيلات: "+app.optInt("downloads",0)+"  •  المطوّر: "+app.optString("developer_uid","—"),12,MUTED,false), spacedSmall());

                LinearLayout actions = new LinearLayout(this);
                actions.setOrientation(LinearLayout.HORIZONTAL);
                if ("pending_review".equals(status)) {
                    Button approve = button("موافقة ونشر",true);
                    Button reject = button("رفض",false);
                    approve.setOnClickListener(v -> reviewApp(id,"approved"));
                    reject.setOnClickListener(v -> reviewApp(id,"rejected"));
                    actions.addView(approve,new LinearLayout.LayoutParams(0,dp(46),1));
                    actions.addView(reject,new LinearLayout.LayoutParams(0,dp(46),1));
                } else if ("approved".equals(status)) {
                    Button suspend = button("إيقاف التطبيق",false);
                    suspend.setOnClickListener(v -> changeAppStatus(id,"suspended"));
                    actions.addView(suspend,new LinearLayout.LayoutParams(-1,dp(46)));
                } else if ("suspended".equals(status)) {
                    Button reactivate = button("إعادة النشر",true);
                    reactivate.setOnClickListener(v -> changeAppStatus(id,"approved"));
                    actions.addView(reactivate,new LinearLayout.LayoutParams(-1,dp(46)));
                }
                if (actions.getChildCount() > 0) card.addView(actions,spaced());
                body.addView(card,spaced());
            }
        });
    }


    private void renderAdminUpdates() {
        if (!isOwner) { activeView = "settings"; renderSettings(); return; }
        setBusy(true);
        request("GET", "/api/owner/updates?status=" + enc(adminUpdateStatus), null, (data,error) -> {
            setBusy(false);
            body.removeAllViews();
            body.addView(label("إدارة دهب بلاي",22,GOLD,true));
            body.addView(label("مراجعة تحديثات التطبيقات التي يرسلها المطورون",13,MUTED,false), spaced());
            LinearLayout sections = new LinearLayout(this);
            sections.setOrientation(LinearLayout.HORIZONTAL);
            Button appsTab = button("التطبيقات", false);
            Button updatesTab = button("تحديثات المطورين", true);
            appsTab.setOnClickListener(v -> { adminSection = "apps"; renderAdmin(); });
            updatesTab.setOnClickListener(v -> { adminSection = "updates"; renderAdminUpdates(); });
            sections.addView(appsTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            sections.addView(updatesTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            Button adsTab = button("الإعلانات", "ads".equals(adminSection));
            adsTab.setOnClickListener(v -> { adminSection = "ads"; renderAdminAds(); });
            sections.addView(adsTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            Button rewardsTab = button("المكافآت", "rewards".equals(adminSection));
            rewardsTab.setOnClickListener(v -> { adminSection = "rewards"; renderAdminRewards(); });
            sections.addView(rewardsTab, new LinearLayout.LayoutParams(0, dp(44), 1));
            body.addView(sections, spaced());

            LinearLayout filters = new LinearLayout(this);
            filters.setOrientation(LinearLayout.HORIZONTAL);
            String[][] statuses = {
                {"بانتظار المراجعة","pending_review"},
                {"معتمدة","approved"},
                {"مرفوضة","rejected"}
            };
            for (String[] item : statuses) {
                Button filter = button(item[0], adminUpdateStatus.equals(item[1]));
                filter.setTextSize(11);
                filter.setOnClickListener(v -> { adminUpdateStatus = item[1]; renderAdminUpdates(); });
                LinearLayout.LayoutParams fp = new LinearLayout.LayoutParams(-2, dp(42));
                fp.setMargins(0,0,dp(6),0);
                filters.addView(filter,fp);
            }
            HorizontalScrollView filterScroll = new HorizontalScrollView(this);
            filterScroll.setHorizontalScrollBarEnabled(false);
            filterScroll.addView(filters);
            body.addView(filterScroll, spaced());
            body.addView(actionButton("تحديث القائمة",false, v -> renderAdminUpdates()), spacedSmall());
            if (error != null) {
                body.addView(label(error,14,MUTED,false), spaced());
                return;
            }
            JSONArray updates = data.optJSONArray("updates");
            if (updates == null || updates.length() == 0) {
                body.addView(label("لا توجد تحديثات ضمن هذه القائمة حالياً.",15,MUTED,false), spaced());
                return;
            }
            for (int i=0; i<updates.length(); i++) {
                JSONObject update = updates.optJSONObject(i);
                if (update == null) continue;
                String id = update.optString("id","");
                String status = update.optString("status","");
                String statusLabel = "pending_review".equals(status) ? "بانتظار المراجعة"
                    : "approved".equals(status) ? "معتمد" : "مرفوض";
                LinearLayout card = new LinearLayout(this);
                card.setOrientation(LinearLayout.VERTICAL);
                card.setPadding(dp(14),dp(12),dp(14),dp(12));
                card.setBackground(round(PANEL,14));
                card.addView(label(update.optString("app_name","تطبيق بدون اسم"),17,TEXT,true));
                card.addView(label("الإصدار الجديد: "+update.optString("version","—")+"  •  الحالي: "+update.optString("current_version","—"),13,GOLD,false), spacedSmall());
                card.addView(label("المطوّر: "+update.optString("developer_uid","—"),12,MUTED,false), spacedSmall());
                card.addView(label("الحالة: "+statusLabel+"  •  "+update.optString("created_at",""),12,MUTED,false), spacedSmall());
                if ("pending_review".equals(status)) {
                    LinearLayout actions = new LinearLayout(this);
                    actions.setOrientation(LinearLayout.HORIZONTAL);
                    Button approve = button("اعتماد ونشر التحديث",true);
                    Button reject = button("رفض التحديث",false);
                    approve.setOnClickListener(v -> reviewUpdate(id,"approved"));
                    reject.setOnClickListener(v -> reviewUpdate(id,"rejected"));
                    actions.addView(approve,new LinearLayout.LayoutParams(0,dp(46),1));
                    actions.addView(reject,new LinearLayout.LayoutParams(0,dp(46),1));
                    card.addView(actions,spaced());
                }
                body.addView(card,spaced());
            }
        });
    }


    private void renderAdminRewards() {
        if (!isOwner) { activeView="settings"; renderSettings(); return; }
        setBusy(true);
        request("GET","/api/owner/reward-offers",null,(data,error)->{
            setBusy(false);
            body.removeAllViews();
            body.addView(label("إدارة المكافآت",22,GOLD,true));
            body.addView(label("عروض التحميل وحدود مستويات المستخدمين",13,MUTED,false),spaced());
            LinearLayout tabs=new LinearLayout(this);
            tabs.setOrientation(LinearLayout.HORIZONTAL);
            Button apps=button("التطبيقات",false), updates=button("التحديثات",false), ads=button("الإعلانات",false), rewards=button("المكافآت",true);
            apps.setOnClickListener(v->{adminSection="apps";renderAdmin();});
            updates.setOnClickListener(v->{adminSection="updates";renderAdminUpdates();});
            ads.setOnClickListener(v->{adminSection="ads";renderAdminAds();});
            tabs.addView(apps,new LinearLayout.LayoutParams(0,dp(44),1));
            tabs.addView(updates,new LinearLayout.LayoutParams(0,dp(44),1));
            tabs.addView(ads,new LinearLayout.LayoutParams(0,dp(44),1));
            tabs.addView(rewards,new LinearLayout.LayoutParams(0,dp(44),1));
            body.addView(tabs,spaced());
            body.addView(actionButton("إنشاء عرض تحميل جديد",true,v->chooseRewardApp()),spaced());
            body.addView(actionButton("تحديد نقاط المستويات",false,v->editRewardLevels()),spacedSmall());
            if(error!=null){body.addView(label(error,13,MUTED,false),spaced());return;}
            JSONArray offers=data.optJSONArray("offers");
            if(offers==null||offers.length()==0){body.addView(label("لا توجد عروض محفوظة بعد.",13,MUTED,false),spaced());return;}
            for(int i=0;i<offers.length();i++){
                JSONObject offer=offers.optJSONObject(i); if(offer==null)continue;
                String id=offer.optString("id","");
                boolean enabled=offer.optInt("enabled",0)==1;
                LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(13),dp(12),dp(13),dp(12));card.setBackground(round(PANEL,14));
                card.addView(label(offer.optString("title","عرض"),16,TEXT,true));
                card.addView(label(offer.optString("app_name",""),13,GOLD,false),spacedSmall());
                card.addView(label("المكافأة: "+offer.optInt("points",0)+" نقطة  •  المشاركات: "+offer.optInt("redemptions",0)+(offer.optInt("max_redemptions",0)>0?" / "+offer.optInt("max_redemptions"):" / بلا حد"),12,MUTED,false),spacedSmall());
                card.addView(label(enabled?"الحالة: منشور":"الحالة: متوقف",12,enabled?GOLD:MUTED,false),spacedSmall());
                JSONObject payload=new JSONObject();
                try{payload.put("id",id);payload.put("app_id",offer.optString("app_id",""));payload.put("title",offer.optString("title",""));payload.put("description",offer.optString("description",""));payload.put("image_url",offer.optString("image_url",""));payload.put("points",offer.optInt("points",0));payload.put("max_redemptions",offer.optInt("max_redemptions",0));payload.put("starts_at",offer.optString("starts_at",""));payload.put("ends_at",offer.optString("ends_at",""));payload.put("enabled",!enabled);}catch(Exception ignored){}
                card.addView(actionButton(enabled?"إيقاف العرض":"نشر العرض",!enabled,v->request("POST","/api/owner/reward-offers",payload,(saved,saveError)->{if(saveError!=null)Toast.makeText(this,saveError,Toast.LENGTH_LONG).show();else renderAdminRewards();})),spaced());
                body.addView(card,spaced());
            }
        });
    }

    private void chooseRewardApp() {
        request("GET","/api/owner/apps?status=approved",null,(data,error)->{
            if(error!=null){Toast.makeText(this,error,Toast.LENGTH_LONG).show();return;}
            JSONArray apps=data.optJSONArray("apps");
            if(apps==null||apps.length()==0){Toast.makeText(this,"لا توجد تطبيقات منشورة لإنشاء عرض لها.",Toast.LENGTH_LONG).show();return;}
            final JSONObject[] selected={null};
            String[] names=new String[apps.length()];
            for(int i=0;i<apps.length();i++){JSONObject app=apps.optJSONObject(i);names[i]=app==null?"تطبيق":app.optString("name","تطبيق");}
            new AlertDialog.Builder(this).setTitle("اختر التطبيق للعرض").setSingleChoiceItems(names,0,(dialog,which)->selected[0]=apps.optJSONObject(which))
                .setPositiveButton("متابعة",(dialog,which)->{JSONObject app=selected[0]==null?apps.optJSONObject(0):selected[0];if(app!=null)showRewardOfferForm(app);})
                .setNegativeButton("إلغاء",null).show();
        });
    }

    private void showRewardOfferForm(JSONObject app) {
        LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(dp(16),dp(8),dp(16),0);
        EditText title=field("عنوان العرض");
        EditText description=field("وصف العرض");
        EditText image=field("رابط صورة العرض (اختياري)");
        EditText points=field("عدد النقاط");
        points.setInputType(2);
        EditText max=field("الحد الأقصى للمشاركات (0 بلا حد)");
        max.setInputType(2);
        EditText starts=field("بداية العرض YYYY-MM-DD HH:MM:SS (اختياري)");
        EditText ends=field("نهاية العرض YYYY-MM-DD HH:MM:SS (اختياري)");
        form.addView(title);form.addView(description);form.addView(image);form.addView(points);form.addView(max);form.addView(starts);form.addView(ends);
        new AlertDialog.Builder(this).setTitle("عرض: "+app.optString("name","تطبيق")).setView(form)
            .setPositiveButton("حفظ العرض",(dialog,which)->{
                try{
                    JSONObject payload=new JSONObject();
                    payload.put("app_id",app.optString("id",""));payload.put("title",title.getText().toString().trim());
                    payload.put("description",description.getText().toString().trim());payload.put("image_url",image.getText().toString().trim());payload.put("points",Integer.parseInt(points.getText().toString().trim()));
                    payload.put("max_redemptions",max.getText().length()==0?0:Integer.parseInt(max.getText().toString().trim()));
                    payload.put("starts_at",starts.getText().toString().trim());payload.put("ends_at",ends.getText().toString().trim());payload.put("enabled",true);
                    request("POST","/api/owner/reward-offers",payload,(saved,saveError)->{if(saveError!=null)Toast.makeText(this,saveError,Toast.LENGTH_LONG).show();else{Toast.makeText(this,"تم حفظ العرض.",Toast.LENGTH_SHORT).show();renderAdminRewards();}});
                }catch(Exception e){Toast.makeText(this,"أدخل عدد نقاط وحداً أقصى صحيحين.",Toast.LENGTH_LONG).show();}
            }).setNegativeButton("إلغاء",null).show();
    }

    private void editRewardLevels() {
        request("GET","/api/owner/reward-levels",null,(data,error)->{
            if(error!=null){Toast.makeText(this,error,Toast.LENGTH_LONG).show();return;}
            JSONObject levels=data.optJSONObject("levels");
            LinearLayout form=new LinearLayout(this);form.setOrientation(LinearLayout.VERTICAL);form.setPadding(dp(16),dp(8),dp(16),0);
            EditText bronze=field("برونزي");EditText silver=field("فضي");EditText gold=field("ذهبي");EditText platinum=field("بلاتيني");
            bronze.setInputType(2);silver.setInputType(2);gold.setInputType(2);platinum.setInputType(2);
            bronze.setText(String.valueOf(levels==null?0:levels.optInt("bronze_points",0)));
            silver.setText(String.valueOf(levels==null?100:levels.optInt("silver_points",100)));
            gold.setText(String.valueOf(levels==null?500:levels.optInt("gold_points",500)));
            platinum.setText(String.valueOf(levels==null?1000:levels.optInt("platinum_points",1000)));
            form.addView(bronze);form.addView(silver);form.addView(gold);form.addView(platinum);
            new AlertDialog.Builder(this).setTitle("حدود المستويات بالنقاط").setView(form).setPositiveButton("حفظ",(d,w)->{
                try{JSONObject payload=new JSONObject();payload.put("bronze_points",Integer.parseInt(bronze.getText().toString()));payload.put("silver_points",Integer.parseInt(silver.getText().toString()));payload.put("gold_points",Integer.parseInt(gold.getText().toString()));payload.put("platinum_points",Integer.parseInt(platinum.getText().toString()));
                    request("POST","/api/owner/reward-levels",payload,(saved,saveError)->{if(saveError!=null)Toast.makeText(this,saveError,Toast.LENGTH_LONG).show();else renderAdminRewards();});
                }catch(Exception e){Toast.makeText(this,"تحقق من أرقام المستويات.",Toast.LENGTH_LONG).show();}
            }).setNegativeButton("إلغاء",null).show();
        });
    }


    private void renderAdminAds() {
        if (!isOwner) { activeView = "settings"; renderSettings(); return; }
        setBusy(true);
        request("GET", "/api/owner/ads/manage", null, (data,error) -> {
            setBusy(false);
            body.removeAllViews();
            body.addView(label("إدارة دهب بلاي",22,GOLD,true));
            body.addView(label("إنشاء الإعلانات وإيقافها أو نشرها",13,MUTED,false), spaced());
            LinearLayout sections = new LinearLayout(this);
            sections.setOrientation(LinearLayout.HORIZONTAL);
            Button appsTab = button("التطبيقات", false);
            Button updatesTab = button("تحديثات المطورين", false);
            Button adsTab = button("الإعلانات", true);
            Button rewardsTab = button("المكافآت", false);
            appsTab.setOnClickListener(v -> { adminSection="apps"; renderAdmin(); });
            updatesTab.setOnClickListener(v -> { adminSection="updates"; renderAdminUpdates(); });
            adsTab.setOnClickListener(v -> { adminSection="ads"; renderAdminAds(); });
            rewardsTab.setOnClickListener(v -> { adminSection="rewards"; renderAdminRewards(); });
            sections.addView(appsTab,new LinearLayout.LayoutParams(0,dp(44),1));
            sections.addView(updatesTab,new LinearLayout.LayoutParams(0,dp(44),1));
            sections.addView(adsTab,new LinearLayout.LayoutParams(0,dp(44),1));
            sections.addView(rewardsTab,new LinearLayout.LayoutParams(0,dp(44),1));
            body.addView(sections,spaced());
            if (error != null) { body.addView(label(error,14,MUTED,false),spaced()); return; }

            body.addView(label("إضافة إعلان جديد",17,GOLD,true),spaced());
            EditText titleField = field("عنوان الإعلان");
            EditText codeField = field("كود HTML للإعلان");
            codeField.setSingleLine(false);
            codeField.setMinLines(5);
            codeField.setGravity(Gravity.TOP|Gravity.START);
            codeField.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);
            LinearLayout.LayoutParams codeLp = new LinearLayout.LayoutParams(-1,dp(150));
            codeLp.setMargins(0,dp(6),0,dp(6));
            body.addView(titleField,spacedSmall());
            body.addView(codeField,codeLp);
            final boolean[] enabled = {true};
            Button visibility = button("حالة الإعلان: منشور",true);
            visibility.setOnClickListener(v -> {
                enabled[0] = !enabled[0];
                visibility.setText(enabled[0] ? "حالة الإعلان: منشور" : "حالة الإعلان: مسودة");
            });
            body.addView(visibility,spacedSmall());
            body.addView(actionButton("حفظ الإعلان",true,v -> {
                String title = titleField.getText().toString().trim();
                String html = codeField.getText().toString().trim();
                if (title.length()<2 || html.length()<20) {
                    Toast.makeText(this,"اكتب عنوان الإعلان وكود HTML صالحاً.",Toast.LENGTH_LONG).show();
                    return;
                }
                try {
                    JSONObject payload = new JSONObject();
                    payload.put("title",title);
                    payload.put("html_code",html);
                    payload.put("enabled",enabled[0]);
                    request("POST","/api/owner/ads/manage",payload,(saved,saveError) -> {
                        Toast.makeText(this,saveError==null?saved.optString("message","تم حفظ الإعلان."):saveError,Toast.LENGTH_LONG).show();
                        if(saveError==null) renderAdminAds();
                    });
                } catch(Exception e) { Toast.makeText(this,"تعذر تجهيز الإعلان.",Toast.LENGTH_SHORT).show(); }
            }),spaced());

            body.addView(label("الإعلانات المحفوظة",17,GOLD,true),spaced());
            JSONArray ads = data.optJSONArray("ads");
            if (ads == null || ads.length()==0) {
                body.addView(label("لا توجد إعلانات محفوظة حالياً.",14,MUTED,false),spaced());
                return;
            }
            for(int i=0;i<ads.length();i++) {
                JSONObject ad=ads.optJSONObject(i);
                if(ad==null) continue;
                String id=ad.optString("id","");
                String adTitle=ad.optString("title","إعلان");
                String html=ad.optString("html_code","");
                boolean isEnabled=ad.optInt("enabled",0)==1;
                LinearLayout card=new LinearLayout(this);
                card.setOrientation(LinearLayout.VERTICAL);
                card.setPadding(dp(14),dp(12),dp(14),dp(12));
                card.setBackground(round(PANEL,14));
                card.addView(label(adTitle,16,TEXT,true));
                card.addView(label(isEnabled?"الحالة: منشور":"الحالة: مسودة",12,MUTED,false),spacedSmall());
                LinearLayout actions=new LinearLayout(this);
                actions.setOrientation(LinearLayout.HORIZONTAL);
                Button toggle=button(isEnabled?"إيقاف الإعلان":"نشر الإعلان",true);
                Button delete=button("حذف",false);
                toggle.setOnClickListener(v -> {
                    try {
                        JSONObject payload=new JSONObject();
                        payload.put("id",id); payload.put("title",adTitle);
                        payload.put("html_code",html); payload.put("enabled",!isEnabled);
                        request("POST","/api/owner/ads/manage",payload,(saved,saveError)->{
                            Toast.makeText(this,saveError==null?saved.optString("message","تم تحديث الإعلان."):saveError,Toast.LENGTH_LONG).show();
                            if(saveError==null) renderAdminAds();
                        });
                    } catch(Exception e) { Toast.makeText(this,"تعذر تحديث الإعلان.",Toast.LENGTH_SHORT).show(); }
                });
                delete.setOnClickListener(v -> new AlertDialog.Builder(this)
                    .setTitle("حذف الإعلان")
                    .setMessage("هل تريد حذف «"+adTitle+"» نهائياً؟")
                    .setNegativeButton("إلغاء",null)
                    .setPositiveButton("حذف",(d,w)->request("DELETE","/api/owner/ads/manage/"+id,null,(removed,removeError)->{
                        Toast.makeText(this,removeError==null?removed.optString("message","تم حذف الإعلان."):removeError,Toast.LENGTH_LONG).show();
                        if(removeError==null) renderAdminAds();
                    })).show());
                actions.addView(toggle,new LinearLayout.LayoutParams(0,dp(44),1));
                actions.addView(delete,new LinearLayout.LayoutParams(0,dp(44),1));
                card.addView(actions,spaced());
                body.addView(card,spaced());
            }
        });
    }

    private void reviewUpdate(String updateId, String status) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("status",status);
            request("POST","/api/owner/updates/"+updateId+"/review",payload,(data,error) -> {
                Toast.makeText(this,error==null?data.optString("message","تم تحديث حالة التحديث."):error,Toast.LENGTH_LONG).show();
                if(error==null) renderAdminUpdates();
            });
        } catch(Exception e) {
            Toast.makeText(this,"تعذرت معالجة التحديث.",Toast.LENGTH_SHORT).show();
        }
    }

    private void changeAppStatus(String appId, String status) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("status",status);
            request("POST","/api/owner/apps/"+appId+"/status",payload,(data,error) -> {
                Toast.makeText(this,error==null?data.optString("message","تم تحديث حالة التطبيق."):error,Toast.LENGTH_LONG).show();
                if(error==null) renderAdmin();
            });
        } catch(Exception e) {
            Toast.makeText(this,"تعذر تحديث حالة التطبيق.",Toast.LENGTH_SHORT).show();
        }
    }

    private void reviewApp(String appId, String status) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("status",status);
            request("POST","/api/owner/apps/"+appId+"/review",payload,(data,error) -> {
                Toast.makeText(this,error==null?data.optString("message","تم تحديث التطبيق."):error,Toast.LENGTH_LONG).show();
                if(error==null) renderAdmin();
            });
        } catch(Exception e) {
            Toast.makeText(this,"تعذرت معالجة التطبيق.",Toast.LENGTH_SHORT).show();
        }
    }

    private void showAuthDialog() {
        LinearLayout form = new LinearLayout(this);
        form.setPadding(dp(8),dp(8),dp(8),dp(4));
        form.setOrientation(LinearLayout.VERTICAL);
        EditText email = field("البريد الإلكتروني");
        EditText password = field("كلمة المرور");
        password.setInputType(129);
        password.setTransformationMethod(PasswordTransformationMethod.getInstance());
        LinearLayout passwordRow = new LinearLayout(this);
        passwordRow.setOrientation(LinearLayout.HORIZONTAL);
        passwordRow.setGravity(Gravity.CENTER_VERTICAL);
        passwordRow.addView(password, new LinearLayout.LayoutParams(0, dp(48), 1));
        TextView eye = label("👁", 20, GOLD, true);
        eye.setGravity(Gravity.CENTER);
        eye.setPadding(dp(12), 0, dp(12), 0);
        eye.setOnClickListener(v -> {
            boolean reveal = password.getTransformationMethod() instanceof PasswordTransformationMethod;
            password.setTransformationMethod(reveal ? HideReturnsTransformationMethod.getInstance() : PasswordTransformationMethod.getInstance());
            password.setSelection(password.getText().length());
            eye.setText(reveal ? "◉" : "👁");
        });
        passwordRow.addView(eye, new LinearLayout.LayoutParams(dp(52), dp(48)));
        EditText display = field("الاسم (لإنشاء حساب جديد)");
        form.addView(email); form.addView(passwordRow); form.addView(display);
        final boolean[] register = {false};
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("تسجيل الدخول")
            .setView(form)
            .setPositiveButton("دخول", null)
            .setNeutralButton("إنشاء حساب", null)
            .setNegativeButton("إلغاء", null).create();
        dialog.setOnShowListener(x -> {
            dialog.getButton(-1).setOnClickListener(v -> submitAuth(email,password,display,false,dialog));
            dialog.getButton(-3).setOnClickListener(v -> submitAuth(email,password,display,true,dialog));
        });
        dialog.show();
    }

    private void submitAuth(EditText email, EditText password, EditText display, boolean create, AlertDialog dialog) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("email", email.getText().toString().trim());
            payload.put("password", password.getText().toString());
            if(create) { payload.put("display_name", display.getText().toString().trim()); payload.put("account_type","user"); }
            request("POST", create?"/api/auth/register":"/api/auth/login", payload, (data,error) -> {
                if(error!=null) { Toast.makeText(this,error,Toast.LENGTH_LONG).show(); return; }
                dialog.dismiss();
                checkSession();
                Toast.makeText(this,create?"تم إنشاء الحساب":"تم تسجيل الدخول",Toast.LENGTH_SHORT).show();
            });
        } catch(Exception e) { Toast.makeText(this,"تعذر تجهيز بيانات الدخول.",Toast.LENGTH_SHORT).show(); }
    }

    private void logout() {
        request("POST", "/api/auth/logout", new JSONObject(), (data,error) -> {
            sessionCookie="";
            getSharedPreferences("dahab_native",MODE_PRIVATE).edit().remove("session").apply();
            accountDisplayName = "تسجيل الدخول";
            accountLabel.setText(accountDisplayName);
            activeView="home";
            loadCatalog();
        });
    }

    private interface ApiCallback { void done(JSONObject data, String error); }
    private void request(String method, String path, JSONObject payload, ApiCallback callback) {
        io.execute(() -> {
            JSONObject result = new JSONObject();
            String error = null;
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection)new URL(BASE + path).openConnection();
                connection.setRequestMethod(method);
                connection.setConnectTimeout(15000);
                connection.setReadTimeout(20000);
                connection.setRequestProperty("Accept","application/json");
                if(!sessionCookie.isEmpty()) connection.setRequestProperty("Cookie",sessionCookie);
                if(payload!=null) {
                    connection.setDoOutput(true);
                    connection.setRequestProperty("Content-Type","application/json; charset=utf-8");
                    try(OutputStream out=connection.getOutputStream()) { out.write(payload.toString().getBytes("UTF-8")); }
                }
                String setCookie=connection.getHeaderField("Set-Cookie");
                if(setCookie!=null && setCookie.contains("=")) {
                    sessionCookie=setCookie.split(";",2)[0];
                    getSharedPreferences("dahab_native",MODE_PRIVATE).edit().putString("session",sessionCookie).apply();
                }
                int status=connection.getResponseCode();
                InputStream stream=status>=400?connection.getErrorStream():connection.getInputStream();
                if(stream!=null) {
                    BufferedReader reader=new BufferedReader(new InputStreamReader(stream,"UTF-8"));
                    StringBuilder text=new StringBuilder(); String line;
                    while((line=reader.readLine())!=null) text.append(line);
                    reader.close(); result=new JSONObject(text.toString());
                }
                if(status>=400) error=result.optString("message",status==401?"سجّل الدخول أولاً.":"تعذر إتمام الطلب.");
            } catch(Exception e) { error="تعذر الاتصال بدهب بلاي. تحقق من الإنترنت وحاول مجدداً."; }
            finally { if(connection!=null) connection.disconnect(); }
            final JSONObject data=result; final String failure=error;
            runOnUiThread(() -> callback.done(data,failure));
        });
    }

    private void renderLoading(String message) { body.removeAllViews(); body.addView(label(message,18,GOLD,true)); }
    private void setBusy(boolean busy) { runOnUiThread(() -> progress.setVisibility(busy?View.VISIBLE:View.GONE)); }
    private void openUrl(String value) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(value))); }
        catch(Exception e) { Toast.makeText(this,"تعذر فتح الرابط.",Toast.LENGTH_SHORT).show(); }
    }
    private EditText field(String hint) {
        EditText input=new EditText(this); input.setHint(hint); input.setSingleLine(true);
        input.setTextColor(TEXT); input.setHintTextColor(MUTED); input.setPadding(dp(12),0,dp(12),0);
        input.setBackground(round(PANEL,10));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(48)); lp.setMargins(0,dp(5),0,dp(5)); input.setLayoutParams(lp);
        return input;
    }
    private TextView label(String value,int size,int color,boolean bold) {
        TextView t=new TextView(this); t.setText(value); t.setTextSize(size); t.setTextColor(color);
        if(bold)t.setTypeface(Typeface.DEFAULT,Typeface.BOLD);
        t.setGravity(Gravity.CENTER_VERTICAL); t.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);
        return t;
    }
    private Button actionButton(String value, boolean primary, View.OnClickListener listener) { Button b=button(value,primary); b.setOnClickListener(listener); return b; }
    private Button button(String value,boolean primary) {
        Button b=new Button(this); b.setText(value); b.setTextSize(13); b.setAllCaps(false);
        b.setTextColor(primary?PRIMARY_TEXT:TEXT); b.setBackground(round(primary?GOLD:PANEL,12));
        return b;
    }
    private GradientDrawable round(int color,int radius) {
        GradientDrawable d=new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius));
        if(color==PANEL)d.setStroke(dp(1),BORDER);
        return d;
    }
    private LinearLayout.LayoutParams spaced() {
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2); p.setMargins(0,dp(10),0,dp(4)); return p;
    }
    private LinearLayout.LayoutParams spacedSmall() {
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2); p.setMargins(0,dp(5),0,dp(3)); return p;
    }
    private int dp(int value) { return (int)(value*getResources().getDisplayMetrics().density+0.5f); }
    private String enc(String value) { try{return URLEncoder.encode(value,"UTF-8");}catch(Exception e){return "";} }

    @Override public void onBackPressed() {
        if(!activeView.equals("home")) { activeView="home"; loadCatalog(); }
        else super.onBackPressed();
    }
    @Override protected void onDestroy() { stopAdRotation(); if (activeAdWebView != null) activeAdWebView.destroy(); io.shutdownNow(); super.onDestroy(); }
}
