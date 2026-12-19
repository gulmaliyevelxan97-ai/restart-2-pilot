import {rebirthPushCall} from '../app/rebirth-push.mjs';
const copy={
 ru:['Push-уведомления REBIRTH (основатель)','Только устройства, подписанные на открытую страницу. Для личного теста вставь код своего устройства.','Код устройства','Всем подписанным','Текст уведомления','Проверить получателей','Подтвердить отправку','Подключённых устройств: ','Принято сервисом: ','Ошибки: ','Устаревшие подписки: ','Не удалось выполнить запрос.','Проверь количество и нажми «Подтвердить отправку».'],
 az:['REBIRTH bildirişləri (təsisçi)','Yalnız açıq səhifədə abunə olan cihazlar. Sınaq üçün öz cihazının kodunu daxil et.','Cihaz kodu','Bütün abunəçilərə','Bildiriş mətni','Alıcıları yoxla','Göndərişi təsdiqlə','Aktiv cihazlar: ','Qəbul edildi: ','Xətalar: ','Köhnə abunələr: ','Sorğu alınmadı.','Sayı yoxla və göndərişi təsdiqlə.'],
 en:['REBIRTH push (founder)','Only devices subscribed on the public page. For a private test, enter your device code.','Device code','All subscribers','Notification text','Preview recipients','Confirm sending','Subscribed devices: ','Accepted by push service: ','Failed: ','Expired: ','Request failed.','Check the count and confirm sending.']
};
export function hideRebirthAdmin(){const root=document.getElementById('rebirth-push-admin');if(root){root.hidden=true;root.replaceChildren();}}
export async function mountRebirthAdmin(client,lang,current){
 const root=document.getElementById('rebirth-push-admin');if(!root)return;
 hideRebirthAdmin();const role=await client.rpc('restart_push_owner');if(!current()||role.error||role.data!==true)return;
 const c=copy[lang]||copy.ru;root.hidden=false;
 root.innerHTML='<h3>'+c[0]+'</h3><p>'+c[1]+'</p><form><label>'+c[2]+'<input name="target" autocomplete="off" maxlength="36"></label><label><input type="checkbox" name="all"> '+c[3]+'</label><label>'+c[4]+'<textarea name="body" maxlength="240" required></textarea></label><button type="button" data-preview>'+c[5]+'</button><button type="submit" disabled>'+c[6]+'</button></form><p role="status"></p>';
 const form=root.querySelector('form'),status=root.querySelector('[role=status]'),preview=root.querySelector('[data-preview]'),send=form.querySelector('[type=submit]');
 let confirmed=null,busy=false;
 const target=()=>form.elements.all.checked?'all':form.elements.target.value.trim();
 async function call(data){const s=await client.auth.getSession();if(s.error||!s.data.session||!current())throw Error('session');return rebirthPushCall(data,s.data.session.access_token);}
 form.oninput=()=>{confirmed=null;send.disabled=true;status.textContent='';};
 preview.onclick=async()=>{if(busy)return;busy=true;preview.disabled=true;send.disabled=true;confirmed=null;
  try{const value=target(),body=form.elements.body.value.trim();if(!body||!value)throw Error('input');const r=await call({action:'preview',target:value});if(!current())return;status.textContent=c[7]+r.count+'. '+c[12];if(r.count>0){confirmed={target:value,body,count:r.count,nonce:crypto.randomUUID()};send.disabled=false;}}
  catch{status.textContent=c[11];}finally{busy=false;preview.disabled=false;}
 };
 form.onsubmit=async e=>{e.preventDefault();if(busy||!confirmed||confirmed.target!==target()||confirmed.body!==form.elements.body.value.trim())return;
  busy=true;send.disabled=true;preview.disabled=true;const snapshot=confirmed;confirmed=null;
  try{const r=await call({action:'send',...snapshot});if(current())status.textContent=c[8]+r.accepted+' · '+c[9]+r.failed+' · '+c[10]+r.expired;}
  catch{status.textContent=c[11];}finally{busy=false;preview.disabled=false;}
 };
}
