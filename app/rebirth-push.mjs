import {trackRetreatUsage} from './retreat-usage.mjs';
const endpoint='https://lpsudmemxqkywkpixgae.supabase.co/functions/v1/restart-rebirth-guest-push';
const apikey='sb_publishable_TF8t3aEV8EJWoVVCyKKrFA_tLo_-0e0';
export async function rebirthPushCall(data,accessToken){
 const headers={'Content-Type':'application/json',apikey};
 if(accessToken)headers.Authorization='Bearer '+accessToken;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 try{const r=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify(data),cache:'no-store',signal:controller.signal});
 const result=await r.json();if(!r.ok)throw Error(result.error||'network');return result;}finally{clearTimeout(timer);}
}
const storageKey='restart.rebirth.push.v1';
const copy={
 ru:['Уведомления ретрита','Получай важные объявления RESTART RETREAT без регистрации. Подписка добровольная.','Включить уведомления','Отключить уведомления','Проверяем…','Уведомления включены на этом устройстве.','Уведомления не подключены.','Разреши уведомления в настройках браузера.','Открой приложение в Samsung Internet или Chrome. На iPhone добавь приложение на экран «Домой».','Не удалось подключиться. Попробуй ещё раз.','Код устройства для теста основателем','Скопировать код','Код скопирован','Обнови приложение и попробуй ещё раз.'],
 az:['Retrit bildirişləri','Qeydiyyatsız RESTART RETREAT elanlarını al. Abunə könüllüdür.','Bildirişləri aktiv et','Bildirişləri söndür','Yoxlanılır…','Bu cihazda bildirişlər aktivdir.','Bildirişlər aktiv deyil.','Brauzer ayarlarında bildirişlərə icazə ver.','Samsung Internet və ya Chrome-da aç. iPhone-da tətbiqi ana ekrana əlavə et.','Bağlantı alınmadı. Yenidən cəhd et.','Təsisçinin sınağı üçün cihaz kodu','Kodu kopyala','Kod kopyalandı','Tətbiqi yenilə və təkrar yoxla.'],
 en:['Retreat notifications','Receive RESTART RETREAT announcements without an account. Opt-in only.','Enable notifications','Disable notifications','Checking…','Notifications are enabled on this device.','Notifications are not enabled.','Allow notifications in browser settings.','Open in Samsung Internet or Chrome. On iPhone, add the app to your Home Screen.','Could not connect. Try again.','Device code for the founder’s test','Copy code','Code copied','Update the app and try again.']
};
function identity(create=false){
 const raw=localStorage.getItem(storageKey);
 if(raw){let value;try{value=JSON.parse(raw);}catch{}
 if(value&&/^[0-9a-f-]{36}$/i.test(value.id)&&/^[a-f0-9]{64}$/.test(value.token))return value;}
 if(!create)return null;
 const value={id:crypto.randomUUID(),token:[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('')};
 localStorage.setItem(storageKey,JSON.stringify(value));return value;
}
function decodeKey(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));}
function subscriptionData(sub){const data=sub.toJSON();return {endpoint:data.endpoint,p256dh:data.keys?.p256dh,auth:data.keys?.auth};}
async function registration(){
 let reg=await navigator.serviceWorker.getRegistration(location.href);
 if(!reg?.active){let timer;try{reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('worker')),5000);})]);}finally{clearTimeout(timer);}}
 if(!reg?.active||!reg.pushManager||!location.href.startsWith(reg.scope))throw Error('worker');return reg;
}
export function renderRebirthPush(lang){
 const c=copy[lang]||copy.ru;
 return '<section class="panel retreat-panel" data-rebirth-push><h2>'+c[0]+'</h2><p>'+c[1]+'</p><p role="status" data-push-status>'+c[4]+'</p><div class="actions"><button type="button" class="cta" data-push-enable disabled>'+c[2]+'</button><button type="button" data-push-disable hidden>'+c[3]+'</button></div><div data-push-code hidden><p>'+c[10]+'</p><input readonly aria-label="'+c[10]+'" data-push-id><button type="button" data-push-copy>'+c[11]+'</button></div></section>';
}
export function bindRebirthPush(root,lang){
 const box=root.querySelector('[data-rebirth-push]');if(!box)return;
 const c=copy[lang]||copy.ru;
 const q=s=>box.querySelector(s), status=q('[data-push-status]'),on=q('[data-push-enable]'),off=q('[data-push-disable]'),code=q('[data-push-code]'),idField=q('[data-push-id]');
 const supported=window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
 function display(enabled,id){status.textContent=enabled?c[5]:Notification.permission==='granted'?({ru:'Браузер разрешил уведомления. Нажми «Включить», чтобы восстановить подписку.',az:'Brauzer bildirişlərə icazə verdi. Abunəni bərpa etmək üçün aktiv et.',en:'Browser permission is granted. Select Enable to restore the subscription.'}[lang]||c[6]):c[6];on.disabled=false;on.hidden=enabled;off.hidden=!enabled;off.disabled=false;code.hidden=!enabled;idField.value=id||'';}
 async function refresh(){
  if(!supported){status.textContent=c[8];on.disabled=true;return;}
  if(Notification.permission==='denied'){status.textContent=c[7];on.disabled=true;off.hidden=!identitySafe();return;}
  try{const who=identity();const reg=await registration();const sub=await reg.pushManager.getSubscription();
   if(!who||!sub||Notification.permission!=='granted'){display(false);return;}
   const result=await rebirthPushCall({action:'status',...who,endpoint:sub.endpoint});display(result.subscribed,who.id);
  }catch(err){status.textContent=err.message==='worker'?c[13]:c[9];on.disabled=false;off.hidden=!identitySafe();}
 }
 function identitySafe(){try{return identity();}catch{return null;}}
 on.onclick=async()=>{
  on.disabled=true;off.disabled=true;status.textContent=c[4];
  try{
   const permission=await Notification.requestPermission();if(permission!=='granted'){status.textContent=permission==='denied'?c[7]:c[6];on.disabled=permission==='denied';return;}
   const who=identity(true),reg=await registration(),config=await rebirthPushCall({action:'config'});
   let sub=await reg.pushManager.getSubscription();
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(config.publicKey)});
   await rebirthPushCall({action:'subscribe',...who,...subscriptionData(sub),lang});display(true,who.id);trackRetreatUsage('retreat_push_enabled');
  }catch(err){status.textContent=err.message==='worker'?c[13]:c[9];on.disabled=false;off.disabled=false;off.hidden=!identitySafe();}
 };
 off.onclick=async()=>{
  on.disabled=true;off.disabled=true;status.textContent=c[4];
  try{const who=identity();if(who)await rebirthPushCall({action:'unsubscribe',...who});const reg=await navigator.serviceWorker.getRegistration(location.href),sub=await reg?.pushManager?.getSubscription();if(sub)await sub.unsubscribe();localStorage.removeItem(storageKey);display(false);trackRetreatUsage('retreat_push_disabled');if(Notification.permission==='denied'){status.textContent=c[7];on.disabled=true;}}
  catch{status.textContent=c[9];on.disabled=false;off.disabled=false;}
 };
 q('[data-push-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(idField.value);status.textContent=c[12];}catch{idField.select();}};
 void refresh();
}
