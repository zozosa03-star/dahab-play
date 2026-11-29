const root = document.querySelector("#apps");
document.querySelector("#year").textContent = new Date().getFullYear();
async function loadApps(){
  try {
    const response = await fetch("/api/apps");
    if(!response.ok) throw new Error("API unavailable");
    const {apps=[]} = await response.json();
    document.querySelector("#count").textContent = `${apps.length} تطبيق`;
    root.innerHTML = apps.length ? apps.map(app => `
      <article class="app">
        <div class="meta">${escapeHtml(app.category || "أخرى")}</div>
        <h3>${escapeHtml(app.name)}</h3>
        <p>${escapeHtml(app.description || "لا يوجد وصف بعد")}</p>
        <div class="meta">الإصدار: ${escapeHtml(app.version || "—")} · التنزيلات: ${Number(app.downloads)||0}</div>
      </article>`).join("") : '<article class="empty">ما في تطبيقات منشورة حالياً.</article>';
  } catch {
    document.querySelector("#count").textContent = "وضع المعاينة";
    root.innerHTML = '<article class="empty">واجهة المتجر جاهزة. اربط خدمة API لنشر التطبيقات الحقيقية.</article>';
  }
}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.querySelector("#search").addEventListener("input", e=>{
  const q=e.target.value.trim().toLowerCase();
  [...root.children].forEach(card=>card.hidden=q && !card.textContent.toLowerCase().includes(q));
});
document.querySelector("#login").addEventListener("click",()=>alert("تسجيل الدخول سيتم ربطه بمزوّد مصادقة موثوق قبل الإطلاق."));
loadApps();
