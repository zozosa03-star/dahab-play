/* Cloud-managed storefront settings. Safe by default: only validated presentation values are applied. */
(async function loadDahabCloudConfig(){
  try {
    const response = await fetch("/api/public/config", { credentials: "same-origin", cache: "no-store" });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      document.documentElement.dataset.cloudConfig = "error";
      const warning = document.createElement("div");
      warning.id = "cloud-config-warning";
      warning.setAttribute("role", "status");
      warning.textContent = "يعمل المتجر بالتصميم الافتراضي حالياً؛ تعذر تحميل إعدادات المالك السحابية.";
      warning.style.cssText = "margin:8px 16px;padding:10px 14px;border:1px solid #d6a23b;border-radius:10px;background:#fff8e6;color:#5b4210;font-size:13px;text-align:center";
      (document.querySelector("main") || document.body).prepend(warning);
      document.dispatchEvent(new CustomEvent("dahab:cloud-config-error", { detail: { status: response.status, error: detail.error || "cloud_config_unavailable", message: detail.message || "تعذر تحميل إعدادات الواجهة السحابية." } }));
      console.warn("Dahab Play cloud configuration unavailable:", response.status, detail.error || "unknown");
      return;
    }
    const payload = await response.json();
    const config = payload && payload.config;
    if (!config || Number(config.version) !== 1) return;
    window.DahabCloudConfig = Object.freeze(config);
    const appearance=config.appearance||{}, advertising=config.advertising||{};
    if (appearance.theme === "dark") document.documentElement.dataset.storeTheme = "dark";
    else delete document.documentElement.dataset.storeTheme;
    const vars={ "--gold":appearance.accentColor, "--gold-deep":appearance.accentColor, "--bg":appearance.backgroundColor, "--panel":appearance.surfaceColor, "--surface":appearance.surfaceColor, "--dahab-text":appearance.textColor, "--dahab-primary":appearance.primaryColor, "--dahab-ad-text":advertising.textColor, "--dahab-ad-background":advertising.backgroundColor, "--dahab-ad-highlight":advertising.highlightColor };
    Object.entries(vars).forEach(([name,value])=>{if(typeof value==="string"&&/^#[0-9a-f]{6}$/i.test(value))document.documentElement.style.setProperty(name,value)});
    document.documentElement.dataset.cloudConfig = "loaded";
    document.getElementById("cloud-config-warning")?.remove();
    const categoryNames = ["تواصل", "ألعاب", "أدوات", "تعليم", "تعديل", "ترفيه", "كتب", "تسوق", "خدمات", "سفر", "رياضة"];
    const configuredCategories = config.navigation?.categories;
    if (Array.isArray(configuredCategories)) {
      const allowed = new Set(configuredCategories.map(value => String(value).trim()).filter(value => categoryNames.includes(value)));
      document.querySelectorAll("#categories [data-category]").forEach(button => {
        button.hidden = !allowed.has(button.dataset.category);
      });
      const active = document.querySelector("#categories [data-category].active");
      if (active?.hidden) {
        const firstVisible = document.querySelector("#categories [data-category]:not([hidden])");
        if (firstVisible) firstVisible.click();
      }
    }
    const labels = config.labels && typeof config.labels === "object" ? config.labels : {};
    Object.entries(labels).forEach(([key, value]) => {
      if (!/^[a-z0-9_-]{1,48}$/i.test(key) || typeof value !== "string") return;
      document.querySelectorAll('[data-cloud-label="' + key + '"]').forEach(node => { node.textContent = value.slice(0, 100); });
    });
    document.dispatchEvent(new CustomEvent("dahab:cloud-config", { detail: config }));
  } catch (error) {
    document.documentElement.dataset.cloudConfig = "error";
    const warning = document.createElement("div");
    warning.id = "cloud-config-warning";
    warning.setAttribute("role", "status");
    warning.textContent = "يعمل المتجر بالتصميم الافتراضي حالياً؛ تعذر الاتصال بإعدادات المالك السحابية.";
    warning.style.cssText = "margin:8px 16px;padding:10px 14px;border:1px solid #d6a23b;border-radius:10px;background:#fff8e6;color:#5b4210;font-size:13px;text-align:center";
    (document.querySelector("main") || document.body).prepend(warning);
    document.dispatchEvent(new CustomEvent("dahab:cloud-config-error", { detail: { error: "cloud_config_request_failed", message: "تعذر الاتصال بإعدادات الواجهة السحابية." } }));
    console.warn("Dahab Play cloud configuration request failed:", String(error?.message || error));
    // Keep the storefront usable with built-in defaults, but expose the failure for diagnostics.
  }
})();
