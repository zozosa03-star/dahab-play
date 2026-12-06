package com.dahabplay.app;

/** Wikimedia Commons CC0 adhan recordings. The uploader is not necessarily
 * the reciter; keep the picker labels neutral and expose source credits.
 * These are network streams in this prototype, not offline bundled assets.
 */
final class AdhanAudioCatalog {
    static final String DEFAULT_ID = "beautiful";
    private static final String[] IDS = {"beautiful", "classic"};
    private static final String[] LABELS = {"تسجيل أذان كامل · ٢:٣٤", "تسجيل أذان قصير · ٠:٤٢"};

    private AdhanAudioCatalog() {}

    static String[] ids() { return IDS.clone(); }
    static String[] labels() { return LABELS.clone(); }

    static String label(String id) {
        for (int i = 0; i < IDS.length; i++) if (IDS[i].equals(id)) return LABELS[i];
        return LABELS[0];
    }

    static String credit(String id) {
        if ("classic".equals(id)) {
            return "المصدر: Wikimedia Commons · الرافع: Aishatu98 · CC0 1.0\n"
                + "https://commons.wikimedia.org/wiki/File:Adhan.ogg\n"
                + "اسم الرافع ليس بالضرورة اسم المؤذّن.";
        }
        return "المصدر: Wikimedia Commons · الرافع: Adam-synagda · CC0 1.0\n"
            + "https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg\n"
            + "اسم الرافع ليس بالضرورة اسم المؤذّن.";
    }

    static String url(String id) {
        if ("classic".equals(id)) {
            return "https://upload.wikimedia.org/wikipedia/commons/e/e7/Adhan.ogg";
        }
        return "https://upload.wikimedia.org/wikipedia/commons/b/b0/Beautiful_adhan.ogg";
    }

    static boolean isValid(String id) {
        return "beautiful".equals(id) || "classic".equals(id);
    }
}
