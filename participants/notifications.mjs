const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const pathByTarget={inquiries:'#guest-inquiry-admin',messages:'#messages',programme:'#programme',tasks:'#tasks',
 practice:'../app/#practice/meditation',retreat:'../app/#retreat'};
const copy={
 ru:{
  enabled:'Подключены на этом устройстве.',disabled:'На этом устройстве уведомления выключены.',
  connect:'Нажмите кнопку, чтобы подключить уведомления.',
  unsupported:'В этом браузере Web Push недоступен. На Android откройте ссылку в обычной вкладке Chrome. На iPhone откройте RESTART с экрана «Домой».',
  insecure:'Откройте ссылку RESTART напрямую в браузере по HTTPS.',
  denied:'Chrome сообщил, что уведомления заблокированы. На Samsung проверьте Настройки → Приложения → Chrome → Уведомления, затем настройки уведомлений сайта в Chrome.',
  default:'Chrome пока не выдал разрешение. Проверьте значок уведомлений или разрешений рядом с адресом. Если запроса нет, откройте обычную вкладку Chrome и проверьте настройки уведомлений Chrome на Samsung.',
  gesture:'Chrome не распознал нажатие. Нажмите кнопку подключения непосредственно на странице.',
  permissionError:'Браузер не смог запросить разрешение на уведомления.',
  worker:'Service Worker кабинета не активировался. Обновите страницу и повторите попытку.',
  workerScope:'Браузер зарегистрировал Service Worker вне области кабинета участника. Обновите страницу кабинета.',
  server:'Не удалось получить ключ Web Push с сервера. Проверьте подключение и повторите попытку.',
  keyMissing:'Сервер ещё не настроил Web Push. Сообщите организатору.',
  keyInvalid:'Сервер вернул некорректный ключ Web Push. Сообщите организатору.',
  read:'Chrome не смог проверить подписку этого устройства.',
  keyMismatch:'Подписка создана с прежним ключом. Нажмите «Отключить на этом устройстве», затем подключите снова.',
  subscribe:'Разрешение получено, но браузер не смог создать push-подписку. Проверьте интернет и попробуйте снова.',
  access:'Браузер создал подписку, но RESTART не разрешил её сохранить для этого аккаунта. Проверьте допуск или сообщите организатору.',
  save:'Браузер создал подписку, но сервер RESTART не подтвердил сохранение. Нажмите кнопку ещё раз.',
  categories:'Выберите хотя бы одну категорию уведомлений.',disableError:'Не удалось отключить уведомления. Повторите попытку.',
  prompting:'Запрос отправлен Chrome. Если окна нет, проверьте значок рядом с адресом.',
  working:'Подключаем уведомления…',empty:'Новых уведомлений нет.',open:'Открыть раздел'
 },
 az:{
  enabled:'Bu cihazda bildirişlər aktivdir.',disabled:'Bu cihazda bildirişlər söndürülüb.',
  connect:'Bildirişləri qoşmaq üçün düyməyə toxunun.',
  unsupported:'Bu brauzer Web Push-u dəstəkləmir. Android-də Chrome-un adi vərəqindən istifadə edin. iPhone-da RESTART-ı ana ekrandan açın.',
  insecure:'RESTART keçidini brauzerdə birbaşa HTTPS ilə açın.',
  denied:'Chrome bildirişlərin bloklandığını bildirdi. Samsung-da Ayarlar → Tətbiqlər → Chrome → Bildirişlər, sonra Chrome-da saytın bildiriş ayarlarını yoxlayın.',
  default:'Chrome hələ icazə verməyib. Ünvan sətrinin yanındakı bildiriş və ya icazə işarəsinə baxın. Sorğu yoxdursa, Chrome-un adi vərəqini açıb bildiriş ayarlarını yoxlayın.',
  gesture:'Chrome toxunuşu tanımadı. Qoşulma düyməsinə birbaşa səhifədə toxunun.',
  permissionError:'Brauzer bildiriş icazəsini istəyə bilmədi.',
  worker:'İştirakçı kabinetinin Service Worker-i aktivləşmədi. Səhifəni yeniləyib təkrar edin.',
  workerScope:'Service Worker iştirakçı kabinetinin əhatə dairəsindən kənardadır. Səhifəni yeniləyin.',
  server:'Web Push açarını serverdən almaq mümkün olmadı. Bağlantını yoxlayıb təkrar edin.',
  keyMissing:'Web Push serverdə hələ qurulmayıb. Təşkilatçıya məlumat verin.',
  keyInvalid:'Server etibarsız Web Push açarı qaytardı. Təşkilatçıya məlumat verin.',
  read:'Chrome bu cihazın abunəliyini yoxlaya bilmədi.',
  keyMismatch:'Abunəlik əvvəlki açarla yaradılıb. Bu cihazda bildirişləri söndürüb yenidən qoşun.',
  subscribe:'İcazə verildi, amma brauzer push abunəliyi yarada bilmədi. İnterneti yoxlayıb təkrar edin.',
  access:'Brauzer abunəlik yaratdı, amma RESTART bu hesab üçün onu saxlamağa icazə vermədi. Girişinizi yoxlayın və ya təşkilatçıya yazın.',
  save:'Brauzer abunəlik yaratdı, amma RESTART serveri onun saxlandığını təsdiqləmədi. Düyməyə yenidən toxunun.',
  categories:'Ən azı bir bildiriş kateqoriyası seçin.',disableError:'Bildirişləri söndürmək mümkün olmadı. Təkrar edin.',
  prompting:'Sorğu Chrome-a göndərildi. Pəncərə görünmürsə, ünvan sətrinin yanındakı işarəyə baxın.',
  working:'Bildirişlər qoşulur…',empty:'Yeni bildiriş yoxdur.',open:'Bölməni aç'
 },
 en:{
  enabled:'Enabled on this device.',disabled:'Notifications are off on this device.',
  connect:'Tap the button to connect notifications.',
  unsupported:'This browser does not support Web Push. On Android, use a regular Chrome tab. On iPhone, open RESTART from the Home Screen.',
  insecure:'Open the RESTART HTTPS link directly in your browser.',
  denied:'Chrome reports that notifications are blocked. On Samsung check Settings → Apps → Chrome → Notifications, then the site notification settings in Chrome.',
  default:'Chrome has not granted permission yet. Check for a notification or permissions icon beside the address. If no prompt appears, use a regular Chrome tab and check Chrome’s notification settings on your Samsung.',
  gesture:'Chrome did not recognize the tap. Tap the connect button directly on the page.',
  permissionError:'The browser could not request notification permission.',
  worker:'The participant Service Worker did not activate. Reload this page and try again.',
  workerScope:'The Service Worker is outside the participant area. Reload the participant page.',
  server:'Could not load the Web Push key. Check your connection and try again.',
  keyMissing:'Web Push is not configured on the server yet. Contact the organizer.',
  keyInvalid:'The server returned an invalid Web Push key. Contact the organizer.',
  read:'Chrome could not check this device’s subscription.',
  keyMismatch:'This subscription uses an older key. Disconnect this device and reconnect.',
  subscribe:'Permission was granted, but the browser could not create a push subscription. Check your connection and try again.',
  access:'The browser created a subscription, but RESTART refused to save it for this account. Check your retreat access or contact the organizer.',
  save:'The browser created a subscription, but RESTART did not confirm that it was saved. Tap the button again.',
  categories:'Select at least one notification category.',disableError:'Could not disconnect notifications. Try again.',
  prompting:'Chrome received the request. If no dialog appears, check the icon beside the address.',
  working:'Connecting notifications…',empty:'There are no new notifications.',open:'Open section'
 }
};

function bounded(promise) {
 let timer;
 return Promise.race([promise,new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(new DOMException('Timed out','TimeoutError')),10000);
 })]).finally(()=>clearTimeout(timer));
}

function publicKey(value) {
 if(typeof value!=='string' || !/^[A-Za-z0-9_-]{87}$/.test(value)) return null;
 const bytes=Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')+'='),char=>char.charCodeAt(0));
 return bytes.length===65 && bytes[0]===4?bytes:null;
}

function usesKey(subscription,key) {
 const previous=subscription?.options?.applicationServerKey;
 return !previous || (previous.byteLength===key.length && new Uint8Array(previous).every((byte,index)=>byte===key[index]));
}

export function notifications({client,getLanguage}) {
 const el=id=>document.getElementById(id);
 const form=el('push-preferences');
 const on=el('turn-push-on');
 const off=el('turn-push-off');
 const subscribeSupported='serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
 const environment=!window.isSecureContext || window.top!==window.self?'insecure':!subscribeSupported?'unsupported':null;
 const scope=new URL('./',import.meta.url);
 const workerUrl=new URL('sw.js',scope);
 const state={permission:'—',request:'—',gesture:'—',worker:'—',key:'—',subscription:'—',server:'—'};
 const permission=()=>window.Notification?.permission??'unavailable';
 const t=()=>copy[getLanguage()]??copy.ru;
 let viewer=null;
 let session=0;
 let busy=false;
 let pendingConsent;
 let setupPromise;
 let readySetup;

 function renderDiagnostics() {
  state.permission=permission();
  el('push-diagnostics').textContent=[
   'Notification.permission: '+state.permission,
   'requestPermission: '+state.request,
   'User activation: '+state.gesture,
   'Service Worker: '+state.worker+' · '+scope.pathname,
   'VAPID: '+state.key,
   'PushManager: '+state.subscription,
   'RESTART API: '+state.server
  ].join('\n');
 }
 function output(key) {
  el('push-status').textContent=t()[key];
  renderDiagnostics();
 }
 function code(error) {
  const value=typeof error?.code==='string'?error.code:error?.name;
  return typeof value==='string' && /^[A-Za-z0-9_]{1,40}$/.test(value)?value:'error';
 }
 function categories(){return new FormData(form).getAll('category');}
 function storageKey(user){return 'restart.push.categories.'+user.id;}
 function stored(user) {
  try {
   const value=JSON.parse(localStorage.getItem(storageKey(user)));
   return Array.isArray(value)?value:null;
  }catch{return null;}
 }
 function storeSettings(user,value) {
  try {
   if(value) localStorage.setItem(storageKey(user),JSON.stringify(value));
   else localStorage.removeItem(storageKey(user));
  }catch{}
 }

 async function getWorker() {
  state.worker='registering';
  try {
   const registration=await bounded(navigator.serviceWorker.register(workerUrl,{scope:scope.href,updateViaCache:'none'}));
   if(registration.scope!==scope.href) {state.worker='scope mismatch';return {issue:'workerScope'};}
   const active=registration.active?.state==='activated'?registration:await bounded(navigator.serviceWorker.ready);
   if(active.scope!==scope.href || active.active?.scriptURL!==workerUrl.href){
    state.worker='scope or script mismatch';
    return {issue:'workerScope'};
   }
   state.worker='active';
   return {active};
  }catch(error){state.worker=code(error);return {issue:'worker'};}
 }

 async function getKey() {
  state.key='loading';
  try {
   const {data,error}=await bounded(client.rpc('restart_push_key'));
   if(error) {state.key=code(error);return {issue:'server'};}
   if(!data) {state.key='missing';return {issue:'keyMissing'};}
   const key=publicKey(data);
   if(!key) {state.key='invalid';return {issue:'keyInvalid'};}
   state.key='valid';
   return {key};
  }catch(error){state.key=code(error);return {issue:'server'};}
 }

 function prepare() {
  if(readySetup) return Promise.resolve(readySetup);
  setupPromise??=Promise.all([getWorker(),getKey()]).then(([worker,vapid])=>{
   const issue=worker.issue??vapid.issue;
   if(issue) return {issue};
   return readySetup={active:worker.active,key:vapid.key};
  }).finally(()=>{setupPromise=undefined;renderDiagnostics();});
  return setupPromise;
 }

 async function existingSubscription(active) {
  const subscription=await bounded(active.pushManager.getSubscription());
  state.subscription=subscription?'existing':'none';
  return subscription;
 }

 const pendingNotice=new URL(location.href).searchParams.get('notice');
 if(uuid.test(pendingNotice??'')) sessionStorage.setItem('restart.pending.notice',pendingNotice);
 async function sync(user) {
  if(viewer?.id!==user?.id){session++;pendingConsent=undefined;}
  viewer=user;
  const revision=session;
  on.disabled=Boolean(!viewer || environment || busy);
  if(!viewer){el('notices').textContent='';off.disabled=true;return;}
  void inbox().catch(()=>{});
  const agreed=stored(user);
  if(!busy) for(const box of form.querySelectorAll('[name=category]')) box.checked=agreed?agreed.includes(box.value):true;
  if(environment){output(environment);return;}
  if(!busy) output(permission()==='denied'?'denied':permission()==='granted'?'disabled':'connect');
  const setup=await prepare();
  if(revision!==session || busy) return;
  if(setup.issue){
   const registration=await navigator.serviceWorker.getRegistration(scope.href).catch(()=>null);
   if(revision!==session || busy) return;
   if(registration?.scope===scope.href && registration.active) {
    const subscription=await existingSubscription(registration).catch(()=>null);
    if(revision!==session || busy) return;
    off.disabled=!subscription;
   }
   if(permission()==='granted') output(setup.issue);
   return;
  }
  try {
   const current=await existingSubscription(setup.active);
   if(revision!==session || busy) return;
   off.disabled=!current;
   if(permission()==='granted' && current && !usesKey(current,setup.key)) output('keyMismatch');
   else if(permission()==='granted' && current && agreed) output('enabled');
   else renderDiagnostics();
  }catch(error){
   if(revision!==session || busy) return;
   state.subscription=code(error);
   output('read');
  }
 }

 function save(subscription,enabled,selected) {
  const record=subscription.toJSON();
  return client.rpc('restart_push_device',{p_endpoint:subscription.endpoint,p_key:record.keys?.p256dh??null,
   p_auth:record.keys?.auth??null,p_lang:getLanguage(),p_categories:selected,p_enabled:enabled});
 }

 async function connect(actor,revision,selected) {
  let stage='read';
  try {
   output('working');
   const setup=readySetup??await prepare();
   if(revision!==session) return;
   if(setup.issue){output(setup.issue);return;}

   stage='read';
   const current=await existingSubscription(setup.active);
   if(revision!==session) return;
   if(current && !usesKey(current,setup.key)){off.disabled=false;output('keyMismatch');return;}
   stage='subscribe';
   const subscription=current??await bounded(setup.active.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:setup.key}));
   if(revision!==session){
    if(!current) await subscription.unsubscribe();
    return;
   }
   state.subscription=current?'existing':'created';
   off.disabled=false;
   stage='save';
   const saved=await bounded(save(subscription,true,selected));
   if(revision!==session) return;
   if(saved.error){
    state.server=code(saved.error);
    output(saved.error.code==='42501'?'access':'save');
    return;
   }
   state.server='saved';
   storeSettings(actor,selected);
   output('enabled');
  }catch(error){
   if(revision!==session) return;
   if(stage==='save') state.server=code(error);
   else state.subscription=code(error);
   output(stage);
  }
 }

 function start() {
  busy=true;
  on.disabled=true;
  state.server='—';
 }
 function finish(revision) {
  busy=false;
  on.disabled=Boolean(!viewer || environment);
  if(revision!==session && viewer) void sync(viewer);
 }

 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!viewer || busy || environment) return;
  const selected=categories();
  if(!selected.length){output('categories');return;}
  const actor=viewer;
  const revision=session;
  pendingConsent=undefined;
  let permissionResult=permission();
  start();
  state.request='not needed';
  const activation=navigator.userActivation?.isActive;
  state.gesture=activation===undefined?'unavailable':String(activation);

  try {
   if(permissionResult==='default'){
    if(activation===false){state.request='no user activation';output('gesture');return;}
    // Keep the permission request in the original tap, before any awaited work.
    state.request='requested';
    const request=Notification.requestPermission();
    output('prompting');
    permissionResult=await request;
    if(revision!==session) return;
    state.request=permissionResult;
    if(permissionResult==='default' && permission()==='granted') permissionResult='granted';
    if(permissionResult==='default') pendingConsent={actor,revision,selected};
   }
   if(permissionResult!=='granted'){output(permissionResult==='denied'?'denied':'default');return;}
   await connect(actor,revision,selected);
  }catch(error){
   if(revision===session){state.request=code(error);output('permissionError');}
  }finally{finish(revision);}
 });

 // Chrome can grant permission later through Site Controls after a quiet prompt expires.
 // Resume only if this account explicitly tapped the connect button on this page.
 function permissionChanged() {
  renderDiagnostics();
  if(!pendingConsent || busy || !viewer) return;
  if(permission()==='denied'){pendingConsent=undefined;output('denied');return;}
  if(permission()!=='granted') return;
  const {actor,revision,selected}=pendingConsent;
  pendingConsent=undefined;
  start();
  void connect(actor,revision,selected).finally(()=>finish(revision));
 }
 if(!environment && navigator.permissions?.query){
  void navigator.permissions.query({name:'notifications'})
   .then(status=>status.addEventListener('change',permissionChanged)).catch(()=>{});
 }
 window.addEventListener('focus',permissionChanged);

 async function deactivate() {
  pendingConsent=undefined;
  if(!viewer || environment) return;
  const actor=viewer;
  const registration=await bounded(navigator.serviceWorker.getRegistration(scope.href));
  if(registration?.scope!==scope.href) return;
  const subscription=await existingSubscription(registration);
  if(!subscription) return;
  const saved=await bounded(save(subscription,false,categories())).catch(error=>({error}));
  const removed=await subscription.unsubscribe();
  if(saved.error && !removed) throw Error('Subscription not disabled');
  storeSettings(actor,null);
  state.subscription='none';
  state.server=saved.error?'—':'disabled';
  off.disabled=true;
 }
 off.onclick=async()=>{
  if(busy) return;
  busy=true;
  off.disabled=true;
  on.disabled=true;
  try {await deactivate();output('disabled');}
  catch{off.disabled=false;output('disableError');}
  finally{busy=false;on.disabled=Boolean(!viewer || environment);}
 };

 async function inbox(clicked=null) {
  const opened=clicked??sessionStorage.getItem('restart.pending.notice');
  const revision=session;
  const result=await client.rpc('restart_push_inbox',{p_open:uuid.test(opened??'')?opened:null});
  if (revision!==session || result.error) return;
  const nav=el('notices');
  nav.replaceChildren();
  if(opened) sessionStorage.removeItem('restart.pending.notice');
  if(!result.data.length){nav.textContent=t().empty;return;}
  for(const item of result.data){
   const article=document.createElement('article');
   const title=document.createElement('h3');
   const body=document.createElement('p');
   const open=document.createElement('a');
   title.textContent=item.title;
   body.textContent=item.body;
   open.textContent=t().open;
   open.href=pathByTarget[item.target]??'#home';
   open.addEventListener('click',()=>{void inbox(item.id);});
   article.append(title,body,open);
   nav.append(article);
   if(item.id===opened) article.scrollIntoView({block:'start'});
  }
 }
 return {sync,deactivate,inbox};
}
