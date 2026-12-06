package com.dahabplay.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.Html;
import android.text.Spanned;
import android.view.Gravity;
import android.view.View;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class NativeStoreActivity extends Activity {
    private static final String BASE = "https://dahab-play.zozosa03.workers.dev";
    private final ExecutorService io = Executors.newFixedThreadPool(3);
    private LinearLayout root, content, nav, categoryBar, bottomAdSlot;
    private HorizontalScrollView categoryScroll;
    private EditText search;
    private String current = "home";
    private JSONArray catalog = new JSONArray();
    private JSONArray categories = new JSONArray();
    private JSONArray ads = new JSONArray();
    private String selectedCategory = "";
    private boolean detailsOpen = false;

    private int gold = Color.rgb(218, 175, 75);
    private int black = Color.rgb(12, 12, 14);
    private int panel = Color.rgb(27, 27, 30);
    private int textColor = Color.rgb(248, 245, 237);
    private int adTextColor = Color.rgb(248, 245, 237);
    private int adBackgroundColor = Color.rgb(41, 35, 25);
    private int adAccentColor = Color.rgb(231, 184, 79);

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(black);
        getWindow().setNavigationBarColor(black);
        buildShell();
        loadCloudTheme();
        loadCategories();
        loadAds();
        loadCatalog("");
    }

    private int readThemeColor(JSONObject settings, String key, int fallback) {
        String value = settings.optString(key, "");
        try { return value.matches("#[0-9a-fA-F]{6}") ? Color.parseColor(value) : fallback; }
        catch (Exception ignored) { return fallback; }
    }

    private void loadCloudTheme() {
        io.execute(() -> {
            HttpURLConnection connection = null;
            try {
                connection = (HttpURLConnection) new URL(BASE + "/api/store-settings").openConnection();
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(10000);
                connection.setRequestMethod("GET");
                StringBuilder body = new StringBuilder();
                try (BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream(), "UTF-8"))) {
                    String line;
                    while ((line = reader.readLine()) != null) body.append(line);
                }
                JSONObject settings = new JSONObject(body.toString()).optJSONObject("settings");
                if (settings == null) return;
                int nextGold = readThemeColor(settings, "primary", gold);
                int nextBlack = readThemeColor(settings, "background", black);
                int nextPanel = readThemeColor(settings, "surface", panel);
                int nextText = readThemeColor(settings, "text", textColor);
                int nextAdText = readThemeColor(settings, "adText", adTextColor);
                int nextAdBackground = readThemeColor(settings, "adBackground", adBackgroundColor);
                int nextAdAccent = readThemeColor(settings, "adAccent", adAccentColor);
                runOnUiThread(() -> {
                    if (isFinishing() || detailsOpen || "account".equals(current)) return;
                    gold = nextGold;
                    black = nextBlack;
                    panel = nextPanel;
                    textColor = nextText;
                    adTextColor = nextAdText;
                    adBackgroundColor = nextAdBackground;
                    adAccentColor = nextAdAccent;
                    getWindow().setStatusBarColor(black);
                    getWindow().setNavigationBarColor(black);
                    String savedQuery = search == null ? "" : search.getText().toString();
                    buildShell();
                    search.setText(savedQuery);
                    categoryScroll.setVisibility(("apps".equals(current) || "games".equals(current) || "books".equals(current)) ? View.VISIBLE : View.GONE);
                    renderCategories();
                    renderCatalog();
                    renderBottomBanner();
                });
            } catch (Exception ignored) {
                // Keep the built-in palette if cloud settings are unavailable.
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }

    private GradientDrawable shape(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(radius);
        return d;
    }

    private TextView label(String value, int size, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(value);
        t.setTextSize(size);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER_VERTICAL);
        if (bold) t.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return t;
    }

    private void buildShell() {
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(black);
        setContentView(root);

        LinearLayout header = new LinearLayout(this);
        header.setPadding(20, 18, 20, 12);
        header.setGravity(Gravity.CENTER_VERTICAL);
        header.setBackgroundColor(black);
        TextView brand = label("دهب بلاي", 25, gold, true);
        header.addView(brand, new LinearLayout.LayoutParams(0, -2, 1));
        TextView sign = label("Raaddeeb", 13, gold, true);
        header.addView(sign);
        root.addView(header);

        search = new EditText(this);
        search.setSingleLine(true);
        search.setTextColor(textColor);
        search.setHintTextColor(0xffaaaaaa);
        search.setHint("ابحث عن تطبيق أو لعبة");
        search.setPadding(16, 8, 16, 8);
        search.setBackground(shape(panel, 18));
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, 50);
        sp.setMargins(16, 4, 16, 12);
        root.addView(search, sp);
        search.setOnEditorActionListener((v, action, event) -> { loadCatalog(search.getText().toString().trim()); return true; });

        categoryScroll = new HorizontalScrollView(this);
        categoryScroll.setHorizontalScrollBarEnabled(false);
        categoryBar = new LinearLayout(this);
        categoryBar.setOrientation(LinearLayout.HORIZONTAL);
        categoryBar.setPadding(12, 0, 12, 10);
        categoryScroll.addView(categoryBar);
        root.addView(categoryScroll, new LinearLayout.LayoutParams(-1, -2));
        categoryScroll.setVisibility(View.GONE);

        ScrollView scroll = new ScrollView(this);
        content = new LinearLayout(this);
        content.setOrientation(LinearLayout.VERTICAL);
        content.setPadding(16, 4, 16, 18);
        scroll.addView(content);
        root.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));

        bottomAdSlot = new LinearLayout(this);
        bottomAdSlot.setOrientation(LinearLayout.VERTICAL);
        bottomAdSlot.setPadding(8, 4, 8, 4);
        bottomAdSlot.setVisibility(View.GONE);
        root.addView(bottomAdSlot, new LinearLayout.LayoutParams(-1, -2));

        nav = new LinearLayout(this);
        nav.setPadding(6, 8, 6, 8);
        nav.setBackgroundColor(panel);
        String[][] items = {{"الرئيسية","home"},{"التطبيقات","apps"},{"الألعاب","games"},{"الكتب","books"},{"حسابي","account"}};
        for (String[] item : items) {
            TextView tab = label(item[0], 13, gold, true);
            tab.setGravity(Gravity.CENTER);
            tab.setPadding(4, 12, 4, 12);
            nav.addView(tab, new LinearLayout.LayoutParams(0, -2, 1));
            tab.setOnClickListener(v -> {
                current = item[1];
                selectedCategory = "";
                categoryScroll.setVisibility(("apps".equals(current) || "games".equals(current) || "books".equals(current)) ? View.VISIBLE : View.GONE);
                if ("account".equals(current)) {
                    startActivity(new Intent(this, MainActivity.class));
                } else {
                    loadCatalog(search.getText().toString().trim());
                }
            });
        }
        root.addView(nav);
    }

    private void loadCategories() {
        io.execute(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(BASE + "/api/categories").openConnection();
                c.setConnectTimeout(10000);
                c.setReadTimeout(12000);
                StringBuilder body = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line;
                    while ((line = r.readLine()) != null) body.append(line);
                }
                JSONArray result = new JSONObject(body.toString()).optJSONArray("categories");
                categories = result == null ? new JSONArray() : result;
                runOnUiThread(() -> renderCategories());
            } catch (Exception ignored) {
                // Category loading is optional; the full catalog remains available.
            } finally { if (c != null) c.disconnect(); }
        });
    }

    private void renderCategories() {
        categoryBar.removeAllViews();
        addCategoryChip("الكل", "");
        for (int i = 0; i < categories.length(); i++) {
            JSONObject category = categories.optJSONObject(i);
            if (category == null) continue;
            String name = category.optString("name", "").trim();
            String slug = category.optString("slug", "").trim();
            if (!name.isEmpty() && !slug.isEmpty()) addCategoryChip(name, slug);
        }
    }

    private void addCategoryChip(String name, String slug) {
        TextView chip = label(name, 13, textColor, true);
        chip.setGravity(Gravity.CENTER);
        chip.setPadding(16, 9, 16, 9);
        chip.setBackground(shape(slug.equals(selectedCategory) ? gold : panel, 24));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-2, -2);
        params.setMargins(4, 0, 4, 0);
        categoryBar.addView(chip, params);
        chip.setOnClickListener(v -> {
            selectedCategory = slug;
            renderCategories();
            loadCatalog(search.getText().toString().trim());
        });
    }

    private void loadCatalog(String query) {
        detailsOpen = false;
        content.removeAllViews();
        content.addView(label("عم نحضّر المتجر...", 16, gold, true));
        io.execute(() -> {
            HttpURLConnection c = null;
            try {
                String endpoint = BASE + "/api/apps?q=" + URLEncoder.encode(query, "UTF-8") + "&category=" + URLEncoder.encode(selectedCategory, "UTF-8");
                c = (HttpURLConnection) new URL(endpoint).openConnection();
                c.setConnectTimeout(12000);
                c.setReadTimeout(15000);
                c.setRequestMethod("GET");
                StringBuilder body = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line;
                    while ((line = r.readLine()) != null) body.append(line);
                }
                JSONArray apps = new JSONObject(body.toString()).optJSONArray("apps");
                catalog = apps == null ? new JSONArray() : apps;
                runOnUiThread(() -> renderCatalog());
            } catch (Exception e) {
                runOnUiThread(() -> {
                    content.removeAllViews();
                    content.addView(label("تعذر الاتصال بالمتجر. تحقق من الإنترنت وحاول مجدداً.", 15, textColor, false));
                    addAction("إعادة المحاولة", () -> loadCatalog(search.getText().toString().trim()));
                });
            } finally { if (c != null) c.disconnect(); }
        });
    }

    private void loadAds() {
        io.execute(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(BASE + "/api/ads").openConnection();
                c.setConnectTimeout(9000);
                c.setReadTimeout(12000);
                StringBuilder body = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line;
                    while ((line = r.readLine()) != null) body.append(line);
                }
                JSONArray result = new JSONObject(body.toString()).optJSONArray("ads");
                ads = result == null ? new JSONArray() : result;
                runOnUiThread(() -> {
                    renderBottomBanner();
                    if ("home".equals(current) && !detailsOpen) renderCatalog();
                });
            } catch (Exception ignored) {
                // Promotions are optional; catalog browsing must remain available.
            } finally { if (c != null) c.disconnect(); }
        });
    }

    private JSONObject findAd(String placement) {
        for (int i = 0; i < ads.length(); i++) {
            JSONObject ad = ads.optJSONObject(i);
            if (ad != null && placement.equals(ad.optString("placement", ""))) return ad;
        }
        return null;
    }

    private String adHtml(JSONObject ad) {
        if (ad == null) return "";
        String html = ad.optString("html_code", "").trim();
        if (html.isEmpty()) return "";
        String adText = String.format(Locale.ROOT, "#%06X", 0xFFFFFF & adTextColor);
        String adAccent = String.format(Locale.ROOT, "#%06X", 0xFFFFFF & adAccentColor);
        return "<!doctype html><html><head><meta name='viewport' content='width=device-width, initial-scale=1'>" +
            "<style>html,body{margin:0;padding:0;background:transparent!important;color:" + adText + "!important;font-family:Arial,sans-serif;overflow:hidden}" +
            "body,*{box-sizing:border-box}p,span,div,li{color:" + adText + "!important}strong,b,h1,h2,h3,a{color:" + adAccent + "!important}" +
            "img,video,iframe{max-width:100%;height:auto}</style></head><body>" +
            html + "</body></html>";
    }

    private WebView createAdView(JSONObject ad, int height) {
        WebView view = new WebView(this);
        view.setBackgroundColor(Color.TRANSPARENT);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(false);
        settings.setDomStorageEnabled(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView webView, String url) {
                return true;
            }
        });
        view.setLayoutParams(new LinearLayout.LayoutParams(-1, height));
        view.loadDataWithBaseURL(BASE, adHtml(ad), "text/html", "UTF-8", null);
        return view;
    }

    private void addAdCard(String placement, String fallbackTitle, int height) {
        JSONObject ad = findAd(placement);
        String html = adHtml(ad);
        if (html.isEmpty()) return;
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(8, 8, 8, 8);
        card.setBackground(shape(adBackgroundColor, 17));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.setMargins(0, 7, 0, 7);
        content.addView(card, params);
        String title = ad.optString("title", fallbackTitle).trim();
        if (!title.isEmpty()) card.addView(label("✦ " + title, 14, adAccentColor, true));
        card.addView(createAdView(ad, height));
    }

    private void renderHomePromotions() {
        addAdCard("text_ticker", "إعلانات دهب بلاي", 64);
        addAdCard("home_banner", "العروض", 116);
        addAdCard("image_slider", "صور مختارة", 170);
        addAdCard("video_slot", "فيديو", 190);
        addAdCard("gif_slot", "رسوم متحركة", 150);
    }

    private void renderBottomBanner() {
        if (bottomAdSlot == null) return;
        bottomAdSlot.removeAllViews();
        JSONObject ad = findAd("bottom_banner");
        if (ad == null || adHtml(ad).isEmpty()) {
            bottomAdSlot.setVisibility(View.GONE);
            return;
        }
        bottomAdSlot.setVisibility(View.VISIBLE);
        String title = ad.optString("title", "").trim();
        if (!title.isEmpty()) bottomAdSlot.addView(label(title, 12, adAccentColor, true));
        bottomAdSlot.addView(createAdView(ad, 72));
    }

    private boolean isGameCategory(String value) {
        String normalized = value == null ? "" : value.toLowerCase(Locale.ROOT);
        return normalized.contains("game") || normalized.contains("ألعاب") ||
            normalized.contains("العاب") || normalized.contains("لعبة");
    }

    private boolean isBookCategory(String value) {
        String normalized = value == null ? "" : value.toLowerCase(Locale.ROOT);
        return normalized.contains("book") || normalized.contains("كتب") ||
            normalized.contains("كتاب");
    }

    private void renderCatalog() {
        content.removeAllViews();
        String heading = "home".equals(current) ? "مختارات دهب بلاي" : ("games".equals(current) ? "الألعاب" : ("books".equals(current) ? "الكتب" : "التطبيقات"));
        content.addView(label(heading, 22, gold, true));
        if ("home".equals(current)) {
            renderHomePromotions();
            boolean hasPromotions = false;
            for (String slot : new String[]{"text_ticker","home_banner","image_slider","video_slot","gif_slot"}) {
                JSONObject ad = findAd(slot);
                if (ad != null && !adHtml(ad).isEmpty()) { hasPromotions = true; break; }
            }
            if (!hasPromotions) content.addView(label("العروض والمحتوى المختار سيظهران هنا عند نشرهما من لوحة المالك.", 14, 0xffbdbdbd, false));
            return;
        }
        TextView sub = label("محتوى المتجر المتصل مباشرةً بكتالوج دهب بلاي", 12, 0xffbdbdbd, false);
        content.addView(sub);
        int shown = 0;
        for (int i = 0; i < catalog.length(); i++) {
            JSONObject app = catalog.optJSONObject(i);
            if (app == null) continue;
            String category = app.optString("category", "");
            boolean game = isGameCategory(category);
            boolean book = isBookCategory(category);
            if ("games".equals(current) && !game) continue;
            if ("books".equals(current) && !book) continue;
            if ("apps".equals(current) && (game || book)) continue;
            addAppCard(app);
            shown++;
        }
        if (shown == 0) content.addView(label("ما في عناصر منشورة بهالقسم حالياً.", 15, textColor, false));
    }

    private void addAppCard(JSONObject app) {
        String name = app.optString("name", "تطبيق");
        String description = app.optString("description", " ");
        String iconUrl = app.optString("icon_url", "");
        LinearLayout card = new LinearLayout(this);
        card.setGravity(Gravity.CENTER_VERTICAL);
        card.setPadding(12, 10, 12, 10);
        card.setBackground(shape(panel, 16));
        LinearLayout.LayoutParams cp = new LinearLayout.LayoutParams(-1, -2);
        cp.setMargins(0, 12, 0, 0);
        content.addView(card, cp);

        ImageView icon = new ImageView(this);
        icon.setImageDrawable(shape(gold, 12));
        card.addView(icon, new LinearLayout.LayoutParams(54, 54));
        if (iconUrl.startsWith("https://") || iconUrl.startsWith("/")) loadIcon(icon, iconUrl);

        LinearLayout details = new LinearLayout(this);
        details.setOrientation(LinearLayout.VERTICAL);
        details.setPadding(12, 0, 8, 0);
        card.addView(details, new LinearLayout.LayoutParams(0, -2, 1));
        details.addView(label(name, 16, textColor, true));
        TextView desc = label(description, 12, 0xffc7c7c7, false);
        desc.setMaxLines(2);
        details.addView(desc);
        String rating = app.isNull("rating") ? "" : app.optString("rating", "");
        int downloads = app.optInt("downloads", 0);
        String meta = (rating.isEmpty() ? "بدون تقييم" : "★ " + rating) + "  •  " + downloads + " تنزيل";
        details.addView(label(meta, 11, 0xffa9a9a9, false));
        TextView action = label("التفاصيل  ›", 13, gold, true);
        card.addView(action);
        card.setOnClickListener(v -> showDetails(app));
    }

    private void loadIcon(ImageView view, String url) {
        io.execute(() -> {
            HttpURLConnection c = null;
            try {
                String resolved = url.startsWith("/") ? BASE + url : url;
                if (!resolved.startsWith("https://")) return;
                c = (HttpURLConnection) new URL(resolved).openConnection();
                c.setConnectTimeout(7000);
                c.setReadTimeout(7000);
                c.setInstanceFollowRedirects(false);
                android.graphics.Bitmap bitmap = android.graphics.BitmapFactory.decodeStream(c.getInputStream());
                if (bitmap != null) runOnUiThread(() -> view.setImageBitmap(bitmap));
            } catch (Exception ignored) {
                // A missing icon must not prevent the catalog from opening.
            } finally {
                if (c != null) c.disconnect();
            }
        });
    }

    private void showDetails(JSONObject app) {
        detailsOpen = true;
        final String name = app.optString("name", "التطبيق");
        final String description = app.optString("description", "لا يوجد وصف متاح حالياً.");
        final String source = app.optString("source_url", "");
        final String download = app.optString("download_url", "");
        final String iconUrl = app.optString("icon_url", "");

        content.removeAllViews();
        addAction("‹ رجوع إلى المتجر", () -> loadCatalog(search.getText().toString().trim()));

        LinearLayout hero = new LinearLayout(this);
        hero.setOrientation(LinearLayout.VERTICAL);
        hero.setGravity(Gravity.CENTER_HORIZONTAL);
        hero.setPadding(18, 22, 18, 22);
        hero.setBackground(shape(panel, 20));
        LinearLayout.LayoutParams hp = new LinearLayout.LayoutParams(-1, -2);
        hp.setMargins(0, 12, 0, 14);
        content.addView(hero, hp);

        ImageView icon = new ImageView(this);
        icon.setImageDrawable(shape(gold, 18));
        hero.addView(icon, new LinearLayout.LayoutParams(88, 88));
        if (iconUrl.startsWith("https://") || iconUrl.startsWith("/")) loadIcon(icon, iconUrl);
        TextView title = label(name, 21, textColor, true);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, 12, 0, 4);
        hero.addView(title);
        TextView category = label(app.optString("category", "عام"), 13, gold, true);
        category.setGravity(Gravity.CENTER);
        hero.addView(category);

        LinearLayout actions = new LinearLayout(this);
        actions.setGravity(Gravity.CENTER);
        actions.setPadding(0, 12, 0, 4);
        hero.addView(actions);
        if (!download.isEmpty()) {
            TextView install = label("تنزيل التطبيق", 15, black, true);
            install.setGravity(Gravity.CENTER);
            install.setPadding(22, 12, 22, 12);
            install.setBackground(shape(gold, 24));
            actions.addView(install);
            install.setOnClickListener(v -> openUrl(download));
        } else {
            TextView unavailable = label("التنزيل غير متاح حالياً", 13, 0xffffcc80, true);
            unavailable.setGravity(Gravity.CENTER);
            actions.addView(unavailable);
        }

        addDetailSection("نبذة عن التطبيق", description);
        String rating = app.isNull("rating") ? "لا يوجد تقييم بعد" : "★ " + app.optString("rating", "");
        addDetailSection("التقييم والتنزيلات", rating + "  •  " + app.optInt("downloads", 0) + " تنزيل");
        addDetailSection("معلومات التطبيق",
            "المطوّر: " + app.optString("developer", "غير محدد") +
            "\nالإصدار: " + app.optString("version", "غير محدد") +
            "\nاسم الحزمة: " + app.optString("package_name", "غير متاح") +
            "\nنوع الترخيص: " + app.optString("license", "غير محدد"));
        if (!source.isEmpty()) addAction("زيارة صفحة المصدر الرسمية", () -> openUrl(source));
    }

    private void addDetailSection(String heading, String value) {
        LinearLayout section = new LinearLayout(this);
        section.setOrientation(LinearLayout.VERTICAL);
        section.setPadding(14, 12, 14, 12);
        section.setBackground(shape(panel, 16));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.setMargins(0, 7, 0, 7);
        content.addView(section, params);
        section.addView(label(heading, 16, gold, true));
        TextView body = label(value, 13, textColor, false);
        body.setPadding(0, 8, 0, 0);
        body.setMaxLines(12);
        section.addView(body);
    }

    private void addAction(String text, Runnable action) {
        TextView button = label(text, 15, gold, true);
        button.setPadding(8, 16, 8, 16);
        content.addView(button);
        button.setOnClickListener(v -> action.run());
    }

    private void openUrl(String url) {
        if (url == null || url.trim().isEmpty()) {
            Toast.makeText(this, "لا يوجد رابط متاح لهذا العنصر.", Toast.LENGTH_SHORT).show();
            return;
        }
        String resolved = url.startsWith("/") ? BASE + url : url;
        if (!resolved.startsWith("https://")) {
            Toast.makeText(this, "تم حظر رابط غير آمن.", Toast.LENGTH_SHORT).show();
            return;
        }
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(resolved)));
        } catch (Exception e) {
            Toast.makeText(this, "تعذر فتح الرابط.", Toast.LENGTH_SHORT).show();
        }
    }

    @Override public void onBackPressed() {
        if (detailsOpen) {
            loadCatalog(search.getText().toString().trim());
        } else {
            super.onBackPressed();
        }
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        io.shutdownNow();
    }
}
