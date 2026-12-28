import {applySiteLanguage} from './retreat-copy.mjs?v=2026.12.19.12';
import {loadRetreatCalendarSnapshot,readRetreatOffer,retreatDateFormat,calendarPhase} from './app/retreat-calendar.mjs?v=2026.12.29.5';
import {retreatLifecycle,isJanuaryRetreat} from './app/retreat-phase.mjs?v=2026.12.29.5';
import {bindRetreatOfficial,renderRetreatHeroClock} from './app/retreat-official.mjs';
import {publicCopy} from './app/public-copy.mjs?v=2026.12.29.7';
import {mountGuestInquiry} from './app/guest-inquiry.mjs?v=2026.12.29.7';
import {initRetreatUsage,updateRetreatUsage,trackRetreatUsage} from './app/retreat-usage.mjs';

const lang=['ru','az','en'].includes(new URL(location.href).searchParams.get('lang'))?new URL(location.href).searchParams.get('lang'):'ru';
const ui=applySiteLanguage(lang), c=publicCopy[lang], date=retreatDateFormat(lang,false), dateTime=retreatDateFormat(lang);
const element=id=>document.getElementById(id);
const text=(id,value)=>{if(element(id))element(id).textContent=value;};
const formatRange=e=>typeof date.formatRange==='function'?date.formatRange(new Date(e.starts_at),new Date(e.ends_at)):date.format(new Date(e.starts_at))+' — '+date.format(new Date(e.ends_at));
const localized={'hero-intro':'lead','participate-hero':'interest','open-app-hero':'app','hero-free':'noAccount','registration-title':'registration','registration-intro':'interestText','notice-link':'nextNotice','footage-title':'footage','footage-note':'footageNote','footage-1':'footage1','footage-2':'footage2','reviews-title':'reviews','reviews-note':'reviewNote','faq-title':'faq'};
for(const [id,key] of Object.entries(localized))text(id,c[key]);
const loading={ru:['Обновляем календарь…','Загружаем форму заявки…','Написать организатору в WhatsApp','Личный кабинет (по желанию)','Галерея практик, листайте влево и вправо','Разделы ретрита','Информация о сайте'],az:['Təqvim yenilənir…','Müraciət forması yüklənir…','WhatsApp-da təşkilatçıya yaz','Şəxsi kabinet (istəyə bağlı)','Praktikalar qalereyası, sola və sağa sürüşdür','Retrit bölmələri','Sayt haqqında məlumat'],en:['Updating calendar…','Loading inquiry form…','Contact the organizer on WhatsApp','Personal account (optional)','Practice gallery, swipe left and right','Retreat sections','Site information']}[lang];
text('next-date',loading[0]);text('schedule',loading[0]);text('registration-intro',loading[0]);text('registration-status',c.noAccount);text('inquiry-loading',loading[1]);text('organizer-contact',loading[2]);text('participant-link',loading[3]);
element('practice-gallery')?.setAttribute('aria-label',loading[4]);
document.querySelector('header nav')?.setAttribute('aria-label',loading[5]);
document.querySelector('footer nav')?.setAttribute('aria-label',loading[6]);
document.querySelectorAll('#practice-gallery figure').forEach(f=>{const img=f.querySelector('img'),caption=f.querySelector('figcaption');if(img&&caption)img.alt=caption.textContent.trim();});

for(let i=1;i<=4;i++){text('faq-'+i,c['faq'+i]);text('answer-'+i,c['answer'+i]);}
document.querySelector('.practices li:nth-child(5) span').textContent={ru:'Практика с огнём. Индивидуальный огненный массаж — отдельно, по желанию и при соблюдении мер безопасности.',az:'Odla praktika. Fərdi od masajı ayrıca, könüllü və təhlükəsizlik qaydaları ilə.',en:'A fire practice. Individual fire massage is separate and optional, subject to safety measures.'}[lang];
document.querySelector('.practices li:nth-child(7) span').textContent={ru:'Музыка, караоке, духовные танцы, общение и секретная программа.',az:'Musiqi, karaoke, ruhani rəqslər, ünsiyyət və gizli proqram.',en:'Music, karaoke, spiritual dance, connection and a secret programme.'}[lang];
document.querySelector('.practices li:nth-child(6) span').textContent={ru:'Осмысление своего опыта и формирование личных намерений.',az:'Öz təcrübəni dərk etmək və şəxsi niyyətlər formalaşdırmaq.',en:'Reflect on your experience and set personal intentions.'}[lang];
document.querySelectorAll('.review-media video').forEach((v,i)=>v.setAttribute('aria-label',c.review+' '+(i+1)));
document.querySelectorAll('.real-media:not(.review-media) video').forEach((v,i)=>v.setAttribute('aria-label',c['footage'+(i+1)]));
const videos=[...document.querySelectorAll('.real-media video, #hero-video')];
const heroVideo=element('hero-video');
const authentic={ru:'Кадры с прошедшего ретрита RESTART',az:'Əvvəlki RESTART retritindən kadrlar',en:'Footage from a previous RESTART retreat'}[lang];
heroVideo?.setAttribute('aria-label',authentic);text('hero-media-caption',authentic);
for(const video of videos)video.addEventListener('play',()=>videos.forEach(other=>{if(other!==video)other.pause();}));
for(const anchor of document.querySelectorAll('a[href^="./app/"],a[href^="./participants/"]')){
 const url=new URL(anchor.href);url.searchParams.set('lang',lang);anchor.href=url.href;
}
initRetreatUsage();
updateRetreatUsage({name:'site'},lang);
element('open-app-hero').addEventListener('click',()=>trackRetreatUsage('retreat_site_app_click'));
element('organizer-contact').addEventListener('click',()=>trackRetreatUsage('retreat_site_contact_click'));
element('participate-hero').addEventListener('click',()=>trackRetreatUsage('retreat_site_join_click'));

let stopClock, lastKey='', currentOffer, refreshing=false,mountedEventId=undefined,clockKey='';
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
function renderCalendar(events,offer,status="online"){
 const {event,history,phase}=retreatLifecycle(events);
 const canApply=Boolean(event?.registration_open&&!event.preliminary&&phase==='registration');
 const jan=isJanuaryRetreat(event);
 const offerPrice=offer?.price_azn==null?null:Number(offer.price_azn);
 const validPrice=offerPrice!==null&&Number.isFinite(offerPrice)&&offerPrice>=0;
 const key=JSON.stringify([event?.id,phase,event?.preliminary,canApply,offer,status]);
 text('edition-label',jan?'BODY · MIND · SPIRIT':event?.title.replace(/^RESTART RETREAT\s*[—–-]\s*/i,'')||'BODY · MIND · SPIRIT');
 element('rebirth-info').hidden=true; // fixed historical offer remains archived, not advertised for new events
 element('programme-note').hidden=!jan;element('edition-dress').hidden=!jan;
 element('programme-link').hidden=!event;
 element('hero-facts').hidden=!event||!validPrice;
 text('hero-facts',validPrice?new Intl.NumberFormat(lang,{style:'currency',currency:'AZN'}).format(offerPrice)+(jan?' · '+({ru:'2 дня · ночёвка по желанию',az:'2 gün · gecələmək istəyə bağlıdır',en:'2 days · optional overnight stay'}[lang]):''):'');
 const validCapacity=Number.isInteger(offer?.capacity)&&offer.capacity>0;
 element('event-capacity').hidden=!event||!validCapacity;
 text('event-capacity',validCapacity?({ru:'Всего мест: ',az:'Ümumi yer sayı: ',en:'Total places: '}[lang])+offer.capacity:'');
 text('participate-hero',canApply?c.join:c.interest);
 element('next-title').hidden=!event;
 if(event){
  text('next-title',event.title);
  text('next-date',formatRange(event)+' · '+(event.preliminary?c.preliminary:ui.baku));
  text('schedule',[[ui.arrival,event.arrives_at],[ui.opening,event.starts_at],[ui.departure,event.ends_at]].map(([label,value])=>label+' — '+dateTime.format(new Date(value))).join('\n'));
  text('schedule-status',phase==='inProgress'?c.live:event.preliminary?ui.preliminary:({ru:'Место проведения организатор сообщит после подтверждения участия.',az:'İştirak təsdiqləndikdən sonra təşkilatçı məkanı bildirəcək.',en:'The organizer will share the venue after participation is confirmed.'}[lang]));
 }else{
  const missing=status==='unavailable'?({ru:'Календарь временно недоступен',az:'Təqvim müvəqqəti əlçatan deyil',en:'Calendar temporarily unavailable'}[lang]):c.pending;
  text('next-date',missing);text('schedule',missing);text('schedule-status','');
 }
 text('registration-intro',status==='unavailable'?({ru:'Не удалось обновить календарь. Свяжись с организатором или попробуй снова позже.',az:'Təqvim yenilənmədi. Təşkilatçı ilə əlaqə saxla və ya sonra yenidən yoxla.',en:'Unable to refresh the calendar. Contact the organizer or try again later.'}[lang]):canApply?c.registrationText:phase==='inProgress'?c.liveText:event?c.closedText:c.interestText);
 text('registration-status',status==='cached'?({ru:'Показаны последние полученные данные. Уточни условия у организатора.',az:'Son alınan məlumatlar göstərilir. Şərtləri təşkilatçıdan dəqiqləşdir.',en:'Showing last received data. Confirm details with the organizer.'}[lang]):c.noAccount);
 const contact=element('organizer-contact');
 const wa=offer?.whatsapp_url||'https://wa.me/994519006050';
 const validWa=typeof wa==='string'&&/^https:\/\/wa\.me\/[1-9][0-9]{7,14}$/.test(wa);
 contact.href=validWa?wa:'https://www.instagram.com/elxanaze001/';
 element('instagram-contact').hidden=!validWa;
 contact.textContent=validWa?({ru:'Написать организатору в WhatsApp',az:'WhatsApp-da təşkilatçıya yaz',en:'Contact the organizer on WhatsApp'}[lang]):c.contact;
 const newClockKey=JSON.stringify([event?.id,event?.starts_at,event?.ends_at,event?.preliminary,phase]);
 if(clockKey!==newClockKey){showCountdown(event&&!event.preliminary?event:null);clockKey=newClockKey;}
 // Rebuild only if the target changes. Draft details survive, but new-event consent is explicit.
 const root=element('public-inquiry');
 const target=canApply?event.id:null;
 if(key!==lastKey){
  const old=root.querySelector('form');
  if(!old||mountedEventId!==target){
   if(old?.querySelector('button[type=submit]')?.disabled===true)return;
   const draft=old?Object.fromEntries(new FormData(old)):{};
   if(status==='unavailable'&&!old){root.textContent=({ru:'Форма временно недоступна.',az:'Forma müvəqqəti əlçatan deyil.',en:'Form temporarily unavailable.'}[lang]);}
   else{
    mountGuestInquiry(root,{lang,labels:c,eventId:target,onEvent:trackRetreatUsage});
    if(old&&draft.name){root.querySelector('[name=name]').value=draft.name;root.querySelector('[name=phone]').value=draft.phone||'';root.querySelector('[data-inquiry-message]').textContent=({ru:'Дата или условия обновились. Проверь их перед отправкой.',az:'Tarix və ya şərtlər yeniləndi. Göndərməzdən əvvəl yoxla.',en:'Date or details changed. Review them before submitting.'}[lang]);}
    mountedEventId=target;
   }
  }
  lastKey=key;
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
  const snapshot=await loadRetreatCalendarSnapshot();const {event}=retreatLifecycle(snapshot.events);
  currentOffer=await readRetreatOffer(event?.id);renderCalendar(snapshot.events,currentOffer,snapshot.status);
 }finally{refreshing=false;}
}
void refresh();addEventListener('focus',refresh);addEventListener('online',refresh);setInterval(refresh,60000);
addEventListener('pagehide',e=>{if(!e.persisted)stopClock?.();});
