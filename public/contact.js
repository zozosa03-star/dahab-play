const form=document.querySelector("#contact-form");
const status=document.querySelector("#contact-status");
const submit=document.querySelector("#contact-submit");
const escapeText=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function loadMyMessages(){
 const panel=document.querySelector("#my-messages"),list=document.querySelector("#my-messages-list");
 try{
  const session=await fetch("/api/auth/session",{credentials:"same-origin"});const account=await session.json();
  if(!account.user)return;
  panel.hidden=false;const response=await fetch("/api/account/messages",{credentials:"same-origin"});const data=await response.json();
  if(!response.ok)throw new Error(data.message||"تعذر تحميل الرسائل.");
  const rows=data.messages||[];
  list.innerHTML=rows.length?rows.map(item=>'<article class="item"><strong>'+escapeText(item.subject)+'</strong><p>'+escapeText(item.message)+'</p><p class="meta">الحالة: '+escapeText(item.status)+' · '+escapeText(item.created_at)+'</p>'+(item.reply_text?'<div class="legal-note"><strong>رد الإدارة</strong><p>'+escapeText(item.reply_text)+'</p></div>':'<p class="meta">بانتظار رد الإدارة.</p>')+'</article>').join(""):"لا توجد رسائل سابقة في حسابك.";
 }catch(error){if(panel)panel.hidden=false;if(list)list.textContent=error.message}
}
loadMyMessages();
form?.addEventListener("submit",async event=>{
 event.preventDefault();submit.disabled=true;status.textContent="عم نرسل رسالتك...";
 try{
  const payload=Object.fromEntries(new FormData(form).entries());
  const response=await fetch("/api/contact/messages",{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",body:JSON.stringify(payload)});
  const data=await response.json();if(!response.ok)throw new Error(data.message||"تعذر إرسال الرسالة.");
  status.textContent=data.message||"وصلت رسالتك للإدارة.";form.reset();await loadMyMessages();
 }catch(error){status.textContent=error.message||"حدث خطأ. حاول لاحقاً."}
 finally{submit.disabled=false}
});