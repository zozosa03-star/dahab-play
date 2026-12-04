const root = document.querySelector("#apps");
const count = document.querySelector("#count");
const searchInput = document.querySelector("#search");
const categories = document.querySelector("#categories");
const year = document.querySelector("#year");
let activeCategory = "";

if (year) year.textContent = new Date().getFullYear();

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

let catalogApps = [];

function showAppDetails(app) {
  root.innerHTML = `
    <button class="back-to-apps" type="button" id="back-to-apps">← رجوع للتطبيقات</button>
    <article class="app-details">
      ${app.icon_url ? `<img class="detail-icon" src="${escapeHtml(app.icon_url)}" alt="${escapeHtml(app.name)}">` : '<div class="detail-icon icon-fallback">D</div>'}
      <h2>${escapeHtml(app.name)}</h2>
      <p>${escapeHtml(app.description || "لا يوجد وصف متاح بعد.")}</p>
      <div class="meta">التصنيف: ${escapeHtml(app.category || "أخرى")} · الإصدار: ${escapeHtml(app.version || "—")} · التنزيلات: ${Number(app.downloads)||0} · التقييم: ${escapeHtml(app.rating ?? "—")}</div>
      <a class="install-link" href="${escapeHtml(app.download_url || "#")}" ${app.download_url ? 'rel="noopener"' : 'aria-disabled="true"'}>تنزيل التطبيق</a>
    </article>`;
  document.querySelector("#back-to-apps")?.addEventListener("click", renderApps);
}

function renderApps() {
  count.textContent = `${catalogApps.length} تطبيق`;
  root.className = "apps icon-grid";
  root.innerHTML = catalogApps.length ? catalogApps.map((app, index) => `
    <button class="app-icon" type="button" data-app-index="${index}" aria-label="تفاصيل ${escapeHtml(app.name)}">
      ${app.icon_url ? `<img src="${escapeHtml(app.icon_url)}" alt="" loading="lazy">` : '<span class="icon-fallback">D</span>'}
      <span>${escapeHtml(app.name)}</span>
    </button>`).join("") : '<article class="empty">ما في تطبيقات منشورة بهالقسم حالياً.</article>';
  root.querySelectorAll("[data-app-index]").forEach(button => button.addEventListener("click", () => {
    const app = catalogApps[Number(button.dataset.appIndex)];
    if (app) showAppDetails(app);
  }));
}

async function loadApps() {
  try {
    const params = new URLSearchParams();
    const q = searchInput?.value.trim() || "";
    if (q) params.set("q", q);
    if (activeCategory) params.set("category", activeCategory);
    const response = await fetch("/api/apps?" + params.toString());
    if (!response.ok) throw new Error("API unavailable");
    const { apps = [] } = await response.json();
    catalogApps = apps;
    renderApps();
  } catch {
    count.textContent = "وضع المعاينة";
    root.innerHTML = '<article class="empty">تعذر تحميل التطبيقات حالياً. تحقق من اتصال المتجر.</article>';
  }
}

searchInput?.addEventListener("input", loadApps);
categories?.addEventListener("click", event => {
  const button = event.target.closest("button[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category || "";
  categories.querySelectorAll("button").forEach(item => item.classList.toggle("active", item === button));
  loadApps();
});

document.querySelector("#login")?.addEventListener("click", () =>
  alert("تسجيل الدخول سيتم ربطه بمزوّد مصادقة موثوق قبل الإطلاق.")
);

const assistant = document.querySelector("#assistant");
const openBot = document.querySelector("#bot-open");
const closeBot = document.querySelector("#bot-close");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatMessages = document.querySelector("#chat-messages");

function toggleBot(open) {
  assistant?.classList.toggle("open", open);
  openBot?.setAttribute("aria-expanded", String(open));
  if (open) chatInput?.focus();
}
openBot?.addEventListener("click", () => toggleBot(true));
closeBot?.addEventListener("click", () => toggleBot(false));

function addMessage(text, className) {
  const message = document.createElement("p");
  message.className = className;
  message.textContent = text;
  chatMessages.append(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return message;
}

chatForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;
  addMessage(message, "user-message");
  chatInput.value = "";
  const pending = addMessage("عم فكّر...", "bot-message");
  const submit = chatForm.querySelector("button");
  submit.disabled = true;
  try {
    const response = await fetch("/api/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "تعذر الاتصال بالمساعد");
    pending.textContent = data.reply || "ما قدرت أجهز جواب هالمرة.";
  } catch (error) {
    pending.textContent = error.message || "صار خطأ بالاتصال. جرّب مرة ثانية.";
  } finally {
    submit.disabled = false;
    chatInput.focus();
  }
});

loadApps();
loadStoreAds();

function safeAdUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value, window.location.origin);
    return ["https:", window.location.protocol].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
}

function adLink(ad, child) {
  const target = safeAdUrl(ad.target_url);
  if (!target) return child;
  const link = document.createElement("a");
  link.href = target;
  link.rel = "noopener noreferrer";
  link.target = "_blank";
  link.append(child);
  return link;
}

function adContent(ad) {
  const wrapper = document.createElement("article");
  const title = document.createElement("h3");
  title.textContent = ad.title || "إعلان";
  wrapper.append(title);
  const mediaUrl = safeAdUrl(ad.creative_url || ad.image_url);
  if (ad.content_type === "html" && ad.html_code) {
    const frame = document.createElement("iframe");
    frame.title = ad.title || "إعلان";
    frame.sandbox = "";
    frame.referrerPolicy = "no-referrer";
    frame.srcdoc = ad.html_code;
    frame.style.cssText = "width:100%;min-height:120px;border:0;border-radius:10px;background:#fff";
    wrapper.append(frame);
  } else if (ad.content_type === "video" && mediaUrl) {
    const video = document.createElement("video");
    video.src = mediaUrl;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    wrapper.append(video);
  } else if (["image","gif"].includes(ad.content_type) && mediaUrl) {
    const image = document.createElement("img");
    image.src = mediaUrl;
    image.alt = ad.title || "إعلان";
    image.loading = "lazy";
    wrapper.append(image);
  }
  if (ad.text_content || ad.description) {
    const copy = document.createElement("p");
    copy.textContent = ad.text_content || ad.description;
    wrapper.append(copy);
  }
  return adLink(ad, wrapper);
}

function showAdList(elementId, items, className) {
  const host = document.querySelector("#" + elementId);
  if (!host || !items.length) return;
  host.hidden = false;
  host.className += " " + className;
  items.forEach(ad => host.append(adContent(ad)));
}

async function loadStoreAds() {
  try {
    const response = await fetch("/api/ads", { headers: { Accept: "application/json" } });
    if (!response.ok) return;
    const { ads = [] } = await response.json();
    const by = placement => ads.filter(ad => ad.placement === placement);
    showAdList("ad-home-banner", by("home_banner").slice(0, 1), "ad-home");
    const ticker = document.querySelector("#ad-ticker");
    const tickerAds = by("ticker");
    if (ticker && tickerAds.length) {
      ticker.hidden = false;
      const text = document.createElement("span");
      text.textContent = tickerAds.map(ad => ad.text_content || ad.title).join("   ✦   ");
      ticker.append(text);
    }
    const slider = document.querySelector("#ad-slider");
    const slides = by("home_slider");
    if (slider && slides.length) {
      slider.hidden = false;
      slides.forEach((ad, index) => {
        const slide = document.createElement("div");
        slide.className = "ad-slide" + (index === 0 ? " active" : "");
        slide.append(adContent(ad));
        slider.append(slide);
      });
      if (slides.length > 1) {
        let active = 0;
        window.setInterval(() => {
          const nodes = slider.querySelectorAll(".ad-slide");
          nodes[active]?.classList.remove("active");
          active = (active + 1) % nodes.length;
          nodes[active]?.classList.add("active");
        }, 3000);
      }
    }
    showAdList("ad-video", by("video").slice(0, 1), "ad-video-content");
    showAdList("ad-gif", by("gif").slice(0, 1), "ad-gif-content");
    showAdList("ad-featured", by("featured"), "ad-featured-content");
    showAdList("ad-bottom", by("bottom_banner").slice(0, 1), "ad-bottom-content");
  } catch { /* Ads are optional; keep the store usable if the feed is unavailable. */ }
}



const advertiserType = document.querySelector("#advertiser-ad-type");
const creativeFileLabel = document.querySelector("#creative-file-label");
const creativeCodeLabel = document.querySelector("#creative-code-label");
const creativeFile = document.querySelector("#advertiser-creative");
const creativeCode = document.querySelector('#advertiser-request-form [name="html_code"]');
function updateAdvertiserCreativeFields() {
  const codeMode = advertiserType?.value === "banner_code";
  if (creativeFileLabel) creativeFileLabel.hidden = codeMode;
  if (creativeCodeLabel) creativeCodeLabel.hidden = !codeMode;
  if (creativeFile) creativeFile.required = !codeMode;
  if (creativeCode) creativeCode.required = codeMode;
}
advertiserType?.addEventListener("change", updateAdvertiserCreativeFields);
updateAdvertiserCreativeFields();

document.querySelector("#advertiser-request-form")?.addEventListener("submit", async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const status = document.querySelector("#advertiser-request-status");
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  status.textContent = "جارٍ إرسال الطلب...";
  try {
    const response = await fetch("/api/advertising/inquiries", { method: "POST", body: new FormData(form) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || "تعذر إرسال الطلب.");
    status.textContent = data.message + " رقم طلبك: " + data.id + " — احتفظ به لمتابعة السعر والدفع.";
    document.querySelector('#advertiser-status-form [name="id"]').value = data.id;
    form.reset();
    updateAdvertiserCreativeFields();
  } catch (error) {
    status.textContent = error.message || "تعذر إرسال الطلب.";
  } finally { button.disabled = false; }
});

let currentAdvertiserInquiryId = "";
const advertiserStatusForm = document.querySelector("#advertiser-status-form");
const advertiserStatusResult = document.querySelector("#advertiser-status-result");
const advertiserPaymentForm = document.querySelector("#advertiser-payment-form");
function showAdvertiserStatus(inquiry) {
  advertiserStatusResult.replaceChildren();
  advertiserPaymentForm.hidden = true;
  const labels = {
    pending: "قيد مراجعة المالك",
    approved: "تمت الموافقة المبدئية",
    rejected: "مرفوض",
    awaiting_payment: "بانتظار الدفع",
    pending_verification: "إثبات الدفع بانتظار مراجعة المالك",
    verified: "تم تأكيد الدفع",
    not_requested: "لم يُطلب الدفع بعد"
  };
  const lines = [
    "الإعلان: " + (inquiry.title || ""),
    "حالة الطلب: " + (labels[inquiry.status] || inquiry.status || "—"),
    "السعر: " + (inquiry.quoted_amount_minor == null ? "لم يحدد بعد" : Number(inquiry.quoted_amount_minor).toLocaleString("ar") + " " + (inquiry.currency || "SYP")),
    "المدة: " + (inquiry.duration_days || "—") + " يوم",
    "مكان العرض: " + (inquiry.placement || "—"),
    "حالة الدفع: " + (labels[inquiry.payment_status] || inquiry.payment_status || "—")
  ];
  if (inquiry.published_ad_id) lines.push("الإعلان منشور على المتجر.");
  if (inquiry.payment_review_note) lines.push("ملاحظة المراجعة: " + inquiry.payment_review_note);
  advertiserStatusResult.textContent = lines.join("\n");
  currentAdvertiserInquiryId = inquiry.id;
  advertiserPaymentForm.hidden = !(inquiry.status === "approved" && ["awaiting_payment","rejected"].includes(inquiry.payment_status));
}
advertiserStatusForm?.addEventListener("submit", async event => {
  event.preventDefault();
  const id = advertiserStatusForm.elements.id.value.trim();
  advertiserStatusResult.textContent = "جارٍ جلب حالة الطلب...";
  advertiserPaymentForm.hidden = true;
  try {
    const response = await fetch("/api/advertising/inquiries/" + encodeURIComponent(id), { headers: { Accept: "application/json" }, cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || "لم يتم العثور على الطلب.");
    showAdvertiserStatus(data.inquiry);
  } catch (error) { advertiserStatusResult.textContent = error.message; }
});
advertiserPaymentForm?.addEventListener("submit", async event => {
  event.preventDefault();
  if (!currentAdvertiserInquiryId) return;
  const button = advertiserPaymentForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const response = await fetch("/api/advertising/inquiries/" + encodeURIComponent(currentAdvertiserInquiryId) + "/payment", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ payment_reference: advertiserPaymentForm.elements.payment_reference.value.trim() })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || data.error || "تعذر إرسال إثبات الدفع.");
    advertiserStatusResult.textContent = data.message;
    advertiserPaymentForm.reset();
    advertiserPaymentForm.hidden = true;
  } catch (error) { advertiserStatusResult.textContent = error.message; }
  finally { button.disabled = false; }
});
