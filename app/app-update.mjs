const checkIntervalMs = 60_000;

export function watchAppUpdates(registration,{window,document,onUpdate,onActivated}) {
 let lastCheck=-Infinity;
 let checking=false;

 function offerUpdate() {
  onUpdate(registration.active ? registration.waiting : null);
 }
 function watchInstallation() {
  registration.installing?.addEventListener('statechange',offerUpdate);
 }
 async function check() {
  offerUpdate();
  const now=Date.now();
  if (!window.navigator.onLine || document.visibilityState!=='visible' ||
      registration.installing || registration.waiting || checking || now-lastCheck<checkIntervalMs) return;
  checking=true;
  lastCheck=now;
  try {
   await registration.update();
   offerUpdate();
  } catch {
   // Offline clients continue using their current verified shell.
  } finally {
   checking=false;
  }
 }

 registration.addEventListener('updatefound',watchInstallation);
 window.navigator.serviceWorker.addEventListener('controllerchange',()=>{
  offerUpdate();
  onActivated();
 });
 document.addEventListener('visibilitychange',check);
 window.addEventListener('focus',check);
 window.addEventListener('online',()=>{
  lastCheck=-Infinity;
  void check();
 });
 window.setInterval(check,checkIntervalMs);
 watchInstallation();
 void check();
}
