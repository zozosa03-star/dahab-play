package com.dahabplay.app;

/** Curated, preconfigured adhan streams. The recordings are CC0 public-domain
 * dedications hosted by Wikimedia Commons: "Beautiful adhan" by Adam-synagda
 * (CC0, 2022) and "Adhan.ogg" by Aishatu98 (CC0, 2026). Playback streams them
 * directly and never asks the user to select or copy an audio file from storage.
 */
final class AdhanAudioCatalog {
    static final String DEFAULT_ID = "beautiful";
    private static final String[] IDS = {"beautiful", "classic"};
    private static final String[] LABELS = {"أذان كامل · ٢:٣٤", "صوت أذان قصير · ٠:٤٢"};

    private AdhanAudioCatalog() {}

    static String[] ids() { return IDS.clone(); }
    static String[] labels() { return LABELS.clone(); }

    static String label(String id) {
        for (int i = 0; i < IDS.length; i++) if (IDS[i].equals(id)) return LABELS[i];
        return LABELS[0];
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
