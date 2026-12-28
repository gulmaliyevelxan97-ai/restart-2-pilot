import {applySiteLanguage} from './retreat-copy.mjs?v=2026.12.19.12';
import {loadRetreatCalendar,retreatDateFormat,calendarPhase} from './app/retreat-calendar.mjs';
import {retreatLifecycle} from './app/retreat-phase.mjs';
import {bindRetreatOfficial,renderRetreatHeroClock} from './app/retreat-official.mjs';
import {publicCopy} from './app/public-copy.mjs';
import {mountGuestInquiry} from './app/guest-inquiry.mjs';
import {initRetreatUsage,updateRetreatUsage,trackRetreatUsage} from './app/retreat-usage.mjs';

const lang=['ru','az','en'].includes(new URL(location.href).searchParams.get('lang'))?new URL(location.href).searchParams.get('lang'):'ru';
const ui=applySiteLanguage(lang), c=publicCopy[lang], date=retreatDateFormat(lang,false), dateTime=retreatDateFormat(lang);
const element=id=>document.getElementById(id);
const text=(id,value)=>{if(element(id))element(id).textContent=value;};
const formatRange=e=>typeof date.formatRange==='function'?date.formatRange(new Date(e.starts_at),new Date(e.ends_at)):date.format(new Date(e.starts_at))+' — '+date.format(new Date(e.ends_at));
const localized={'hero-intro':'lead','participate-hero':'interest','open-app-hero':'app','hero-free':'noAccount','registration-title':'registration','registration-intro':'interestText','organizer-contact':'contact','notice-link':'nextNotice','footage-title':'footage','footage-note':'footageNote','footage-1':'footage1','footage-2':'footage2','reviews-title':'reviews','reviews-note':'reviewNote','faq-title':'faq'};
for(const [id,key] of Object.entries(localized))text(id,c[key]);
for(let i=1;i<=4;i++){text('faq-'+i,c['faq'+i]);text('answer-'+i,c['answer'+i]);}
document.querySelector('.practices li:nth-child(6) span').textContent={ru:'Осмысление своего опыта и формирование личных намерений.',az:'Öz təcrübəni dərk etmək və şəxsi niyyətlər formalaşdırmaq.',en:'Reflect on your experience and set personal intentions.'}[lang];
document.querySelectorAll('.review-media video').forEach((v,i)=>v.setAttribute('aria-label',c.review+' '+(i+1)));
document.querySelectorAll('.real-media:not(.review-media) video').forEach((v,i)=>v.setAttribute('aria-label',c['footage'+(i+1)]));
const videos=[...document.querySelectorAll('.real-media video')];
for(const video of videos)video.addEventListener('play',()=>videos.forEach(other=>{if(other!==video)other.pause();}));
for(const anchor of document.querySelectorAll('a[href^="./app/"],a[href^="./participants/"]')){
 const url=new URL(anchor.href);url.searchParams.set('lang',lang);anchor.href=url.href;
}
initRetreatUsage();
updateRetreatUsage({name:'site'},lang);
element('open-app-hero').addEventListener('click',()=>trackRetreatUsage('retreat_site_app_click'));
element('organizer-contact').addEventListener('click',()=>trackRetreatUsage('retreat_site_contact_click'));
element('participate-hero').addEventListener('click',()=>trackRetreatUsage('retreat_site_join_click'));

let stopClock, lastKey='', currentOffer, refreshing=false;
function showCountdown(event){
 const outlet=element('countdown');stopClock?.();outlet.hidden=!event;
 if(!event){outlet.replaceChildren();return;}
 outlet.innerHTML=renderRetreatHeroClock(lang,new Date(),event);
 const dispose=bindRetreatOfficial(outlet,lang,event);
 const obs=new MutationObserver(()=>{
  const link=outlet.querySelector('a[href="#retreat/after"]');if(link)link.href='./app/#retreat/after';
 });
 obs.observe(outlet,{childList:true,subtree:true});
 stopClock=()=>{dispose?.();obs.disconnect();};
}
async function readOffer(id){
 if(!id)return null;
 try{
  const base='https://lpsudmemxqkywkpixgae.supabase.co/rest/v1/restart_retreat_offers';
  const url=new URL(base);url.searchParams.set('event_id','eq.'+id);url.searchParams.set('select','price_azn,capacity,whatsapp_url');
  const r=await fetch(url,{headers:{apikey:'sb_publishable_TF8t3aEV8EJWoVVCyKKrFA_tLo_-0e0'},cache:'no-store',signal:AbortSignal.timeout(6000)});
  return r.ok?(await r.json())[0]??null:null;
 }catch{return null;}
}
function renderCalendar(events,offer){
 const {event,history,phase}=retreatLifecycle(events);
 const canApply=Boolean(event?.registration_open&&!event.preliminary&&phase==='registration');
 const offerPrice=offer?.price_azn==null?null:Number(offer.price_azn);
 const validPrice=offerPrice!==null&&Number.isFinite(offerPrice)&&offerPrice>=0;
 const key=JSON.stringify([event?.id,phase,event?.preliminary,canApply,offer]);
 text('edition-label',event?.title.replace(/^RESTART RETREAT\s*[—–-]\s*/i,'')||'BODY · MIND · SPIRIT');
 element('rebirth-info').hidden=true; // fixed historical offer remains archived, not advertised for new events
 element('programme-note').hidden=true;element('edition-dress').hidden=true;
 element('programme-link').hidden=!event;
 element('hero-facts').hidden=!event||!validPrice;
 text('hero-facts',validPrice?new Intl.NumberFormat(lang,{style:'currency',currency:'AZN'}).format(offerPrice):'');
 text('participate-hero',canApply?c.join:c.interest);
 element('next-title').hidden=!event;
 if(event){
  text('next-title',event.title);
  text('next-date',formatRange(event)+' · '+(event.preliminary?c.preliminary:ui.baku));
  text('schedule',[[ui.arrival,event.arrives_at],[ui.opening,event.starts_at],[ui.departure,event.ends_at]].map(([label,value])=>label+' — '+dateTime.format(new Date(value))).join('\n'));
  text('schedule-status',phase==='inProgress'?c.live:event.preliminary?ui.preliminary:c.full);
 }else{
  text('next-date',c.pending);text('schedule',c.pending);text('schedule-status','');
 }
 text('registration-intro',canApply?c.registrationText:phase==='inProgress'?c.liveText:event?c.closedText:c.interestText);
 text('registration-status',c.noAccount);
 const contact=element('organizer-contact');
 const wa=offer?.whatsapp_url;
 const validWa=typeof wa==='string'&&/^https:\/\/wa\.me\/[1-9][0-9]{7,14}$/.test(wa);
 contact.href=validWa?wa:'https://www.instagram.com/elxanaze001/';
 contact.textContent=validWa?({ru:'Написать организатору в WhatsApp',az:'WhatsApp-da təşkilatçıya yaz',en:'Contact the organizer on WhatsApp'}[lang]):c.contact;
 if(key!==lastKey){
  showCountdown(event||null);
  // Do not interrupt a visitor who is filling in the form.
  const root=element('public-inquiry');
  const form=root.querySelector('form');
  const dirty=form&&[...form.elements].some(input=>input.name&&((input.type==='checkbox'&&input.checked)||(input.type!=='checkbox'&&input.value)));
  if(!form||(!dirty&&!root.contains(document.activeElement))){
   mountGuestInquiry(root,{lang,labels:c,eventId:canApply?event.id:null,onEvent:trackRetreatUsage});
   lastKey=key;
  }
 }
 if(history.length)element('past-events').replaceChildren(...history.map(item=>{
  const article=document.createElement('article'), heading=document.createElement('h3'), day=document.createElement('p'),link=document.createElement('a');
  heading.textContent=item.title;day.textContent=formatRange(item);
  link.href='./app/?retreat='+encodeURIComponent(item.id)+'&lang='+lang+'#retreat';
  link.textContent=({ru:'Посмотреть ретрит',az:'Retritə bax',en:'View retreat'}[lang]);link.className='text-link';
  article.append(heading,day,link);return article;
 }));
}
const practiceGallery=element('practice-gallery'),galleryTools=document.querySelector('.gallery-tools');
if(practiceGallery&&galleryTools){
 const previous=galleryTools.querySelector('[data-gallery-prev]'),next=galleryTools.querySelector('[data-gallery-next]');
 const update=()=>{previous.disabled=practiceGallery.scrollLeft<=2;next.disabled=practiceGallery.scrollLeft+practiceGallery.clientWidth>=practiceGallery.scrollWidth-2;};
 const move=direction=>{const item=practiceGallery.querySelector('figure');const gap=parseFloat(getComputedStyle(practiceGallery).columnGap)||0;practiceGallery.scrollBy({left:direction*(item.getBoundingClientRect().width+gap),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 previous.onclick=()=>move(-1);next.onclick=()=>move(1);practiceGallery.addEventListener('scroll',update,{passive:true});addEventListener('resize',update);galleryTools.hidden=false;update();
}
async function refresh(){
 if(refreshing||document.hidden)return;refreshing=true;
 try{
  const events=await loadRetreatCalendar();const {event}=retreatLifecycle(events);currentOffer=await readOffer(event?.id);renderCalendar(events,currentOffer);
 }finally{refreshing=false;}
}
void refresh();addEventListener('focus',refresh);addEventListener('online',refresh);setInterval(refresh,60000);
addEventListener('pagehide',e=>{if(!e.persisted)stopClock?.();});
