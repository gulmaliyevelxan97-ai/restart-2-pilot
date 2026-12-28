const project='https://lpsudmemxqkywkpixgae.supabase.co';
const publicKey='sb_publishable_TF8t3aEV8EJWoVVCyKKrFA_tLo_-0e0';
export const novemberRetreat='a78f1796-bdd1-41a4-8bcd-a763ced58de1';
const cacheKey='restart.retreat.public-calendar.v1';
const uuid=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const valid=obj=>Array.isArray(obj) && obj.every(row=>uuid.test(row.id) && typeof row.title==='string' &&
 ['arrives_at','starts_at','ends_at'].every(key=>Number.isFinite(Date.parse(row[key]))));

export async function loadRetreatCalendarSnapshot() {
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),6000);
 try {
  const response=await fetch(project+'/rest/v1/rpc/restart_retreat_calendar_public',{
   headers:{apikey:publicKey},cache:'no-store',signal:controller.signal
  });
  if (!response.ok) throw Error('Calendar unavailable');
  const events=await response.json();
  if (!valid(events)) throw Error('Invalid calendar');
  const fetchedAt=Date.now();
  try { localStorage.setItem(cacheKey,JSON.stringify({events,fetchedAt})); } catch {}
  return {events,status:'online',fetchedAt};
 } catch {
  try {
   const saved=JSON.parse(localStorage.getItem(cacheKey));
   const events=Array.isArray(saved)?saved:saved?.events;
   if (valid(events)) return {events,status:'cached',fetchedAt:Array.isArray(saved)?null:saved.fetchedAt};
  } catch {}
  return {events:[],status:'unavailable',fetchedAt:null};
 } finally {clearTimeout(timeout);}
}
export async function loadRetreatCalendar(){return (await loadRetreatCalendarSnapshot()).events;}
export async function readRetreatOffer(id){
 if(!uuid.test(id||''))return null;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
 try{
  const url=new URL(project+'/rest/v1/restart_retreat_offers');url.searchParams.set('event_id','eq.'+id);
  url.searchParams.set('select','price_azn,capacity,whatsapp_url');
  const response=await fetch(url,{headers:{apikey:publicKey},cache:'no-store',signal:controller.signal});
  if(!response.ok)return null;const data=await response.json();return Array.isArray(data)?data[0]??null:null;
 }catch{return null;}finally{clearTimeout(timer);}
}

export function calendarPhase(event,now=new Date()) {
 if (+now>=Date.parse(event.ends_at)) return 'ended';
 if (+now>=Date.parse(event.starts_at)) return 'inProgress';
 return event.registration_open?'registration':'preparation';
}

export function currentRetreat(events,now=new Date()) {
 const next=[...events].sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
 return next.find(event=>calendarPhase(event,now)!=='ended') ?? next.at(-1);
}

export function retreatStorage(storage,event) {
 if (event?.id===novemberRetreat) return storage;
 const prefix='restart.retreat.event.'+(event?.id ?? 'unselected')+'.';
 return {
  getItem:key=>storage.getItem(prefix+key),
  setItem:(key,value)=>storage.setItem(prefix+key,value),
  removeItem:key=>storage.removeItem(prefix+key)
 };
}

export const retreatDateFormat=(lang,withTime=true)=>new Intl.DateTimeFormat(lang,{
 ...(lang==='az'?{day:'2-digit',month:'2-digit',year:'numeric',...(withTime?{hour:'2-digit',minute:'2-digit',hourCycle:'h23'}:{})}:{dateStyle:'long',...(withTime?{timeStyle:'short'}:{})}),timeZone:'Asia/Baku'
});

export function bakuDateInput(value) {
 if (!value) return '';
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
  timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
 }).formatToParts(new Date(value)).map(({type,value})=>[type,value]));
 return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
}
