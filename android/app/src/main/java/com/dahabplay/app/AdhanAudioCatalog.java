package com.dahabplay.app;

/**
 * The prayer sound picker is intentionally limited to Mishary Rashid Alafasy.
 * Islamweb identifies this recording as his adhan. Its page is a listening
 * reference only; redistribution/offline bundling permission and a verified
 * direct media URL have not yet been established.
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
        return "التسجيل منسوب للشيخ مشاري راشد العفاسي على إسلام ويب.\n"
            + "للاستماع: https://audio.islamweb.net/audio/info/206930\n"
            + "لم يتم التحقق بعد من إذن إعادة التوزيع أو رابط ملف مباشر.";
    }

    static String url(String id) { return ""; }

    static boolean isValid(String id) { return "mishary".equals(id); }
}
