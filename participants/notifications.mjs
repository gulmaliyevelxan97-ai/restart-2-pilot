const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const pathByTarget={messages:'#messages',programme:'#programme',tasks:'#tasks',
 practice:'../app/#practice/meditation',retreat:'../app/#retreat'};
const languageText={
 ru:{enabled:'Подключены на этом устройстве.',disabled:'На этом устройстве уведомления выключены.',unsupported:'Для iPhone добавьте RESTART на экран «Домой» и откройте его оттуда. Если браузер не поддерживает уведомления, используйте Chrome на Android.',blocked:'Разрешите уведомления RESTART в настройках браузера.',notReady:'Подключение пока недоступно. Проверьте допуск к ретриту или попробуйте позже.',failed:'Не удалось изменить настройки уведомлений.',empty:'Новых уведомлений нет.',open:'Открыть раздел'},
 az:{enabled:'Bu cihazda bildirişlər aktivdir.',disabled:'Bu cihazda bildirişlər söndürülüb.',unsupported:'iPhone-da RESTART-ı ana ekrana əlavə edib oradan açın. Brauzer bildirişləri dəstəkləmirsə, Android-də Chrome-dan istifadə edin.',blocked:'Brauzer ayarlarında RESTART bildirişlərinə icazə verin.',notReady:'Bildirişləri qoşmaq hazırda mümkün deyil. Retritə girişinizi yoxlayın və ya daha sonra yenidən cəhd edin.',failed:'Bildiriş ayarları dəyişdirilmədi.',empty:'Yeni bildiriş yoxdur.',open:'Bölməni aç'},
 en:{enabled:'Enabled on this device.',disabled:'Notifications are off on this device.',unsupported:'On iPhone, add RESTART to your Home Screen and open it from there. On Android, use Chrome if your browser does not support push.',blocked:'Allow RESTART notifications in your browser settings.',notReady:'Push setup is not available yet. Check your retreat access or try again later.',failed:'Notification settings could not be changed.',empty:'There are no new notifications.',open:'Open section'}
};

export function notifications({client,getLanguage}) {
 const el=id=>document.getElementById(id);
 const form=el('push-preferences');
 const supported='serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
 const registration=supported?navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>null):Promise.resolve(null);
 const output=key=>{el('push-status').textContent=languageText[getLanguage()][key];};
 let viewer=null;
 let key=null;
 let turn=0;
 const pendingNotice=new URL(location.href).searchParams.get('notice');
 if(uuid.test(pendingNotice??'')) sessionStorage.setItem('restart.pending.notice',pendingNotice);
 async function sync(user) {
  viewer=user;
  const revision=++turn;
  key=null;
  el('notices').textContent='';
  el('turn-push-on').disabled=true;
  if (!user) return;
  if (!supported){output('unsupported');el('turn-push-off').disabled=true;}
  const active=await registration;
  const settings=await client.rpc('restart_push_key');
  if (revision!==turn) return;
  key=settings.data;
  const current=await active?.pushManager.getSubscription();
  if(revision!==turn) return;
  const agreed=stored();
  for(const box of form.querySelectorAll('[name=category]')) box.checked=agreed?agreed.includes(box.value):true;
  el('turn-push-on').disabled=!key || !active || Notification.permission==='denied';
  el('turn-push-off').disabled=!current;
  if (supported) output(Notification.permission==='denied'?'blocked':!key?'notReady':current&&agreed?'enabled':'disabled');
  await inbox();
 }
 function stored(){
  try {return JSON.parse(localStorage.getItem('restart.push.categories.'+viewer?.id));} catch {return null;}
 }
 function save(subscription,enabled){
  const record=subscription.toJSON();
  return client.rpc('restart_push_device',{p_endpoint:subscription.endpoint,p_key:record.keys?.p256dh??null,
   p_auth:record.keys?.auth??null,p_lang:getLanguage(),p_categories:new FormData(form).getAll('category'),p_enabled:enabled});
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=el('turn-push-on');
  if(!viewer || !key || button.disabled || !new FormData(form).getAll('category').length) return;
  const actor=viewer;
  button.disabled=true;
  let newSubscription;
  try {
   if(await Notification.requestPermission()!=='granted'){output('blocked');return;}
   const active=await registration;
   const existing=await active.pushManager.getSubscription();
   newSubscription=existing??await active.pushManager.subscribe({
    userVisibleOnly:true,
    applicationServerKey:Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0))
   });
   if(actor!==viewer){if(!existing) await newSubscription.unsubscribe();return;}
   const saved=await save(newSubscription,true);
   if(saved.error) {
    if(!existing) await newSubscription.unsubscribe();
    throw Error('Subscription rejected');
   }
   localStorage.setItem('restart.push.categories.'+actor.id,JSON.stringify(new FormData(form).getAll('category')));
   el('turn-push-off').disabled=false;
   output('enabled');
  }catch{output('failed');}
  finally{button.disabled=Notification.permission==='denied';}
 });
 async function deactivate() {
  const subscription=await (await registration)?.pushManager.getSubscription();
  if(!subscription || !viewer) return;
  const id=viewer.id;
  const saved=await save(subscription,false);
  const removed=await subscription.unsubscribe();
  if(saved.error && !removed) throw Error('Subscription not disabled');
  localStorage.removeItem('restart.push.categories.'+id);
  el('turn-push-off').disabled=true;
 }
 el('turn-push-off').onclick=async()=>{
  try {await deactivate();output('disabled');}catch{output('failed');}
 };
 async function inbox(clicked=null) {
  const opened=clicked??sessionStorage.getItem('restart.pending.notice');
  const revision=turn;
  const result=await client.rpc('restart_push_inbox',{p_open:uuid.test(opened??'')?opened:null});
  if (revision!==turn || result.error) return;
  const nav=el('notices');
  nav.replaceChildren();
  if(opened) sessionStorage.removeItem('restart.pending.notice');
  if(!result.data.length){nav.textContent=languageText[getLanguage()].empty;return;}
  for(const item of result.data){
   const article=document.createElement('article');
   const title=document.createElement('h3');
   const body=document.createElement('p');
   const open=document.createElement('a');
   title.textContent=item.title;
   body.textContent=item.body;
   open.textContent=languageText[getLanguage()].open;
   open.href=pathByTarget[item.target]??'#home';
   open.addEventListener('click',()=>{void inbox(item.id);});
   article.append(title,body,open);
   nav.append(article);
   if(item.id===opened) article.scrollIntoView({block:'start'});
  }
 }
 return {sync,deactivate,inbox};
}
