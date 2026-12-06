const $=s=>document.querySelector(s),esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const loginPanel=$("#login-panel"),tools=$("#owner-tools"),statusEl=$("#status");
async function api(url,options={}){const r=await fetch(url,{credentials:"same-origin",...options});let d={};try{d=await r.json()}catch{}if(!r.ok){let message=d.message||d.error||"تعذّر تنفيذ الطلب";if(d.upload_limit?.reset_at){const reset=new Date(String(d.upload_limit.reset_at).replace(" ","T")+"Z");if(Number.isFinite(reset.getTime()))message+=" موعد إعادة المحاولة: "+reset.toLocaleTimeString("ar");}throw Error(message)}return d}
function msg(s){statusEl.textContent=s}
async function checkSession(){
 let d;
 try { d=await api("/api/auth/session"); }
 catch(e) {
  if(!tools.hidden) msg("تعذر التحقق من الجلسة مؤقتاً؛ لم يتم تسجيل خروجك. "+e.message);
  else $("#login-status").textContent="تعذر الاتصال للتحقق من جلسة المالك. أعد المحاولة دون إدخال بياناتك مجدداً.";
  return;
 }
 if(d.user?.role!=="owner"){loginPanel.hidden=false;tools.hidden=true;return}
 loginPanel.hidden=true;tools.hidden=false;
 await loadOverview();await loadApps();await loadTrustedCatalog();await loadSavedLibrarySource();await loadAutomation();
}
$("#login-form").addEventListener("submit",async e=>{e.preventDefault();const form=e.currentTarget;const b=Object.fromEntries(new FormData(form));const submit=form.querySelector('button[type="submit"]');submit.disabled=true;$("#login-status").textContent="جارٍ التحقق...";try{const d=await api("/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)});if(d.user?.role!=="owner")throw Error("هذا الحساب ليس حساب مالك.");form.reset();$("#login-status").textContent="تم تسجيل الدخول؛ جارٍ فتح لوحة الإدارة...";await checkSession()}catch(err){$("#login-status").textContent=err.message}finally{submit.disabled=false}});
$("#logout").addEventListener("click",async()=>{try{await api("/api/auth/logout",{method:"POST"})}finally{location.reload()}});
async function loadOverview(){try{const d=await api("/api/owner/overview");const s=d.stats||{};const cards=[["كل التطبيقات",s.apps],["بانتظار المراجعة",s.pending_apps],["التحديثات المعلقة",s.pending_updates],["طلبات الإعلان",s.pending_ads],["الحسابات",s.users],["إجمالي الزيارات",s.total_visits],["زوار اليوم",s.today_visitors],["زوار آخر 7 أيام",s.week_visitors],["الزوار الفريدون",s.unique_visitors],["المتواجدون الآن",s.active_now]];$("#stats").innerHTML=cards.map(x=>'<div class="stat"><span>'+esc(x[0])+'</span><b>'+Number(x[1]||0).toLocaleString("ar")+'</b></div>').join("");if(s.tracking_ready===false)msg("إحصائيات الزوار غير متاحة حالياً؛ بقية لوحة الإدارة تعمل بشكل مستقل.");if(Array.isArray(d.warnings)&&d.warnings.length)msg("تنبيه قاعدة البيانات: "+d.warnings.join("، "))}catch(e){msg(e.message)}}
async function loadApps(){const box=$("#apps-list");box.textContent="جارٍ التحميل...";try{const d=await api("/api/owner/apps?status="+encodeURIComponent($("#app-filter").value));const a=d.apps||[];box.innerHTML=a.length?a.map(x=>'<article class="item"><strong>'+esc(x.name)+'</strong><p>'+esc(x.description)+'</p><div class="meta">القسم: '+esc(x.category)+' · الإصدار: '+esc(x.version)+' · الحزمة: '+esc(x.package_name)+'<br>معرّف المطوّر: '+esc(x.developer_uid)+' · التنزيلات: '+Number(x.downloads||0)+'<br>الحالة: '+esc(x.status)+' · '+esc(x.created_at)+'</div><div class="actions">'+(x.status==="pending_review"?'<button class="primary" data-kind="app-review" data-id="'+esc(x.id)+'" data-status="approved">موافقة ونشر</button><button class="danger" data-kind="app-review" data-id="'+esc(x.id)+'" data-status="rejected">رفض</button>':'')+(x.status==="approved"?'<button class="danger" data-kind="app-status" data-id="'+esc(x.id)+'" data-status="suspended">إيقاف النشر</button>':'')+(x.status==="suspended"?'<button class="primary" data-kind="app-status" data-id="'+esc(x.id)+'" data-status="approved">إعادة النشر</button>':'')+'</div></article>').join(""):"لا توجد تطبيقات بهذه الحالة."}catch(e){box.textContent=e.message}}
$("#app-filter").addEventListener("change",loadApps);

async function loadOwnerAppPointRewards(){
 const box=$("#app-point-rewards-list"),status=$("#app-point-rewards-status");
 box.textContent="جارٍ تحميل التطبيقات المنشورة...";
 status.textContent="";
 try{
  const d=await api("/api/owner/app-point-rewards"),apps=Array.isArray(d.apps)?d.apps:[];
  box.innerHTML=apps.length?apps.map(a=>'<form class="item app-point-reward-form" data-app-point-reward-form data-app-id="'+esc(a.app_id)+'"><strong>'+esc(a.name)+'</strong><div class="meta">'+esc(a.category||"")+' · الإصدار '+esc(a.version||"—")+'</div><label class="field">النقاط عند اكتمال التنزيل<input name="points" type="number" min="1" max="1000000" step="1" required value="'+(Number(a.points)>0?Number(a.points):"")+'" placeholder="أدخل عدد النقاط"></label><label class="field"><input name="enabled" type="checkbox" '+(Number(a.enabled)===1?"checked":"")+'> تفعيل مكافأة هذا التطبيق</label><button class="primary" type="submit">حفظ إعداد النقاط</button></form>').join(""):"لا توجد تطبيقات منشورة لتحديد مكافآت لها.";
 }catch(e){box.textContent="تعذر تحميل إعدادات النقاط: "+e.message;status.textContent="تحقق من اتصال لوحة المالك وتحديث قاعدة البيانات 0012."}
}
$("#refresh-app-point-rewards").addEventListener("click",loadOwnerAppPointRewards);
$("#app-point-rewards-list").addEventListener("submit",async e=>{
 const form=e.target.closest("[data-app-point-reward-form]");if(!form)return;
 e.preventDefault();
 const points=Number(form.elements.points.value),button=form.querySelector('button[type="submit"]');
 if(!Number.isSafeInteger(points)||points<1||points>1000000){msg("أدخل عدداً صحيحاً بين 1 و1,000,000 نقطة.");return}
 button.disabled=true;
 try{
  const d=await api("/api/owner/app-point-rewards",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({app_id:form.dataset.appId,points,enabled:form.elements.enabled.checked})});
  msg(d.message||"تم حفظ مكافأة التطبيق.");await loadOwnerAppPointRewards();
 }catch(err){msg(err.message);button.disabled=false}
});

const all=s=>Array.from(document.querySelectorAll(s));

let ownerLibraryCatalog=[];
async function loadOwnerLibraryCatalog(){
 const box=$("#library-catalog-list"),status=$("#library-source-status");box.textContent="جارٍ تحميل المكتبة...";
 try{
  const d=await api("/api/owner/library-catalog");ownerLibraryCatalog=d.apps||[];
  box.replaceChildren();
  if(!ownerLibraryCatalog.length){box.textContent="المكتبة لا تحتوي برامج قابلة للعرض.";return}
  ownerLibraryCatalog.forEach(app=>{
   const label=document.createElement("label");label.className="item";label.style.cssText="display:flex;gap:10px;align-items:flex-start";
   const check=document.createElement("input");check.type="checkbox";check.className="owner-library-check";check.value=app.package_name;check.checked=!!app.eligible;check.disabled=!app.eligible;
   const info=document.createElement("span");const title=document.createElement("strong");title.textContent=app.name;
   const meta=document.createElement("div");meta.className="meta";meta.textContent=(app.package_name||"")+" · "+(app.version||"—")+" · "+(app.eligible?"جاهز للتحقق والسحب":"ينقصه رابط أو بصمة أو حجم صالح");
   info.append(title,meta);label.append(check,info);box.append(label);
  });
  status.textContent="تم تحميل "+ownerLibraryCatalog.length+" برنامجاً. العناصر غير المكتملة مستبعدة.";
 }catch(e){box.textContent=e.message;status.textContent="تعذر تحميل المكتبة."}
}
$("#owner-library-source-form").addEventListener("submit",async e=>{
 e.preventDefault();const b=$("#save-library-source");b.disabled=true;
 try{const d=await api("/api/owner/library-source",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({source_url:e.currentTarget.elements.source_url.value.trim()})});$("#library-source-status").textContent=d.message||"تم الحفظ.";await loadOwnerLibraryCatalog()}
 catch(err){$("#library-source-status").textContent=err.message}
 finally{b.disabled=false}
});
$("#load-library-catalog").addEventListener("click",loadOwnerLibraryCatalog);
$("#select-all-library").addEventListener("click",()=>document.querySelectorAll(".owner-library-check:not(:disabled)").forEach(x=>x.checked=true));
$("#import-library-selected").addEventListener("click",async()=>{
 const selected=Array.from(document.querySelectorAll(".owner-library-check:checked")).map(x=>x.value);
 if(!selected.length){$("#library-source-status").textContent="حدد برنامجاً واحداً على الأقل.";return}
 const b=$("#import-library-selected");b.disabled=true;let ok=0,failed=0;
 try{for(let n=0;n<selected.length;n++){
  $("#library-source-status").textContent="سحب "+(n+1)+" من "+selected.length+": "+selected[n];
  try{await api("/api/owner/library-import",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({package_name:selected[n]})});ok++}
  catch(err){failed++;if(/10 تطبيقات|429|الحد/.test(err.message))break}
 }
 $("#library-source-status").textContent="انتهت العملية: تم سحب "+ok+"، وتعذّر "+failed+". الحد الإجمالي 10 تطبيقات لكل 10 دقائق ويشمل الرفع والاستيراد.";
 await loadOverview();await loadApps();
 }finally{b.disabled=false}
});
async function loadSavedLibrarySource(){try{const d=await api("/api/owner/library-source");if(d.source_url)$("#owner-library-source-form").elements.source_url.value=d.source_url}catch{}}

let trusted2113Catalog=[];
let imported2113Count=0;
let trustedCatalogLoadPromise=null;
async function loadTrustedCatalog(){
 if(trustedCatalogLoadPromise)return trustedCatalogLoadPromise;
 const button=$("#load-2113-catalog"),box=$("#2113-catalog-list"),status=$("#2113-catalog-status");
 trustedCatalogLoadPromise=(async()=>{
  button.disabled=true;status.textContent="جارٍ الاتصال بمصدر التطبيقات الموثوقة...";
  box.textContent="جارٍ تحميل القائمة وفحص شروط الترخيص والمتتبعات...";
  let timeoutId;
  try{
   const d=await Promise.race([
    api("/api/owner/apps/2113-catalog"),
    new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error("تأخر مصدر التطبيقات أكثر من 20 ثانية. اضغط تحميل القائمة لإعادة المحاولة.")),20000)})
   ]);
   trusted2113Catalog=Array.isArray(d.apps)?d.apps:[];
   imported2113Count=Number(d.imported_count||0);
   box.innerHTML=trusted2113Catalog.length?trusted2113Catalog.map(a=>'<label class="item" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" class="trusted-2113-check" value="'+esc(a.package_name)+'" checked><span><strong>'+esc(a.name)+'</strong><div class="meta">الإصدار '+esc(a.version)+' · '+esc(a.license)+' · '+esc(a.category)+'<br>المصدر: '+esc(a.source)+' · التوقيع المسجل: '+esc(a.signed_by)+' · '+(a.size/1048576).toFixed(1)+' MB<br><code>'+esc(a.package_name)+'</code></div></span></label>').join(""):"لا توجد تطبيقات تستوفي شروط النشر التلقائي.";
   const remaining=Math.max(0,150-imported2113Count);
   status.textContent="تم تحميل "+trusted2113Catalog.length+" تطبيقاً مؤهلاً. المستورد سابقاً: "+imported2113Count+" من 150، والمتبقي "+remaining+".";
   $("#select-all-2113").disabled=!trusted2113Catalog.length||!remaining;
   $("#bulk-import-2113").disabled=!trusted2113Catalog.length||!remaining;
  }catch(e){
   trusted2113Catalog=[];box.textContent=e.message;
   status.textContent="تعذّر تحميل القائمة: "+e.message;
   $("#select-all-2113").disabled=true;$("#bulk-import-2113").disabled=true;
  }finally{
   if(timeoutId)clearTimeout(timeoutId);
   button.disabled=false;trustedCatalogLoadPromise=null;
  }
 })();
 return trustedCatalogLoadPromise;
}
$("#load-2113-catalog").addEventListener("click",loadTrustedCatalog);
$("#select-all-2113").addEventListener("click",async()=>{
 if(!all(".trusted-2113-check").length)await loadTrustedCatalog();
 all(".trusted-2113-check").forEach(x=>x.checked=true);
});
$("#bulk-import-2113").addEventListener("click",async()=>{
 if(!all(".trusted-2113-check").length)await loadTrustedCatalog();
 const selected=all(".trusted-2113-check").filter(x=>x.checked).map(x=>x.value);
 const remaining=Math.max(0,150-imported2113Count);
 const batch=selected.slice(0,remaining);
 if(!batch.length){$("#2113-catalog-status").textContent=remaining?"حدد تطبيقاً واحداً على الأقل للسحب.":"اكتمل هدف استيراد 150 تطبيقاً.";return}
 const button=$("#bulk-import-2113");button.disabled=true;
 let ok=0,skipped=0,failed=0;const report=[];
 try{
  for(let i=0;i<batch.length;i++){
   const pkg=batch[i];
   $("#2113-catalog-status").textContent="سحب ونشر "+(i+1)+" من "+batch.length+" — "+pkg;
   try{
    const d=await api("/api/owner/apps/import-2113",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({package_name:pkg})});
    ok++;report.push("✓ "+(d.app?.name||pkg));
   }catch(e){
    if(/موجود مسبقاً|already exists/i.test(e.message)){skipped++;report.push("موجود: "+pkg)}
    else{failed++;report.push("تعذّر: "+pkg+" ("+e.message+")")}
   }
   $("#2113-catalog-status").textContent="تم "+(i+1)+"/"+batch.length+" — نجح "+ok+"، موجود مسبقاً "+skipped+"، تعذّر "+failed;
  }
  imported2113Count+=ok;
  $("#2113-catalog-status").textContent="انتهت الدفعة: نجح "+ok+"، موجود مسبقاً "+skipped+"، تعذّر "+failed+". الإجمالي المستورد "+imported2113Count+" من 150. "+report.join(" | ");
  $("#app-filter").value="approved";await loadOverview();await loadApps();
  if(imported2113Count>=150)button.disabled=true;
 }finally{if(imported2113Count<150)button.disabled=false}
});
$("#owner-import-2113").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=$("#owner-import-2113-submit");const packageName=f.elements.package_name.value.trim();if(!packageName)return;b.disabled=true;msg("جارٍ سحب APK من 2113 والتحقق من SHA-256 ثم حفظه بالسحابة...");try{const d=await api("/api/owner/apps/import-2113",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({package_name:packageName})});msg(d.message||"تم الاستيراد.");f.reset();$("#app-filter").value="approved";await loadOverview();await loadApps()}catch(err){msg(err.message)}finally{b.disabled=false}});
$("#owner-upload").addEventListener("submit",async e=>{e.preventDefault();const b=$("#owner-upload-submit");b.disabled=true;msg("جارٍ رفع ملف APK إلى التخزين السحابي...");try{const d=await api("/api/owner/apps",{method:"POST",body:new FormData(e.currentTarget)});msg((d.message||"تم الرفع.")+(d.upload_limit?" · استخدمت "+d.upload_limit.used+" من 10، وتُفتح الدفعة التالية عند "+new Date(String(d.upload_limit.reset_at).replace(" ","T")+"Z").toLocaleTimeString("ar")+".":""));e.currentTarget.reset();await loadOverview();await loadApps()}catch(err){msg(err.message)}finally{b.disabled=false}});
async function loadOwnerUpdateTargets(){try{const d=await api("/api/owner/apps?status=approved");const s=$("#owner-update-app");s.replaceChildren();(d.apps||[]).forEach(a=>{const o=document.createElement("option");o.value=a.id;o.textContent=a.name+" — "+(a.version||"؟");s.append(o)});$("#owner-update-submit").disabled=!s.options.length}catch(e){msg(e.message)}}
$("#owner-update-form").addEventListener("submit",async e=>{e.preventDefault();const f=e.currentTarget,b=$("#owner-update-submit"),file=f.elements.apk.files[0];if(!file||file.size>100*1024*1024){msg("اختر APK لا يتجاوز 100 ميغابايت.");return}if(!f.elements.app_id.value){msg("لا يوجد تطبيق منشور لتحديثه.");return}b.disabled=true;msg("جارٍ رفع التحديث...");try{const d=await api("/api/owner/apps/"+encodeURIComponent(f.elements.app_id.value)+"/updates",{method:"POST",body:new FormData(f)});msg(d.message||"تم إرسال التحديث للمراجعة.");f.reset();await loadUpdates();await loadOverview()}catch(err){msg(err.message)}finally{b.disabled=false}});
async function loadUpdates(){const box=$("#updates-list");box.textContent="جارٍ التحميل...";try{const d=await api("/api/owner/updates?status=pending_review");const a=d.updates||[];box.innerHTML=a.length?a.map(x=>'<article class="item"><strong>'+esc(x.app_name)+'</strong><div class="meta">الإصدار الحالي: '+esc(x.current_version)+' · الإصدار الجديد: '+esc(x.version)+'<br>معرّف المطوّر: '+esc(x.developer_uid)+' · '+esc(x.created_at)+'</div><div class="actions"><button class="primary" data-kind="update-review" data-id="'+esc(x.id)+'" data-status="approved">اعتماد التحديث</button><button class="danger" data-kind="update-review" data-id="'+esc(x.id)+'" data-status="rejected">رفض</button></div></article>').join(""):"لا توجد تحديثات بانتظار المراجعة."}catch(e){box.textContent=e.message}}
$("#refresh-updates").addEventListener("click",loadUpdates);
async function loadAds(){
 const box=$("#ads-list");box.textContent="جارٍ التحميل...";
 try{
  const d=await api("/api/owner/ads?status=all"),a=d.inquiries||[];
  box.innerHTML=a.length?a.map(x=>{
   const meta='<div class="meta">النوع: '+esc(({image:"صورة",video:"فيديو",banner_file:"بنر ملف",banner_code:"بنر كود"}[x.ad_type]||"غير محدد"))+'<br>المعلن: '+esc(x.advertiser)+' · التواصل: '+esc(x.contact)+'<br>الرابط: '+esc(x.target_url||"غير محدد")+' · '+esc(x.created_at)+(x.file_name?'<br>الملف: '+esc(x.file_name)+' · '+Math.ceil(Number(x.file_size||0)/1024)+' KB':'')+'</div>';
   const file=x.file_name?'<p><a href="/api/owner/ads/'+encodeURIComponent(x.id)+'/file" target="_blank" rel="noopener">معاينة الملف المرفوع</a></p>':'';
   const code=x.html_code?'<details><summary>عرض كود البنر (للمراجعة)</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;direction:ltr;text-align:left">'+esc(x.html_code)+'</pre></details>':'';
   let actions='';
   if(x.status==="pending")actions='<div class="actions"><button class="primary" data-kind="ad-quote" data-id="'+esc(x.id)+'">تحديد السعر والمدة والموافقة</button><button class="danger" data-kind="ad-review" data-id="'+esc(x.id)+'" data-status="rejected">رفض الطلب</button></div>';
   else if(x.status==="approved"&&x.payment_status==="pending_verification")actions='<p>السعر: '+Number(x.quoted_amount_minor||0).toLocaleString("ar")+' '+esc(x.currency)+' · المدة: '+Number(x.duration_days||0)+' يوم · الموضع: '+esc(x.placement)+'<br>كود الدفع: '+esc(x.payment_reference||"غير مقدم")+'</p><div class="actions"><button class="primary" data-kind="ad-payment" data-id="'+esc(x.id)+'" data-status="verified">تأكيد الدفع</button><button class="danger" data-kind="ad-payment" data-id="'+esc(x.id)+'" data-status="rejected">رفض إثبات الدفع</button></div>';
   else if(x.status==="approved"&&x.payment_status==="verified"&&!x.published_ad_id)actions='<p>تم تأكيد الدفع. جاهز للنشر بعد مراجعة المادة.</p><button class="primary" data-kind="ad-publish" data-id="'+esc(x.id)+'">نشر الإعلان الآن</button>';
   else if(x.published_ad_id)actions='<p class="meta">'+(x.published_ad_enabled?"منشور":"موقوف")+' · معرّف الإعلان: '+esc(x.published_ad_id)+'</p><button class="primary" data-kind="ad-status" data-id="'+esc(x.id)+'" data-enabled="'+(x.published_ad_enabled?0:1)+'">'+(x.published_ad_enabled?"إيقاف الإعلان":"إعادة نشر الإعلان")+"</button>";
   else actions='<p class="meta">الحالة: '+esc(x.status)+' · الدفع: '+esc(x.payment_status||"—")+'</p>';
   return '<article class="item"><strong>'+esc(x.title)+'</strong><p>'+esc(x.description)+'</p>'+meta+file+code+actions+'</article>';
  }).join(""):"لا توجد طلبات إعلانية.";
 }catch(e){box.textContent=e.message}
}
async function loadUsers(){const box=$("#users-list");box.textContent="جارٍ التحميل...";try{const d=await api("/api/owner/users");const a=d.users||[];box.innerHTML=a.length?a.map(x=>'<article class="item"><strong>'+esc(x.display_name||"بدون اسم")+'</strong><div class="meta">'+esc(x.email||"لا يوجد بريد")+' · الدور: '+esc(x.role)+' · الحالة: '+esc(x.status)+'<br>UID: '+esc(x.uid)+'</div><div class="actions">'+(x.role!=="owner"?(x.status==="active"?'<button class="danger" data-kind="user-status" data-id="'+esc(x.uid)+'" data-status="suspended">إيقاف الحساب</button>':'<button class="primary" data-kind="user-status" data-id="'+esc(x.uid)+'" data-status="active">تفعيل الحساب</button>'):"حساب مالك")+'</div></article>').join(""):"لا يوجد مستخدمون."}catch(e){box.textContent=e.message}}

async function loadDevelopers(){
 const requestsBox=$("#developer-requests-list"),paymentsBox=$("#developer-payments-list");
 requestsBox.textContent="جارٍ تحميل طلبات المطورين...";paymentsBox.textContent="جارٍ تحميل الدفعات...";
 const results=await Promise.allSettled([api("/api/owner/developer-requests"),api("/api/owner/developer-payments")]);
 const render=(box,rows,type)=>{
  box.replaceChildren();
  if(!rows.length){box.textContent=type==="request"?"لا توجد طلبات مطورين.":"لا توجد طلبات دفع.";return}
  rows.forEach(x=>{
   const item=document.createElement("article");item.className="item";
   const title=document.createElement("strong");title.textContent=x.display_name||"مطور بدون اسم";item.append(title);
   const meta=document.createElement("div");meta.className="meta";
   meta.textContent=(x.email||"لا يوجد بريد")+" · "+(type==="request"?x.created_at:x.submitted_at)+" · الحالة: "+x.status+(type==="payment"?" · المبلغ: $"+Number(x.amount_usd||15).toFixed(2)+" · رقم العملية: "+(x.transaction_code||"غير متوفر"):" · UID: "+x.uid);
   item.append(meta);
   if(x.note){const note=document.createElement("p");note.textContent=x.note;item.append(note)}
   if(x.review_note){const note=document.createElement("p");note.className="note";note.textContent="ملاحظة المراجعة: "+x.review_note;item.append(note)}
   if(x.status==="pending"){
    if(type==="payment"){const note=document.createElement("p");note.className="note";note.textContent="تحقق يدوياً من وصول الدفعة قبل التأكيد.";item.append(note)}
    const actions=document.createElement("div");actions.className="actions";
    for(const [status,label] of [["approved",type==="request"?"قبول وتفعيل صفة المطور":"تأكيد الدفع وتفعيل مدى الحياة"],["rejected",type==="request"?"رفض الطلب":"رفض إثبات الدفع"]]){
     const button=document.createElement("button");button.className=status==="approved"?"primary":"danger";button.textContent=label;
     button.dataset.kind=type==="request"?"developer-request-review":"developer-payment-review";button.dataset.id=x.id;button.dataset.status=status;actions.append(button);
    }
    item.append(actions);
   }
   box.append(item);
  });
 };
 if(results[0].status==="fulfilled")render(requestsBox,results[0].value.requests||[],"request");else requestsBox.textContent=results[0].reason?.message||"تعذر تحميل طلبات المطورين.";
 if(results[1].status==="fulfilled")render(paymentsBox,results[1].value.requests||[],"payment");else paymentsBox.textContent=results[1].reason?.message||"تعذر تحميل طلبات الدفع.";
}
$("#refresh-developers").addEventListener("click",loadDevelopers);
async function loadSecurity(){
 const sessionsBox=$("#security-sessions"),eventsBox=$("#security-events");
 sessionsBox.textContent="جارٍ تحميل الجلسات...";eventsBox.textContent="جارٍ تحميل السجل...";
 try{
  const d=await api("/api/owner/security");
  const sessions=d.sessions||[],events=d.events||[];
  sessionsBox.innerHTML=sessions.length?sessions.map(s=>'<article class="item"><strong>'+(s.is_current?'هذا الجهاز — الجلسة الحالية':'جلسة أخرى')+'</strong><div class="meta">بدأت: '+esc(s.created_at)+'<br>تنتهي: '+esc(s.expires_at)+'</div>'+(s.is_current?'':'<div class="actions"><button class="danger" data-session-revoke="'+esc(s.id)+'">إنهاء هذه الجلسة</button></div>')+'</article>').join(""):"لا توجد جلسات نشطة.";
  eventsBox.innerHTML=events.length?events.map(x=>'<article class="item"><strong>'+esc(x.action)+'</strong><div class="meta">المنفّذ: '+esc(x.display_name||"حساب غير متاح")+' · الهدف: '+esc(x.target_type||"—")+'<br>'+esc(x.created_at)+'</div></article>').join(""):"لا توجد عمليات مسجلة بعد.";
 }catch(e){sessionsBox.textContent=e.message;eventsBox.textContent="تعذر تحميل سجل النشاط."}
}
$("#refresh-security").addEventListener("click",loadSecurity);
$("#revoke-other-sessions").addEventListener("click",async()=>{
 if(!confirm("إنهاء كل جلسات الدخول الأخرى والإبقاء على هذا الجهاز؟"))return;
 const b=$("#revoke-other-sessions");b.disabled=true;
 try{const d=await api("/api/owner/security/sessions/revoke-others",{method:"POST"});msg(d.message);await loadSecurity()}
 catch(e){msg(e.message)}finally{b.disabled=false}
});
$("#security-sessions").addEventListener("click",async e=>{
 const b=e.target.closest("[data-session-revoke]");if(!b)return;
 if(!confirm("إنهاء جلسة الدخول المحددة؟"))return;
 b.disabled=true;
 try{const d=await api("/api/owner/security/sessions/"+encodeURIComponent(b.dataset.sessionRevoke)+"/revoke",{method:"POST"});msg(d.message);await loadSecurity()}
 catch(err){msg(err.message);b.disabled=false}
});
async function loadMessages(){const box=$("#messages-list");box.textContent="جارٍ التحميل...";try{const d=await api("/api/owner/messages?status=all");const a=d.messages||[];box.innerHTML=a.length?a.map(x=>'<article class="item"><strong>'+esc(x.subject)+'</strong><div class="meta">من: '+esc(x.sender_name)+' · '+esc(x.sender_email)+' · النوع: '+esc(x.kind)+'<br>الحالة: '+esc(x.status)+' · '+esc(x.created_at)+'</div><p>'+esc(x.message)+'</p>'+(x.reply_text?'<div class="note"><strong>رد الإدارة:</strong><p>'+esc(x.reply_text)+'</p></div>':'')+(x.status!=="closed"?'<form class="reply-form" data-message-id="'+esc(x.id)+'"><label class="field">الرد<textarea name="reply" required minlength="2" maxlength="3000" rows="3"></textarea></label><button class="primary" type="submit">إرسال الرد</button></form>':'')+'</article>').join(""):"لا توجد رسائل حالياً."}catch(e){box.textContent=e.message}}
$("#refresh-messages").addEventListener("click",loadMessages);
$("#messages-list").addEventListener("submit",async e=>{const f=e.target.closest("form.reply-form");if(!f)return;e.preventDefault();const b=f.querySelector("button");b.disabled=true;try{const d=await api("/api/owner/messages/"+encodeURIComponent(f.dataset.messageId)+"/reply",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({reply:f.elements.reply.value})});msg(d.message||"تم إرسال الرد.");await loadMessages()}catch(err){msg(err.message);b.disabled=false}});
function renderAutomationMetrics(m,prefix){const values={runs:m?.total_runs||0,imported:m?.imported_total||0,skipped:m?.skipped_total||0,failed:m?.failed_total||0};const ids=prefix==="history"?["history-total-runs","history-total-imported","history-total-skipped","history-total-failed"]:["automation-total-runs","automation-total-imported","automation-total-skipped","automation-total-failed"];Object.values(values).forEach((v,i)=>{const el=$("#"+ids[i]);if(el)el.textContent=Number(v).toLocaleString("ar")})}
function automationRunMarkup(items){return items.length?items.map(x=>'<article class="item"><strong>'+esc(x.status)+'</strong><div class="meta">'+esc(x.created_at)+'<br>نُشر '+Number(x.imported||0)+' · موجود مسبقاً '+Number(x.skipped||0)+' · تعذّر '+Number(x.failed||0)+'</div><p>'+esc(x.summary)+'</p></article>').join(""):"لا توجد عمليات سحب مسجلة حتى الآن."}
async function loadAutomationRuns(){const box=$("#automation-runs-full");if(!box)return;box.textContent="جارٍ تحميل السجل...";try{const d=await api("/api/owner/automation?history=1");renderAutomationMetrics(d.metrics,"history");box.innerHTML=automationRunMarkup(d.runs||[])}catch(e){box.textContent="تعذر تحميل سجل العمليات: "+e.message}}
async function loadAutomation(){
 const state=$("#automation-state"),last=$("#automation-last"),runs=$("#automation-runs"),toggle=$("#automation-toggle");
 try{
  const d=await api("/api/owner/automation");
  const s=d.settings||{},enabled=Number(s.enabled)===1;
  state.textContent=enabled?"السحب التلقائي مفعّل":"السحب التلقائي متوقف";
  toggle.textContent=enabled?"إيقاف السحب التلقائي":"تشغيل السحب التلقائي";
  toggle.dataset.enabled=enabled?"0":"1";
  last.textContent=(s.last_run_at?"آخر تشغيل: "+s.last_run_at+" · الحالة: "+(s.last_status||"—")+" · "+(s.last_summary||""):"لم تُنفّذ أي عملية تلقائية بعد.");
  renderAutomationMetrics(d.metrics,"automation");
  runs.innerHTML=automationRunMarkup(d.runs||[]);
 }catch(e){state.textContent=e.message;runs.textContent="تعذر تحميل السجل."}
}
$("#refresh-automation").addEventListener("click",loadAutomation);
$("#refresh-automation-runs").addEventListener("click",loadAutomationRuns);
$("#open-automation-runs").addEventListener("click",()=>document.querySelector('.tabs [data-tab="automation-runs"]')?.click());
$("#automation-toggle").addEventListener("click",async e=>{
 const b=e.currentTarget;b.disabled=true;
 try{const d=await api("/api/owner/automation",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"toggle",enabled:b.dataset.enabled==="1"})});msg(d.message);await loadAutomation()}
 catch(err){msg(err.message)}finally{b.disabled=false}
});
$("#automation-run").addEventListener("click",async e=>{
 const b=e.currentTarget;b.disabled=true;msg("جارٍ تنفيذ دفعة الاستيراد والتحقق...");
 try{const d=await api("/api/owner/automation",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"run"})});msg(d.summary||d.message||"انتهت العملية.");await loadAutomation();await loadOverview();await loadApps()}
 catch(err){msg(err.message);await loadAutomation()}finally{b.disabled=false}
});
document.querySelector(".tabs").addEventListener("click",async e=>{const b=e.target.closest("[data-tab]");if(!b)return;document.querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".view").forEach(x=>x.hidden=x.id!=="view-"+b.dataset.tab);if(b.dataset.tab==="updates")await loadUpdates();if(b.dataset.tab==="ads")await loadAds();if(b.dataset.tab==="my-ads")await loadMyAds();if(b.dataset.tab==="users")await loadUsers();if(b.dataset.tab==="developers")await loadDevelopers();if(b.dataset.tab==="messages")await loadMessages();if(b.dataset.tab==="security")await loadSecurity();if(b.dataset.tab==="cloud")await loadCloudConfig();if(b.dataset.tab==="sql-console")await loadSqlConsoleHistory();if(b.dataset.tab==="automation")await loadAutomation();if(b.dataset.tab==="automation-runs")await loadAutomationRuns();if(b.dataset.tab==="apps")await loadApps();if(b.dataset.tab==="app-points")await loadOwnerAppPointRewards();if(b.dataset.tab==="upload")await loadOwnerUpdateTargets()});
tools.addEventListener("click",async e=>{
 const b=e.target.closest("button[data-kind]");if(!b)return;b.disabled=true;msg("جارٍ تنفيذ العملية...");
 try{
  const kind=b.dataset.kind,id=b.dataset.id;let path,payload={status:b.dataset.status};
  if(kind==="ad-quote"){
   const placements=[
    {key:"home_banner",label:"بانر الرئيسية",price:50000},
    {key:"featured",label:"إعلان مميز داخل الأقسام",price:100000},
    {key:"home_slider",label:"إعلان بارز في السلايدر",price:150000},
    {key:"video",label:"إعلان فيديو",price:150000},
    {key:"gif",label:"إعلان GIF",price:100000},
    {key:"ticker",label:"الشريط النصي",price:50000},
    {key:"bottom_banner",label:"البانر السفلي",price:50000}
   ];
   const menu=placements.map((p,i)=>(i+1)+". "+p.label+" — "+p.price.toLocaleString("ar")+" ل.س / 7 أيام").join("\n");
   const choice=prompt("اختر موضع الإعلان ورقمه:\n"+menu,"1");if(choice===null)return;
   const selected=placements[Number(choice)-1];if(!selected){msg("اختيار موضع الإعلان غير صحيح.");return;}
   const amount=prompt("السعر المقترح: "+selected.price.toLocaleString("ar")+" ل.س. يمكنك تعديله إذا لزم.",String(selected.price));if(amount===null)return;
   const days=prompt("مدة الإعلان بالأيام (1 إلى 365)؟","7");if(days===null)return;
   path="/api/owner/ads/"+id+"/review";payload={status:"approved",amount_minor:Number(amount),duration_days:Number(days),placement:selected.key};
  }else if(kind==="ad-payment")path="/api/owner/ads/"+id+"/payment";
  else if(kind==="ad-publish"){path="/api/owner/ads/"+id+"/publish";payload={};}
  else if(kind==="ad-status"){path="/api/owner/ads/"+id+"/status";payload={enabled:b.dataset.enabled==="1"};}
  else if(kind==="developer-request-review")path="/api/owner/developer-requests/"+id+"/review";
  else if(kind==="developer-payment-review")path="/api/owner/developer-payments/"+id+"/review";
  else path=kind==="app-review"?"/api/owner/apps/"+id+"/review":kind==="app-status"?"/api/owner/apps/"+id+"/status":kind==="update-review"?"/api/owner/updates/"+id+"/review":kind==="ad-review"?"/api/owner/ads/"+id+"/review":"/api/owner/users/"+id+"/status";
  const d=await api(path,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
  msg(d.message||"تم.");await loadOverview();
  if(kind==="app-review"||kind==="app-status")await loadApps();
  if(kind==="update-review")await loadUpdates();
  if(kind.startsWith("ad-"))await loadAds();
  if(kind==="user-status")await loadUsers();
  if(kind.startsWith("developer-"))await loadDevelopers();
 }catch(err){msg(err.message)}finally{b.disabled=false}
});

let ownerAdsOrder=[];
let ownerAdsOrderDirty=false;
function renderMyAds(){
 const box=$("#my-ads-list"),now=Date.now();
 const status=x=>{const end=x.ends_at?Date.parse(String(x.ends_at).replace(" ","T")+"Z"):0,start=x.starts_at?Date.parse(String(x.starts_at).replace(" ","T")+"Z"):0;if(end&&end<=now)return "منتهٍ";if(!x.enabled)return "متوقف مؤقتاً";if(start&&start>now)return "مجدول";return "نشط"};
 box.innerHTML=ownerAdsOrder.length?ownerAdsOrder.map((x,i)=>'<article class="item"><strong>'+(i+1)+'. '+esc(x.title)+'</strong><div class="meta">'+status(x)+' · '+esc(x.placement||"")+' · '+esc(x.created_at||"")+'</div><div class="meta">البداية: '+esc(x.starts_at||"فوراً")+' · النهاية: '+esc(x.ends_at||"مفتوح")+'</div><div class="actions"><button data-my-ad-move="up" data-index="'+i+'" '+(i===0?'disabled':'')+' aria-label="تحريك الإعلان للأعلى">↑ للأعلى</button><button data-my-ad-move="down" data-index="'+i+'" '+(i===ownerAdsOrder.length-1?'disabled':'')+' aria-label="تحريك الإعلان للأسفل">↓ للأسفل</button><button data-my-ad-edit="'+esc(x.id)+'">تعديل</button><button data-my-ad-toggle="'+esc(x.id)+'" data-enabled="'+(x.enabled?0:1)+'">'+(x.enabled?'إيقاف مؤقت':'إعادة تشغيل')+'</button><button class="danger" data-my-ad-delete="'+esc(x.id)+'">حذف</button></div></article>').join(""):"لا توجد إعلانات بعد. أنشئ أول إعلان من الزر أعلاه.";
 const save=$("#save-ad-order");if(save){save.disabled=!ownerAdsOrderDirty||!ownerAdsOrder.length;save.textContent=ownerAdsOrderDirty?"حفظ ترتيب الإعلانات":"الترتيب محفوظ"}
}
async function loadMyAds(){const box=$("#my-ads-list");box.textContent="جارٍ التحميل...";try{const d=await api("/api/owner/ads/manage");ownerAdsOrder=d.ads||[];ownerAdsOrderDirty=false;renderMyAds()}catch(e){box.textContent=e.message}}
$("#save-ad-order").addEventListener("click",async e=>{const b=e.currentTarget;b.disabled=true;try{const d=await api("/api/owner/ads/manage/reorder",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({ids:ownerAdsOrder.map(x=>x.id)})});ownerAdsOrderDirty=false;msg(d.message||"تم حفظ ترتيب الإعلانات.");await loadMyAds()}catch(err){msg(err.message);b.disabled=false}});

$("#new-owner-ad").addEventListener("click",()=>{const f=$("#owner-ad-form");f.reset();f.elements.id.value="";f.hidden=false;$("#owner-ad-preview").hidden=true});
$("#cancel-owner-ad").addEventListener("click",()=>{$("#owner-ad-form").hidden=true;$("#owner-ad-preview").hidden=true});
let ownerAdPreviewUrl=null;
$("#preview-owner-ad").addEventListener("click",()=>{const f=$("#owner-ad-form"),box=$("#owner-ad-preview");box.replaceChildren();if(ownerAdPreviewUrl){URL.revokeObjectURL(ownerAdPreviewUrl);ownerAdPreviewUrl=null}const type=f.elements.content_type.value,file=f.elements.creative.files[0];const source=file?(ownerAdPreviewUrl=URL.createObjectURL(file)):f.elements.asset_url.value;if(type==="html"){const frame=document.createElement("iframe");frame.setAttribute("sandbox","");frame.setAttribute("referrerpolicy","no-referrer");frame.style.cssText="width:100%;min-height:300px;border:0;border-radius:12px;background:#fff";frame.srcdoc=f.elements.text_content.value;box.append(frame)}else if(type==="image"||type==="gif"){if(source){const img=document.createElement("img");img.src=source;img.alt=f.elements.title.value;img.style.maxWidth="100%";img.style.maxHeight="260px";img.style.objectFit="contain";box.append(img)}}else if(type==="video"){if(source){const video=document.createElement("video");video.src=source;video.controls=true;video.muted=true;video.playsInline=true;video.style.maxWidth="100%";box.append(video)}}else{const p=document.createElement("p");p.textContent=f.elements.text_content.value;box.append(p)}box.hidden=false});
$("#owner-ad-form").addEventListener("submit",async e=>{
 e.preventDefault();const f=e.currentTarget,b=f.querySelector('button[type="submit"]');b.disabled=true;
 try{
  const payload=new FormData();
  payload.set("id",f.elements.id.value||"");payload.set("title",f.elements.title.value);
  payload.set("content_type",f.elements.content_type.value);payload.set("text_content",f.elements.text_content.value);
  payload.set("html_code",f.elements.content_type.value==="html"?f.elements.text_content.value:"");
  payload.set("asset_url",f.elements.asset_url.value);payload.set("target_url",f.elements.target_url.value);
  payload.set("placement",f.elements.placement.value);payload.set("duration_days",f.elements.duration_days.value);
  const asIso=value=>value?new Date(value).toISOString():"";
  payload.set("starts_at",asIso(f.elements.starts_at.value));payload.set("ends_at",asIso(f.elements.ends_at.value));
  payload.set("enabled",String(f.elements.enabled.checked));
  if(f.elements.creative.files[0])payload.set("creative",f.elements.creative.files[0]);
  const d=await api("/api/owner/ads/manage",{method:"POST",body:payload});
  msg(d.message||"تم حفظ الإعلان.");f.hidden=true;$("#owner-ad-preview").hidden=true;await loadMyAds();await loadOverview();
 }catch(err){msg(err.message)}finally{b.disabled=false}
});
$("#my-ads-list").addEventListener("click",async e=>{
 const move=e.target.closest("[data-my-ad-move]"),edit=e.target.closest("[data-my-ad-edit]"),del=e.target.closest("[data-my-ad-delete]"),toggle=e.target.closest("[data-my-ad-toggle]");
 try{
  if(move){const index=Number(move.dataset.index),next=index+(move.dataset.myAdMove==="up"?-1:1);if(!Number.isInteger(index)||next<0||next>=ownerAdsOrder.length)return;[ownerAdsOrder[index],ownerAdsOrder[next]]=[ownerAdsOrder[next],ownerAdsOrder[index]];ownerAdsOrderDirty=true;renderMyAds();return;}
  if(edit){
   const d=await api("/api/owner/ads/manage"),a=(d.ads||[]).find(x=>x.id===edit.dataset.myAdEdit);if(!a)return;
   const f=$("#owner-ad-form");f.hidden=false;f.elements.id.value=a.id;f.elements.title.value=a.title;
   f.elements.content_type.value=a.content_type||"html";f.elements.text_content.value=a.content_type==="html"?a.html_code||"":a.text_content||"";
   f.elements.asset_url.value=a.image_url||"";f.elements.target_url.value=a.target_url||"";
   f.elements.placement.value=a.placement||"home_banner";
   const toLocal=value=>{if(!value)return "";const d=new Date(value.replace(" ","T")+"Z");if(!Number.isFinite(d.getTime()))return "";const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())};
   f.elements.starts_at.value=toLocal(a.starts_at);f.elements.ends_at.value=toLocal(a.ends_at);
   f.elements.duration_days.value=a.starts_at&&a.ends_at?Math.max(1,Math.ceil((Date.parse(a.ends_at)-Date.parse(a.starts_at))/86400000)):7;
   f.elements.creative.value="";f.elements.enabled.checked=!!a.enabled;$("#owner-ad-preview").hidden=true;return;
  }
  if(del){if(!confirm("حذف الإعلان نهائياً؟"))return;await api("/api/owner/ads/manage/"+del.dataset.myAdDelete,{method:"DELETE"});ownerAdsOrder=ownerAdsOrder.filter(x=>x.id!==del.dataset.myAdDelete);ownerAdsOrderDirty=true;renderMyAds()}
  if(toggle){
   const d=await api("/api/owner/ads/manage"),a=(d.ads||[]).find(x=>x.id===toggle.dataset.myAdToggle);if(!a)return;
   const duration=a.starts_at&&a.ends_at?Math.max(1,Math.ceil((Date.parse(a.ends_at)-Date.parse(a.starts_at))/86400000)):7;
   await api("/api/owner/ads/manage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({
    id:a.id,title:a.title,content_type:a.content_type||"html",text_content:a.text_content||"",html_code:a.html_code||"",
    asset_url:a.image_url||"",target_url:a.target_url||"",placement:a.placement||"home_banner",
    duration_days:duration,enabled:toggle.dataset.enabled==="1"
   })});
  }
  await loadMyAds();await loadOverview();
 }catch(err){msg(err.message)}
});

checkSession();
function syncCloudColorInputs(config){
 const a=config.appearance||{},ad=config.advertising||{};
 const values={primary:a.primaryColor||"#073D35",accent:a.accentColor||"#D4AF37",background:a.backgroundColor||"#F5F0E6",surface:a.surfaceColor||"#FFFFFF",text:a.textColor||"#172B27",adText:ad.textColor||"#FFFFFF",adBackground:ad.backgroundColor||"#073D35",adHighlight:ad.highlightColor||"#D4AF37"};
 Object.entries(values).forEach(([key,value])=>{const input=document.querySelector('[data-cloud-color="'+key+'"]');if(input&&/^#[0-9a-f]{6}$/i.test(value)){input.value=value;const hex=document.querySelector('[data-cloud-hex="'+key+'"]');if(hex)hex.value=value.toUpperCase()}});
 const mode=$("#cloud-theme-mode");if(mode)mode.value=a.theme==="dark"?"dark":"light";
}
function cloudReadTheme(){
 const val=key=>document.querySelector('[data-cloud-color="'+key+'"]').value;
 return {appearance:{primaryColor:val("primary"),accentColor:val("accent"),backgroundColor:val("background"),surfaceColor:val("surface"),textColor:val("text"),theme:$("#cloud-theme-mode")?.value||"light"},advertising:{textColor:val("adText"),backgroundColor:val("adBackground"),highlightColor:val("adHighlight")}};
}
function cloudPaintPreview(theme){
 const p=$("#cloud-theme-preview"),a=theme.appearance||{},ad=theme.advertising||{};
 const primary=a.primaryColor||"#073D35",accent=a.accentColor||"#D4AF37",background=a.backgroundColor||"#F5F0E6",surface=a.surfaceColor||"#FFFFFF",text=a.textColor||"#172B27";
 p.dataset.theme=a.theme==="dark"?"dark":"light";
 p.style.background=background;p.style.color=text;p.style.borderColor=accent;
 p.style.colorScheme=p.dataset.theme;
 const heading=p.querySelector("strong");if(heading)heading.style.color=primary;
 const appSample=p.querySelector(":scope > p");if(appSample){appSample.style.background=surface;appSample.style.color=text;appSample.style.border="1px solid "+accent;appSample.style.borderRadius="8px";appSample.style.padding="10px"}
 const sample=p.querySelector("div");sample.style.background=ad.backgroundColor||primary;sample.style.color=ad.textColor||"#FFFFFF";sample.style.borderColor=ad.highlightColor||accent;
 const sampleTitle=sample.querySelector("b");if(sampleTitle)sampleTitle.style.color=ad.highlightColor||accent;
 const sampleText=sample.querySelector("p");if(sampleText)sampleText.style.color=ad.highlightColor||accent;
}
function cloudRenderThemes(config){
 const list=$("#cloud-theme-list"),themes=Array.isArray(config.themes)?config.themes:[];
 list.innerHTML=themes.length?themes.map((t,i)=>'<option value="'+i+'">'+esc(t.name||("ثيم "+(i+1)))+'</option>').join(""):'<option value="">لا توجد ثيمات محفوظة</option>';
}
function cloudSetColorInputs(theme){
 const a=theme.appearance||{},ad=theme.advertising||{},values={primary:a.primaryColor||"#073D35",accent:a.accentColor||"#D4AF37",background:a.backgroundColor||"#10100F",surface:a.surfaceColor||"#1B1A17",text:a.textColor||"#F8F5ED",adText:ad.textColor||"#FFFFFF",adBackground:ad.backgroundColor||"#073D35",adHighlight:ad.highlightColor||"#D4AF37"};
 Object.entries(values).forEach(([key,value])=>{const el=document.querySelector('[data-cloud-color="'+key+'"]');if(el){el.value=value;const hex=document.querySelector('[data-cloud-hex="'+key+'"]');if(hex)hex.value=value.toUpperCase()}});
 const mode=$("#cloud-theme-mode");if(mode)mode.value=a.theme==="dark"?"dark":"light";
 cloudPaintPreview(theme);
}
function cloudConfigFromEditor(){return JSON.parse($("#cloud-config-json").value)}
function cloudWriteThemeToEditor(theme){
 const config=cloudConfigFromEditor();config.appearance={...(config.appearance||{}),...(theme.appearance||{})};config.advertising={...(config.advertising||{}),...(theme.advertising||{})};$("#cloud-config-json").value=JSON.stringify(config,null,2);cloudSetColorInputs(theme);
}
$("#cloud-theme-save").addEventListener("click",()=>{
 try{const config=cloudConfigFromEditor(),name=$("#cloud-theme-name").value.trim();if(!name)throw Error("اكتب اسماً للثيم أولاً.");
 const themes=Array.isArray(config.themes)?config.themes:[],theme={name, ...cloudReadTheme()};const old=themes.findIndex(t=>t.name===name);if(old>=0)themes[old]=theme;else themes.push(theme);
 config.themes=themes;$("#cloud-config-json").value=JSON.stringify(config,null,2);cloudRenderThemes(config);$("#cloud-theme-list").value=String(old>=0?old:themes.length-1);$("#cloud-status").textContent="حُفظ الثيم في المحرر. اضغط حفظ ونشر الإعدادات السحابية لتثبيته.";
 }catch(e){$("#cloud-status").textContent=e.message}
});
$("#cloud-theme-apply").addEventListener("click",()=>{
 try{const config=cloudConfigFromEditor(),index=Number($("#cloud-theme-list").value),theme=config.themes?.[index];if(!theme)throw Error("اختر ثيماً محفوظاً.");cloudWriteThemeToEditor(theme);$("#cloud-status").textContent="تمت استعادة الثيم في المعاينة والمحرر. احفظ لنشره."}catch(e){$("#cloud-status").textContent=e.message}
});
$("#cloud-theme-delete").addEventListener("click",()=>{
 try{const config=cloudConfigFromEditor(),index=Number($("#cloud-theme-list").value);if(!Array.isArray(config.themes)||!config.themes[index])throw Error("اختر ثيماً لحذفه.");config.themes.splice(index,1);$("#cloud-config-json").value=JSON.stringify(config,null,2);cloudRenderThemes(config);$("#cloud-status").textContent="حُذف الثيم من المحرر. اضغط حفظ لتأكيد الحذف."}catch(e){$("#cloud-status").textContent=e.message}
});
document.querySelectorAll("[data-cloud-color]").forEach(el=>{
 const key=el.dataset.cloudColor,hex=document.createElement("input");hex.type="text";hex.maxLength=7;hex.inputMode="text";hex.autocomplete="off";hex.setAttribute("aria-label","كود HEX للون "+key);hex.dataset.cloudHex=key;hex.value=el.value.toUpperCase();hex.placeholder="#RRGGBB";hex.style.cssText="margin-top:6px;direction:ltr;text-align:left;font-family:monospace";
 el.insertAdjacentElement("afterend",hex);
 el.addEventListener("input",()=>{hex.value=el.value.toUpperCase();cloudPaintPreview(cloudReadTheme())});
 hex.addEventListener("change",()=>{const value=hex.value.trim();if(!/^#[0-9a-f]{6}$/i.test(value)){hex.setCustomValidity("أدخل كود HEX صحيحاً مثل #073D35");hex.reportValidity();return}hex.setCustomValidity("");el.value=value;cloudPaintPreview(cloudReadTheme())});
});
$("#cloud-theme-mode")?.addEventListener("change",()=>cloudPaintPreview(cloudReadTheme()));
const cloudCategoryNames=["تواصل","ألعاب","أدوات","تعليم","تعديل","ترفيه","كتب","تسوق","خدمات","سفر","رياضة"];
function syncCloudCategoryInputs(config){
 const configured=Array.isArray(config?.navigation?.categories)?new Set(config.navigation.categories.map(String)):new Set(cloudCategoryNames);
 document.querySelectorAll("[data-cloud-category]").forEach(input=>{input.checked=configured.has(input.dataset.cloudCategory)});
}
function applyCloudCategoryInputs(){
 const box=$("#cloud-config-json"),config=JSON.parse(box.value);
 config.navigation=config.navigation||{};
 config.navigation.categories=Array.from(document.querySelectorAll("[data-cloud-category]:checked"),input=>input.dataset.cloudCategory);
 box.value=JSON.stringify(config,null,2);
 $("#cloud-status").textContent="تم تحديث التصنيفات في الإعدادات. اضغط حفظ ونشر الإعدادات السحابية لتطبيقها على الموقع والتطبيق.";
}
$("#cloud-categories-apply")?.addEventListener("click",()=>{try{applyCloudCategoryInputs()}catch(e){$("#cloud-status").textContent="تعذر تحديث التصنيفات: "+e.message}});
const cloudHomeModuleNames=["text","image_slider","video","gif","bottom_banner"];
function syncCloudHomeModuleInputs(config){
 const configured=Array.isArray(config?.home?.modules)?new Set(config.home.modules.map(String)):new Set(cloudHomeModuleNames);
 document.querySelectorAll("[data-cloud-module]").forEach(input=>{input.checked=configured.has(input.dataset.cloudModule)});
}
function applyCloudHomeModuleInputs(){
 const box=$("#cloud-config-json"),config=JSON.parse(box.value);
 config.home=config.home||{};config.home.mode="ads_only";
 config.home.modules=Array.from(document.querySelectorAll("[data-cloud-module]:checked"),input=>input.dataset.cloudModule);
 box.value=JSON.stringify(config,null,2);
 $("#cloud-status").textContent="تم تحديث وحدات الإعلانات. اضغط حفظ ونشر الإعدادات السحابية لتطبيقها على الموقع والتطبيق.";
}
$("#cloud-home-modules-apply")?.addEventListener("click",()=>{try{applyCloudHomeModuleInputs()}catch(e){$("#cloud-status").textContent="تعذر تحديث وحدات الإعلانات: "+e.message}});
function applyCloudColorInputs(){
 const box=$("#cloud-config-json"),config=JSON.parse(box.value),a=config.appearance||(config.appearance={}),ad=config.advertising||(config.advertising={});
 const val=key=>document.querySelector('[data-cloud-color="'+key+'"]').value;
 a.primaryColor=val("primary");a.accentColor=val("accent");a.backgroundColor=val("background");a.surfaceColor=val("surface");a.textColor=val("text");a.theme=$("#cloud-theme-mode").value;
 ad.textColor=val("adText");ad.backgroundColor=val("adBackground");ad.highlightColor=val("adHighlight");
 box.value=JSON.stringify(config,null,2);$("#cloud-status").textContent="تم تحديث الألوان في الإعدادات. اضغط حفظ لنشرها سحابياً.";
}
$("#cloud-colors-apply").addEventListener("click",()=>{try{applyCloudColorInputs()}catch(e){$("#cloud-status").textContent="تعذر تحديث الألوان: "+e.message}});
async function runSqlConsole(){
 const query=$("#sql-console-query").value.trim(),status=$("#sql-console-status"),output=$("#sql-console-results"),button=$("#sql-console-run");
 let params;
 try{params=JSON.parse($("#sql-console-params").value||"[]");if(!Array.isArray(params))throw Error("يجب أن تكون المعاملات JSON array.")}catch(e){status.textContent="صيغة المعاملات غير صحيحة: "+e.message;return}
 const destructive=/^\s*(DROP\b|DELETE\b|UPDATE\b)/i.test(query)||/^\s*ALTER\s+TABLE\b/i.test(query)&&/\bDROP\s+COLUMN\b/i.test(query);
 const confirmed=destructive?confirm("تنبيه: هذا الاستعلام قد يحذف بيانات أو يغيّر بنية قاعدة D1. تأكد من الاستعلام قبل المتابعة. هل تريد التنفيذ؟"):false;
 if(destructive&&!confirmed){status.textContent="أُلغي التنفيذ؛ لم يتم إرسال الاستعلام.";return}
 button.disabled=true;status.textContent="جارٍ تنفيذ الاستعلام على D1...";output.textContent="";
 try{
  const d=await api("/api/owner/sql-console",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({sql:query,params,confirm_destructive:confirmed})});
  output.textContent=JSON.stringify(d.rows?.length?d.rows:{changes:d.changes,row_count:d.row_count},null,2);
  status.textContent=d.message+" عدد الصفوف: "+(d.row_count??d.changes??0);
  await loadSqlConsoleHistory();
 }catch(e){status.textContent=e.message;output.textContent="لم تكتمل العملية."}
 finally{button.disabled=false}
}
async function loadSqlConsoleHistory(){
 const box=$("#sql-console-history");if(!box)return;box.textContent="جارٍ تحميل السجل...";
 try{const d=await api("/api/owner/sql-console/history");const rows=d.history||[];box.innerHTML=rows.length?rows.map(x=>'<article class="item"><strong>'+esc(x.created_at||"")+'</strong><div class="meta">'+esc(x.details_json||"")+'</div></article>').join(""):"لا توجد استعلامات مسجلة بعد."}
 catch(e){box.textContent=e.message}
}
$("#sql-console-run").addEventListener("click",runSqlConsole);
$("#sql-console-schema").addEventListener("click",()=>{$("#sql-console-query").value="SELECT type, name, tbl_name, sql FROM sqlite_master WHERE type IN ('table', 'index') AND name NOT LIKE 'sqlite_%' ORDER BY type, name;";$("#sql-console-params").value="[]";runSqlConsole()});
$("#sql-history-refresh").addEventListener("click",loadSqlConsoleHistory);

async function loadCloudConfig(){
 const box=$("#cloud-config-json"),label=$("#cloud-status");
 label.textContent="جارٍ تحميل الإعدادات السحابية...";
 try{const d=await api("/api/owner/cloud-config");box.value=JSON.stringify(d.config,null,2);syncCloudColorInputs(d.config);syncCloudCategoryInputs(d.config);syncCloudHomeModuleInputs(d.config);cloudRenderThemes(d.config);cloudPaintPreview({appearance:d.config.appearance||{},advertising:d.config.advertising||{}});label.textContent=d.updated_at?"آخر تحديث: "+d.updated_at:"لم تُحفظ إعدادات مخصصة بعد؛ المعروض هو الإعداد الافتراضي."}
 catch(e){label.textContent=e.message}
}
$("#cloud-refresh").addEventListener("click",loadCloudConfig);
$("#cloud-save").addEventListener("click",async e=>{
 const b=e.currentTarget,box=$("#cloud-config-json"),label=$("#cloud-status");b.disabled=true;
 try{const config=JSON.parse(box.value);const d=await api("/api/owner/cloud-config",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({config})});label.textContent=d.message;await loadCloudConfig()}
 catch(err){label.textContent=err instanceof SyntaxError?"صيغة JSON غير صحيحة. راجع الفواصل والأقواس.":err.message}
 finally{b.disabled=false}
});