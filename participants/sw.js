const validNotice=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let message;
 try {message=event.data?.json();} catch {}
 if(!validNotice.test(message?.notice ?? '')) return;
 event.waitUntil(self.registration.showNotification('RESTART RETREAT',{
  body:typeof message.body==='string'?message.body.slice(0,160):'Откройте RESTART.',
  data:{notice:message.notice,kind:message.kind==='owner_inquiry'?'owner_inquiry':undefined},tag:'restart-'+message.notice,
  icon:new URL('../assets/pwa/restart-192.png',self.registration.scope).href
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const notice=event.notification.data?.notice;
 if(!validNotice.test(notice ?? '')) return;
 const target=new URL('./?notice='+notice+(event.notification.data?.kind==='owner_inquiry'?'#guest-inquiry-admin':'#notifications'),self.registration.scope);
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const existing=windows.find(client=>client.url.startsWith(self.registration.scope));
  if(existing){
   const navigated=await existing.navigate(target.href);
   if(navigated){await navigated.focus();return;}
  }
  await self.clients.openWindow(target.href);
 })());
});
