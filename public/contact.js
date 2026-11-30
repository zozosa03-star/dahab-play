const form=document.querySelector("#contact-form");
const status=document.querySelector("#contact-status");
const submit=document.querySelector("#contact-submit");
form?.addEventListener("submit",async event=>{
 event.preventDefault();submit.disabled=true;status.textContent="عم نرسل رسالتك...";
 try{
  const payload=Object.fromEntries(new FormData(form).entries());
  const response=await fetch("/api/contact/messages",{method:"POST",headers:{"content-type":"application/json"},credentials:"same-origin",body:JSON.stringify(payload)});
  const data=await response.json();if(!response.ok)throw new Error(data.message||"تعذر إرسال الرسالة.");
  status.textContent=data.message||"وصلت رسالتك للإدارة.";form.reset();
 }catch(error){status.textContent=error.message||"حدث خطأ. حاول لاحقاً."}
 finally{submit.disabled=false}
});