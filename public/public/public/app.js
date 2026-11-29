const root = document.querySelector("#apps");
const count = document.querySelector("#count");
const search = document.querySelector("#search");

document.querySelector("#year").textContent = new Date().getFullYear();

let allApps = [];

async function loadApps() {
  root.innerHTML = '<article class="empty">جارٍ تحميل التطبيقات...</article>';

  try {
    const response = await fetch("/api/apps");

    if (!response.ok) {
      throw new Error("تعذر الاتصال بالخادم");
    }

    const data = await response.json();
    allApps = Array.isArray(data.apps) ? data.apps : [];

    count.textContent = `${allApps.length} تطبيق`;
    renderApps(allApps);
  } catch (error) {
    count.textContent = "تعذر التحميل";
    root.innerHTML =
      '<article class="empty">تعذر تحميل التطبيقات حالياً. حاول مرة أخرى لاحقاً.</article>';
  }
}

function renderApps(apps) {
  if (!apps.length) {
    root.innerHTML =
      '<article class="empty">لا توجد تطبيقات منشورة حالياً.</article>';
    return;
  }

  root.innerHTML = apps.map(app => `
    <article class="app">
      <div class="meta">${escapeHtml(app.category || "أخرى")}</div>
      <h3>${escapeHtml(app.name || "تطبيق جديد")}</h3>
      <p>${escapeHtml(app.description || "لا يوجد وصف بعد")}</p>
      <div class="meta">
        الإصدار: ${escapeHtml(app.version || "—")}
        · التنزيلات: ${Number(app.downloads) || 0}
      </div>
    </article>
  `).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();

  const filtered = allApps.filter(app => {
    const content = [
      app.name,
      app.description,
      app.category
    ].join(" ").toLowerCase();

    return content.includes(query);
  });

  renderApps(filtered);
});

document.querySelector("#login").addEventListener("click", () => {
  alert("تسجيل الدخول سيتم تفعيله بعد ربط نظام الحسابات الآمن.");
});

loadApps();
