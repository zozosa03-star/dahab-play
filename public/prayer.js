(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const names = [
    ["Fajr", "الفجر"], ["Dhuhr", "الظهر"], ["Asr", "العصر"],
    ["Maghrib", "المغرب"], ["Isha", "العشاء"]
  ];
  const clock = $("#prayer-clock");
  const hijri = $("#prayer-hijri");
  const gregorian = $("#prayer-gregorian");
  const timezone = $("#prayer-timezone");
  const status = $("#prayer-status");
  const cityInput = $("#prayer-city");
  const countryInput = $("#prayer-country");
  const timesRoot = $("#prayer-times");
  const nextRoot = $("#prayer-next");
  const notificationToggle = $("#prayer-notifications");
  const adhanToggle = $("#prayer-adhan-enabled");
  const audio = $("#prayer-adhan-audio");
  const fileInput = $("#prayer-adhan-file");
  const STORAGE_KEY = "dahab-prayer-settings-v1";
  const FIRED_KEY = "dahab-prayer-fired-v1";
  let currentTimings = null;
  let currentDateKey = "";
  let locationCoords = null;
  let audioObjectUrl = "";
  let lastAlertKey = "";

  function localDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  function apiDate(date = new Date()) {
    return String(date.getDate()).padStart(2, "0") + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" + date.getFullYear();
  }
  function cleanTime(value) {
    return String(value || "").match(/\d{1,2}:\d{2}/)?.[0] || "";
  }
  function minutesOf(value) {
    const match = cleanTime(value).match(/^(\d{1,2}):(\d{2})$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : NaN;
  }
  function updateClock() {
    const now = new Date();
    if (clock) clock.textContent = new Intl.DateTimeFormat("ar", {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true
    }).format(now);
    if (gregorian) gregorian.textContent = new Intl.DateTimeFormat("ar", {
      weekday: "long", year: "numeric", month: "long", day: "numeric"
    }).format(now);
    if (hijri) {
      try {
        hijri.textContent = new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura", {
          year: "numeric", month: "long", day: "numeric"
        }).format(now);
      } catch { hijri.textContent = "التاريخ الهجري غير مدعوم في هذا الجهاز"; }
    }
    if (timezone) timezone.textContent = Intl.DateTimeFormat().resolvedOptions().timeZone || "التوقيت المحلي";
    updateNextPrayer();
    checkPrayerAlert();
  }
  function savedSettings() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
    catch { return {}; }
  }
  function saveSettings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      city: cityInput?.value.trim() || "",
      country: countryInput?.value.trim() || "",
      notifications: !!notificationToggle?.checked,
      adhanEnabled: !!adhanToggle?.checked,
      prayerAlerts: Object.fromEntries([...document.querySelectorAll("[data-prayer-alert]")].map(input => [input.dataset.prayerAlert, input.checked])),
      voice: "mishary",
      coords: locationCoords
    }));
    syncNativePrayerAlarms();
  }
  function syncNativePrayerAlarms() {
    if (typeof window.DahabNative?.setAdhanEnabled === "function") {
      try { window.DahabNative.setAdhanEnabled(!!adhanToggle?.checked); } catch { }
    }
    if (!currentTimings || typeof window.DahabNative?.schedulePrayerAlarms !== "function") return;
    const settings = savedSettings();
    const enabled = {};
    for (const [key] of names) {
      const individual = settings.prayerAlerts?.[key];
      enabled[key] = !!settings.notifications && (individual === undefined || !!individual);
    }
    try { window.DahabNative.schedulePrayerAlarms(JSON.stringify({ timings: currentTimings, enabled })); }
    catch { setStatus("تعذر مزامنة تنبيهات أندرويد. افتح التطبيق مجدداً وحاول.", true); }
  }
  function setStatus(message, error = false) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", error);
  }
  function renderTimes(timings) {
    currentTimings = timings;
    currentDateKey = localDateKey();
    if (timesRoot) timesRoot.innerHTML = names.map(([key, label]) =>
      '<div class="prayer-time-card"><span>' + label + '</span><strong>' +
      (cleanTime(timings[key]) || "—:—") + '</strong></div>'
    ).join("");
    updateNextPrayer();
    syncNativePrayerAlarms();
  }
  function updateNextPrayer() {
    if (!currentTimings || !nextRoot) return;
    const now = new Date();
    const current = now.getHours() * 60 + now.getMinutes();
    const upcoming = names.map(([key, label]) => ({
      key, label, minutes: minutesOf(currentTimings[key]), time: cleanTime(currentTimings[key])
    })).filter(item => Number.isFinite(item.minutes) && item.minutes > current);
    let next = upcoming[0];
    let tomorrow = false;
    if (!next) {
      next = { key: "Fajr", label: "الفجر", minutes: minutesOf(currentTimings.Fajr), time: cleanTime(currentTimings.Fajr) };
      tomorrow = true;
    }
    if (!next || !Number.isFinite(next.minutes)) return;
    let delta = next.minutes - current;
    if (tomorrow) delta += 1440;
    const hours = Math.floor(delta / 60);
    const mins = delta % 60;
    const secs = 59 - now.getSeconds();
    const countdown = [hours, mins, secs].map(v => String(Math.max(0, v)).padStart(2, "0")).join(":");
    $("#prayer-next-name").textContent = next.label + (tomorrow ? " غداً" : "");
    $("#prayer-countdown").textContent = countdown;
    nextRoot.hidden = false;
  }
  async function fetchTimings(kind, value) {
    const date = apiDate();
    let url;
    if (kind === "coords") {
      url = "https://api.aladhan.com/v1/timings/" + date + "?latitude=" +
        encodeURIComponent(value.latitude) + "&longitude=" + encodeURIComponent(value.longitude) + "&method=3";
    } else {
      const city = cityInput.value.trim();
      const country = countryInput.value.trim();
      if (!city || !country) throw new Error("اكتب اسم المدينة والدولة أو استخدم تحديد الموقع.");
      url = "https://api.aladhan.com/v1/timingsByCity/" + date + "?city=" +
        encodeURIComponent(city) + "&country=" + encodeURIComponent(country) + "&method=3";
    }
    setStatus("جارٍ جلب مواقيت الصلاة…");
    const response = await fetch(url, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error("تعذر الاتصال بخدمة مواقيت الصلاة.");
    const payload = await response.json();
    if (payload.code !== 200 || !payload.data?.timings) throw new Error("لم تصل مواقيت صحيحة لهذه المدينة.");
    renderTimes(payload.data.timings);
    const h = payload.data.date?.hijri;
    if (h?.date && hijri) hijri.textContent = h.day + " " + (h.month?.ar || "") + " " + h.year + " هـ";
    const place = kind === "coords" ? "موقعك الحالي" : cityInput.value.trim() + "، " + countryInput.value.trim();
    setStatus("تم تحديث مواقيت الصلاة لـ " + place + " · طريقة الحساب: رابطة العالم الإسلامي.");
    saveSettings();
  }
  async function loadCity() {
    locationCoords = null;
    try { await fetchTimings("city"); }
    catch (error) { setStatus(error.message || "تعذر تحميل المواقيت.", true); }
  }
  function useLocation() {
    if (!navigator.geolocation) {
      setStatus("تحديد الموقع غير مدعوم في هذا المتصفح. اكتب المدينة والدولة.", true);
      return;
    }
    setStatus("بانتظار إذن الموقع من الهاتف…");
    navigator.geolocation.getCurrentPosition(async position => {
      locationCoords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };
      try { await fetchTimings("coords", locationCoords); }
      catch (error) { setStatus(error.message || "تعذر تحميل المواقيت.", true); }
    }, error => {
      const message = error.code === 1 ? "لم تسمح بالوصول للموقع. اكتب المدينة والدولة يدوياً." :
        "تعذر تحديد الموقع. تأكد من تفعيل GPS ثم حاول مجدداً.";
      setStatus(message, true);
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 300000 });
  }
  async function enableNotifications() {
    if (typeof window.DahabNative?.schedulePrayerAlarms === "function") {
      try { window.DahabNative.requestPrayerPermissions(); } catch { }
      setStatus("طلبنا أذونات إشعارات ومواعيد الصلاة من أندرويد. وافق عليها من نافذة الهاتف.");
      saveSettings();
      return;
    }
    if (!("Notification" in window)) {
      notificationToggle.checked = false;
      setStatus("هذا المتصفح لا يدعم إشعارات النظام.", true);
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      notificationToggle.checked = false;
      setStatus("لم يتم السماح بالإشعارات. يمكنك تفعيلها من إعدادات المتصفح.", true);
    } else {
      setStatus("تم تفعيل التنبيه أثناء عمل دهب بلاي. التنبيه عند إغلاق التطبيق يحتاج نسخة أندرويد أصلية.");
    }
    saveSettings();
  }
  function checkPrayerAlert() {
    if (!notificationToggle?.checked || !currentTimings || !("Notification" in window) || Notification.permission !== "granted") return;
    const now = new Date();
    const nowMinute = now.getHours() * 60 + now.getMinutes();
    for (const [key, label] of names) {
      const individualToggle = document.querySelector('[data-prayer-alert="' + key + '"]');
      if (individualToggle && !individualToggle.checked) continue;
      const prayerMinute = minutesOf(currentTimings[key]);
      if (!Number.isFinite(prayerMinute) || nowMinute !== prayerMinute || now.getSeconds() > 15) continue;
      const alertKey = localDateKey() + ":" + key;
      if (alertKey === lastAlertKey || localStorage.getItem(FIRED_KEY) === alertKey) return;
      lastAlertKey = alertKey;
      localStorage.setItem(FIRED_KEY, alertKey);
      navigator.serviceWorker?.ready.then(registration => {
        if (registration?.showNotification) {
          registration.showNotification("حان الآن وقت صلاة " + label, {
            body: "حيّ على الصلاة · دهب بلاي",
            icon: "/icon.svg",
            tag: "dahab-prayer-" + alertKey,
            renotify: false
          });
        } else new Notification("حان الآن وقت صلاة " + label, { body: "دهب بلاي" });
      }).catch(() => {});
      if (adhanToggle?.checked && audio?.src) audio.play().catch(() => {
        setStatus("تعذر تشغيل ملف الأذان تلقائياً؛ اضغط تشغيل بعد فتح الصفحة.", true);
      });
      break;
    }
  }
  $("#prayer-load-city")?.addEventListener("click", loadCity);
  $("#prayer-use-location")?.addEventListener("click", useLocation);
  notificationToggle?.addEventListener("change", async () => {
    if (notificationToggle.checked) await enableNotifications();
    else saveSettings();
  });
  adhanToggle?.addEventListener("change", saveSettings);
  document.querySelectorAll("[data-prayer-alert]").forEach(input => input.addEventListener("change", saveSettings));
  cityInput?.addEventListener("change", saveSettings);
  countryInput?.addEventListener("change", saveSettings);
  fileInput?.addEventListener("click", event => {
    if (typeof window.DahabNative?.pickAdhanAudio === "function") {
      event.preventDefault();
      try { window.DahabNative.pickAdhanAudio(); }
      catch { setStatus("تعذر فتح اختيار ملف الأذان من الهاتف.", true); }
    }
  });
  window.onNativeAdhanAudioSelected = saved => {
    if (saved) {
      setStatus("تم حفظ ملف الأذان على الهاتف. سيعمل عند الصلاة حتى لو أغلقت التطبيق.");
    } else {
      setStatus("لم يتم اختيار ملف صوتي صالح أو أن حجمه أكبر من 30 ميغابايت.", true);
    }
  };
  fileInput?.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
    audioObjectUrl = URL.createObjectURL(file);
    audio.src = audioObjectUrl;
    setStatus("تم تحميل ملف الأذان من جهازك لهذه الجلسة. لم يتم رفعه إلى الخادم.");
  });
  const settings = savedSettings();
  if (settings.city) cityInput.value = settings.city;
  if (settings.country) countryInput.value = settings.country;
  const nativeAndroid = typeof window.DahabNative?.schedulePrayerAlarms === "function";
  notificationToggle.checked = !!settings.notifications && (nativeAndroid || (("Notification" in window) && Notification.permission === "granted"));
  adhanToggle.checked = !!settings.adhanEnabled;
  document.querySelectorAll("[data-prayer-alert]").forEach(input => {
    const saved = settings.prayerAlerts?.[input.dataset.prayerAlert];
    input.checked = saved === undefined ? true : !!saved;
  });
  if (settings.coords && Number.isFinite(settings.coords.latitude) && Number.isFinite(settings.coords.longitude)) {
    locationCoords = settings.coords;
    fetchTimings("coords", locationCoords).catch(() => setStatus("تعذر تحديث مواقيت الموقع المحفوظ. استخدم زر تحديد موقعي.", true));
  } else if (settings.city && settings.country) {
    loadCity();
  }
  updateClock();
  setInterval(updateClock, 1000);
  setInterval(() => {
    if (currentDateKey !== localDateKey() && (locationCoords || (cityInput.value && countryInput.value))) {
      if (locationCoords) fetchTimings("coords", locationCoords).catch(() => {});
      else loadCity();
    }
  }, 60000);
})();