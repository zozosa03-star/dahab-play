package com.dahabplay.app;

/**
 * The prayer sound picker is intentionally limited to Mishary Rashid Alafasy.
 * Uses AlAdhan's published "Yet Another Adhan" CDN stream. This is online
 * playback only; the recording is not bundled or redistributed in the APK.
 */
final class AdhanAudioCatalog {
    static final String DEFAULT_ID = "mishary";
    private static final String[] IDS = {"mishary"};
    private static final String[] LABELS = {"الشيخ مشاري راشد العفاسي"};

    private AdhanAudioCatalog() {}

    static String[] ids() { return IDS.clone(); }
    static String[] labels() { return LABELS.clone(); }

    static String label(String id) { return LABELS[0]; }

    static String credit(String id) {
        return "الشيخ: مشاري راشد العفاسي · التسجيل: Yet Another Adhan\n"
            + "المصدر: AlAdhan.com · تشغيل عبر الإنترنت فقط، ولا يُضمّن ملف الصوت داخل APK.\n"
            + "صفحة المصدر: https://aladhan.com/download-adhans";
    }

    static String url(String id) {
        return "https://cdn.aladhan.com/audio/adhans/a9.mp3";
    }

    static boolean isValid(String id) { return "mishary".equals(id); }
}
