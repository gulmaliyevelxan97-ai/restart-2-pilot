const labels={
 ru:{title:'Личные уведомления о заявках',intro:'Только для основателя. Уведомление не содержит имени или номера участника.',active:'Подключены на этом устройстве.',other:'Подключены на другом устройстве.',off:'Личные уведомления выключены.',needs:'Сначала подключите уведомления этого устройства в разделе «Уведомления» ниже и оставьте категорию «События».',enable:'Получать заявки на этом устройстве',disable:'Выключить личные уведомления',test:'Отправить тестовое уведомление',refresh:'Проверить состояние',last:'Последняя отправка:',error:'Не удалось выполнить запрос. Попробуйте позже (тест — не чаще раза в минуту).',queued:'В очереди',sending:'Отправляется',accepted:'Принято сервисом PUSH',failed:'Ошибка отправки',expired:'Подписка устарела',cancelled:'Отменена'},
 az:{title:'Müraciətlər üçün şəxsi bildirişlər',intro:'Yalnız təsisçi üçün. Bildirişdə iştirakçının adı və nömrəsi göstərilmir.',active:'Bu cihazda aktivdir.',other:'Başqa cihazda aktivdir.',off:'Şəxsi bildirişlər söndürülüb.',needs:'Əvvəlcə aşağıdakı “Bildirişlər” bölməsində cihazı qoşun və “Tədbirlər” kateqoriyasını seçin.',enable:'Bu cihazda müraciət bildirişlərini al',disable:'Şəxsi bildirişləri söndür',test:'Sınaq bildirişi göndər',refresh:'Vəziyyəti yoxla',last:'Son göndəriş:',error:'Sorğu alınmadı. Sonra təkrar edin (dəqiqədə bir sınaq).',queued:'Növbədə',sending:'Göndərilir',accepted:'PUSH xidməti qəbul etdi',failed:'Göndəriş xətası',expired:'Abunə köhnəlib',cancelled:'Ləğv edilib'},
 en:{title:'Personal application alerts',intro:'Founder only. Alerts contain no participant names or phone numbers.',active:'Enabled on this device.',other:'Enabled on another device.',off:'Personal alerts are off.',needs:'Connect this device in Notifications below first and keep the Events category enabled.',enable:'Receive applications on this device',disable:'Turn off personal alerts',test:'Send a test notification',refresh:'Check status',last:'Last dispatch:',error:'Request failed. Try again later (one test per minute).',queued:'Queued',sending:'Sending',accepted:'Accepted by PUSH service',failed:'Dispatch failed',expired:'Subscription expired',cancelled:'Cancelled'}
};
export async function mountOwnerInquiryPush({root,client,lang,current}){
 if(!root||!current())return;
 const c=labels[lang]??labels.ru;
 root.innerHTML='<h4>'+c.title+'</h4><p>'+c.intro+'</p><p role="status"></p><p data-last></p><div class="actions"><button type="button" data-enable hidden>'+c.enable+'</button><button type="button" data-test hidden>'+c.test+'</button><button type="button" data-disable hidden>'+c.disable+'</button><button type="button" data-refresh>'+c.refresh+'</button></div>';
 const q=s=>root.querySelector(s),status=q('[role=status]'),last=q('[data-last]');
 const buttons=[...root.querySelectorAll('button')];let busy=false;
 async function endpoint(){
  try{
   const scope=new URL('./',import.meta.url);
   const reg=await navigator.serviceWorker?.getRegistration(scope.href);
   if(reg?.scope!==scope.href)return null;
   return (await reg.pushManager?.getSubscription())?.endpoint??null;
  }catch{return null;}
 }
 async function call(action){
  if(busy||!current()||!root.isConnected)return;busy=true;buttons.forEach(b=>b.disabled=true);
  try{
   const {data,error}=await client.rpc('restart_owner_inquiry_push_control',{p_action:action,p_endpoint:await endpoint()});
   if(!current()||!root.isConnected)return;
   if(error||!data)throw Error('request');
   status.textContent=(data.this_device?c.active:data.enabled?c.other:c.off)+(data.device_ready?'':' '+c.needs);
   q('[data-enable]').hidden=!data.device_ready||data.this_device;
   q('[data-test]').hidden=!data.this_device;
   q('[data-disable]').hidden=!data.enabled;
   last.textContent=data.last_status?c.last+' '+(c[data.last_status]??'—')+' · '+new Date(data.last_at).toLocaleString(lang,{timeZone:'Asia/Baku'}):'';
  }catch{if(current()&&root.isConnected)status.textContent=c.error;}
  finally{busy=false;buttons.forEach(b=>b.disabled=false);}
 }
 for(const [name,action] of [['enable','enable'],['test','test'],['disable','disable'],['refresh','status']])q('[data-'+name+']').onclick=()=>call(action);
 await call('status');
}
