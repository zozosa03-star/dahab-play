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

async function loadApps() {
  try {
    const params = new URLSearchParams();
    const q = searchInput?.value.trim() || "";
    if (q) params.set("q", q);
    if (activeCategory) params.set("category", activeCategory);
    const response = await fetch("/api/apps?" + params.toString());
    if (!response.ok) throw new Error("API unavailable");
    const { apps = [] } = await response.json();
    const socialApps = [
      { name: "فيسبوك", category: "تواصل", description: "تواصل مع الأصدقاء والعائلة وشارك المنشورات.", version: "رسمي", icon_url: "https://www.facebook.com/images/fb_icon_325x325.png", download_url: "https://play.google.com/store/apps/details?id=com.facebook.katana" },
      { name: "تلغرام", category: "تواصل", description: "مراسلة سريعة ومكالمات ومجموعات وقنوات.", version: "رسمي", icon_url: "https://telegram.org/img/t_logo.png", download_url: "https://play.google.com/store/apps/details?id=org.telegram.messenger" },
      { name: "واتساب", category: "تواصل", description: "مراسلة ومكالمات صوتية ومرئية.", version: "رسمي", icon_url: "https://www.whatsapp.com/favicon.ico", download_url: "https://play.google.com/store/apps/details?id=com.whatsapp" },
      { name: "ببجي موبايل", category: "ألعاب", description: "لعبة باتل رويال متعددة اللاعبين من Level Infinite.", version: "رسمي", icon_url: "https://www.pubgmobile.com/common/images/icon_logo.jpg", download_url: "https://play.google.com/store/apps/details?id=com.tencent.ig" }
    ];
    const query = searchInput?.value.trim().toLocaleLowerCase() || "";
    const curated = socialApps.filter(app =>
      (!activeCategory || activeCategory === app.category) &&
      (!query || (app.name + " " + app.description).toLocaleLowerCase().includes(query))
    );
    const databaseApps = apps.filter(app =>
      !socialApps.some(item => item.name === app.name) &&
      (!activeCategory || app.category === activeCategory)
    );
    const visibleApps = [...curated, ...databaseApps];
    count.textContent = `${visibleApps.length} تطبيق`;
    root.innerHTML = visibleApps.length ? visibleApps.map(app => `

      <article class="app">
        ${app.icon_url ? `<img src="${escapeHtml(app.icon_url)}" alt="" loading="lazy" width="56" height="56">` : ""}
        <div class="meta">${escapeHtml(app.category || "أخرى")}</div>
        <h3>${escapeHtml(app.name)}</h3>
        <p>${escapeHtml(app.description || "لا يوجد وصف بعد")}</p>
        <div class="meta">الإصدار: ${escapeHtml(app.version || "—")} · التنزيلات: ${Number(app.downloads)||0} · التقييم: ${app.rating || "—"}</div>
        ${app.download_url ? `<a class="download-btn" href="${escapeHtml(app.download_url)}" target="_blank" rel="noopener noreferrer">تنزيل رسمي</a>` : ""}
      </article>`).join("") : '<article class="empty">ما في تطبيقات منشورة بهالقسم حالياً.</article>';
  } catch {
    count.textContent = "وضع المعاينة";
    root.innerHTML = '<article class="empty">واجهة المتجر جاهزة. تأكد من تجهيز قاعدة البيانات وربط خدمة API.</article>';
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
