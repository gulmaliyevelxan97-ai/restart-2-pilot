// Guest enquiries: a random device-held receipt acts only as a capability for status/cancellation.
// No phone or name is sent to analytics. No payment or reservation is implied.
const endpoint='https://lpsudmemxqkywkpixgae.supabase.co/rest/v1/rpc/';
const key='sb_publishable_TF8t3aEV8EJWoVVCyKKrFA_tLo_-0e0';
const storage='restart.guest.inquiry.receipt.v1';
const statusLabels={
 ru:{title:'Моя заявка',check:'Проверить статус',cancel:'Отменить заявку',forget:'Удалить код с устройства',new:'Новая заявка',receipt:'Личный код заявки (не передавай другим)',missing:'Заявка не найдена',pending:'На рассмотрении',confirmed:'Подтверждена',waitlist:'Лист ожидания',paid:'Оплата подтверждена организатором',cancelled:'Отменена',completed:'Завершена',declined:'Отклонена',restore:'Восстановить по коду',confirm:'Отменить эту заявку?'},
 az:{title:'Müraciətim',check:'Statusu yoxla',cancel:'Müraciəti ləğv et',forget:'Kodu cihazdan sil',new:'Yeni müraciət',receipt:'Müraciətin şəxsi kodu (başqaları ilə paylaşma)',missing:'Müraciət tapılmadı',pending:'Baxılır',confirmed:'Təsdiqlənib',waitlist:'Gözləmə siyahısı',paid:'Ödəniş təşkilatçı tərəfindən təsdiqlənib',cancelled:'Ləğv edilib',completed:'Tamamlanıb',declined:'Rədd edilib',restore:'Kodla bərpa et',confirm:'Bu müraciəti ləğv edək?'},
 en:{title:'My inquiry',check:'Check status',cancel:'Cancel inquiry',forget:'Remove code from this device',new:'New inquiry',receipt:'Private inquiry code (do not share)',missing:'Inquiry not found',pending:'Pending review',confirmed:'Confirmed',waitlist:'Waitlist',paid:'Payment confirmed by organizer',cancelled:'Cancelled',completed:'Completed',declined:'Declined',restore:'Recover with code',confirm:'Cancel this inquiry?'}
};
// Canonical E.164; accept common Azerbaijani domestic format and 00 international prefix.
export function normalizeInquiryPhone(value){
 const raw=String(value??'').trim();
 if(raw.length>40||!/^[+0-9 ()-]+$/.test(raw))return null;
 let phone=raw.replace(/[ ()-]/g,'');
 if(/^00[1-9]/.test(phone))phone='+'+phone.slice(2);
 if(/^0[0-9]{9}$/.test(phone))phone='+994'+phone.slice(1);
 if(!/^\+[1-9][0-9]{7,14}$/.test(phone)||phone.startsWith('+994')&&!/^\+994[0-9]{9}$/.test(phone))return null;
 return phone;
}
export function inquiryInput(values){
 const raw=String(values.name||''),name=raw.trim().replace(/\s+/g,' '),phone=normalizeInquiryPhone(values.phone);
 return name.length>=3&&name.length<=100&&name.includes(' ')&&!/[\u0000-\u001f\u007f]/.test(raw)&&phone&&values.consent==='yes'&&!values.website?{name,phone}:null;
}
async function rpc(name,body){
 const response=await fetch(endpoint+name,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('inquiry request failed');return response.json();
}
const validReceipt=code=>typeof code==='string'&&/^[a-f0-9]{64}$/.test(code);
function read(){try{return localStorage.getItem(storage)||'';}catch{return '';}}
function save(code){try{code?localStorage.setItem(storage,code):localStorage.removeItem(storage);}catch{}}
function randomReceipt(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');}
export function mountGuestInquiry(root,{lang='ru',labels,eventId=null,onEvent=()=>{}}){
 if(!root)return;
 const s=statusLabels[lang]||statusLabels.ru;
 let receipt=read(), sending=false;
 root.innerHTML='<form data-inquiry-form><label>'+labels.name+'<input name="name" autocomplete="name" required maxlength="100"></label><label>'+labels.phone+'<input name="phone" autocomplete="tel" type="tel" inputmode="tel" placeholder="+994 50 000 00 00" required maxlength="40" aria-describedby="inquiry-phone-hint"><small id="inquiry-phone-hint">'+labels.phoneHelp+'</small></label><label class="trap" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label><label class="inquiry-consent"><input type="checkbox" name="consent" value="yes" required><span>'+labels.consent+' <a href="./privacy/'+(lang==='ru'?'':lang+'/')+'">'+labels.privacy+'</a></span></label><button class="button" type="submit">'+labels.send+'</button><p role="status" data-inquiry-message></p></form><details data-inquiry-status><summary>'+s.title+'</summary><p><label>'+s.receipt+'<input type="text" data-inquiry-code autocomplete="off" spellcheck="false" maxlength="64"></label></p><div class="hero-actions"><button class="button secondary-button" type="button" data-status-check>'+s.check+'</button><button class="button secondary-button" type="button" data-status-cancel hidden>'+s.cancel+'</button><button class="button secondary-button" type="button" data-status-forget>'+s.forget+'</button></div><p role="status" data-status-message></p></details>';
 const q=sel=>root.querySelector(sel);
 const form=q('form'),message=q('[data-inquiry-message]'),code=q('[data-inquiry-code]'),status=q('[data-status-message]'),cancel=q('[data-status-cancel]');
 code.value=validReceipt(receipt)?receipt:'';
 if(code.value)q('[data-inquiry-status]').open=true;
 let retryReceipt=null,retryPayload=null;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(sending)return;
  const values=inquiryInput(Object.fromEntries(new FormData(form)));
  if(!values){message.textContent=labels.invalid;return;}
  sending=true;const button=form.querySelector('button');button.disabled=true;message.textContent=labels.sending;
  try{
   const payload=JSON.stringify([eventId,values.name,values.phone]);
   if(!retryReceipt||retryPayload!==payload){retryReceipt=randomReceipt();retryPayload=payload;}
   const result=await rpc('restart_submit_guest_phone_inquiry',{p_event:eventId,p_name:values.name,p_phone:values.phone,p_receipt:retryReceipt,p_consent:true});
   if(result!==true)throw Error('not saved');
   receipt=retryReceipt;retryReceipt=null;retryPayload=null;save(receipt);code.value=receipt;form.reset();q('[data-inquiry-status]').open=true;status.textContent=s.pending;cancel.hidden=false;message.textContent=labels.success;onEvent('retreat_inquiry_sent');
  }catch{message.textContent=labels.fail;}finally{sending=false;button.disabled=false;}
 });
 async function lookup(doCancel=false){
  if(sending)return;const value=code.value.trim();
  if(!validReceipt(value)){status.textContent=s.missing;return;}
  if(doCancel&&!window.confirm(s.confirm))return;
  sending=true;status.textContent=labels.sending;cancel.disabled=true;q('[data-status-check]').disabled=true;
  try{
   const result=await rpc('restart_guest_inquiry_access',{p_receipt:value,p_cancel:doCancel});
   if(!Object.hasOwn(s,result??'')){status.textContent=s.missing;cancel.hidden=true;return;}
   receipt=value;save(receipt);status.textContent=s[result];cancel.hidden=!['pending','waitlist','confirmed'].includes(result);
  }catch{status.textContent=labels.fail;}finally{sending=false;cancel.disabled=false;q('[data-status-check]').disabled=false;}
 }
 q('[data-status-check]').onclick=()=>lookup();
 cancel.onclick=()=>lookup(true);
 q('[data-status-forget]').onclick=()=>{save('');receipt='';code.value='';status.textContent='';cancel.hidden=true;};
}
