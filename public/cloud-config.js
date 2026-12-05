/* Cloud-managed storefront settings. Safe by default: only validated presentation values are applied. */
(async function loadDahabCloudConfig(){
  try {
    const response = await fetch("/api/public/config", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) return;
    const payload = await response.json();
    const config = payload && payload.config;
    if (!config || Number(config.version) !== 1) return;
    window.DahabCloudConfig = Object.freeze(config);
    const accent = String(config.appearance?.accentColor || "");
    if (/^#[0-9a-f]{6}$/i.test(accent)) document.documentElement.style.setProperty("--gold", accent);
    const allowed = Array.isArray(config.navigation?.categories) ? new Set(config.navigation.categories.map(String)) : null;
    if (allowed) document.querySelectorAll("#categories [data-category]").forEach(button => {
      button.hidden = !allowed.has(button.dataset.category);
    });
    const labels = config.labels && typeof config.labels === "object" ? config.labels : {};
    Object.entries(labels).forEach(([key, value]) => {
      if (!/^[a-z0-9_-]{1,48}$/i.test(key) || typeof value !== "string") return;
      document.querySelectorAll('[data-cloud-label="' + key + '"]').forEach(node => {
        node.textContent = value.slice(0, 100);
      });
    });
    document.dispatchEvent(new CustomEvent("dahab:cloud-config", { detail: config }));
  } catch (_) {
    // The storefront remains usable with its built-in defaults when cloud config is unavailable.
  }
})();
