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
      { name: "ببجي موبايل", category: "ألعاب", description: "لعبة باتل رويال متعددة اللاعبين من Level Infinite.", version: "رسمي", icon_url: "https://www.pubgmobile.com/common/images/icon_logo.jpg", download_url: "https://play.google.com/store/apps/details?id=com.tencent.ig" },
      { name: "ماسنجر", category: "تواصل", description: "مراسلة الأصدقاء وإجراء المكالمات.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.facebook.orca" },
      { name: "إنستغرام", category: "تواصل", description: "مشاركة الصور والفيديوهات والقصص.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.instagram.android" },
      { name: "سناب شات", category: "تواصل", description: "مشاركة اللحظات والقصص والتواصل.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.snapchat.android" },
      { name: "تيك توك", category: "تواصل", description: "مشاهدة وإنشاء مقاطع فيديو قصيرة.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.zhiliaoapp.musically" },
      { name: "ديسكورد", category: "تواصل", description: "محادثات صوتية ونصية ومجتمعات.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.discord" },
      { name: "إكس", category: "تواصل", description: "متابعة الأخبار والمنشورات والمحادثات.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.twitter.android" },
      { name: "فري فاير", category: "ألعاب", description: "لعبة باتل رويال من Garena.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.dts.freefireth" },
      { name: "كلاش أوف كلانس", category: "ألعاب", description: "ابنِ قريتك ودرّب جيشك وخض المعارك.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.supercell.clashofclans" },
      { name: "كلاش رويال", category: "ألعاب", description: "معارك استراتيجية سريعة بالبطاقات.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.supercell.clashroyale" },
      { name: "روبلوكس", category: "ألعاب", description: "العب تجارب متنوعة واصنع عوالمك.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.roblox.client" },
      { name: "كول أوف ديوتي موبايل", category: "ألعاب", description: "لعبة تصويب ومنافسات متعددة اللاعبين.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.activision.callofduty.shooter" },
      { name: "صب واي سيرفرز", category: "ألعاب", description: "اركض وتجاوز العقبات في لعبة لا نهائية.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.kiloo.subwaysurf" },
      { name: "كاندي كراش", category: "ألعاب", description: "لعبة ألغاز ومطابقة الحلوى.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.king.candycrushsaga" },
      { name: "إي فوتبول", category: "ألعاب", description: "كرة قدم ومباريات تنافسية على الهاتف.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=jp.konami.pesam" },
      { name: "كروم", category: "أدوات", description: "متصفح إنترنت من Google.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.android.chrome" },
      { name: "خرائط Google", category: "أدوات", description: "خرائط وملاحة والبحث عن الأماكن.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.maps" },
      { name: "جيميل", category: "أدوات", description: "إدارة البريد الإلكتروني.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.google.android.gm" },
      { name: "Google Drive", category: "أدوات", description: "حفظ الملفات ومزامنتها ومشاركتها.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.docs" },
      { name: "VLC", category: "أدوات", description: "مشغل فيديو وصوت لمجموعة واسعة من الصيغ.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=org.videolan.vlc" },
      { name: "Files من Google", category: "أدوات", description: "إدارة الملفات وتنظيف مساحة الهاتف.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.google.android.apps.nbu.files" },
      { name: "Adobe Acrobat Reader", category: "أدوات", description: "قراءة ملفات PDF والتعليق عليها.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.adobe.reader" },
      { name: "ChatGPT", category: "أدوات", description: "مساعد ذكي للكتابة والتعلّم والأفكار.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.openai.chatgpt" },
      { name: "زووم", category: "أدوات", description: "اجتماعات ومكالمات فيديو.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=us.zoom.videomeetings" },
      { name: "كانفا", category: "أدوات", description: "تصميم منشورات وعروض وصور بسهولة.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.canva.editor" },
      { name: "كاب كت", category: "أدوات", description: "تحرير الفيديو وإضافة المؤثرات.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.lemon.lvoverseas" },
      { name: "إنشوت", category: "أدوات", description: "تعديل الفيديو والصور للهاتف.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.camerasideas.instashot" },
      { name: "سنابسيد", category: "أدوات", description: "تحرير الصور وضبط الألوان والتفاصيل.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.niksoftware.snapseed" },
      { name: "لايت روم", category: "أدوات", description: "تحرير الصور والألوان باحترافية.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.adobe.lrmobile" },
      { name: "بيكس آرت", category: "أدوات", description: "تعديل الصور وتصميم الملصقات والكولاج.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.picsart.studio" },
      { name: "كين ماستر", category: "أدوات", description: "مونتاج فيديو بطبقات وأدوات تحرير.", version: "رسمي", icon_url: "https://play-lh.googleusercontent.com/", download_url: "https://play.google.com/store/apps/details?id=com.nexstreaming.app.kinemaster" }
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
