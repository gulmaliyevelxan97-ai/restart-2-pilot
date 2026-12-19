import {calendarPhase,retreatDateFormat,novemberRetreat} from './retreat-calendar.mjs';
import {schoolTimeZone} from './booking-calendar.mjs';
import {languages} from './state.mjs';

const openingDay='2026-11-28';
const closingDay='2026-11-29';
const arrivalTime='15:00';
const openingTime='16:00';
const closingTime='14:00';

const bakuInstant=(day,time)=>day+'T'+time+':00+04:00';

export const retreatStart=bakuInstant(openingDay,openingTime);
export const retreatEnd=bakuInstant(closingDay,closingTime);

const sessions=[
 ['WHITE',openingDay,[
  [arrivalTime,"Прибытие участников","İştirakçıların gəlişi","Participant arrival"],
  [openingTime,"Официальное открытие","Rəsmi açılış","Official opening"],
  ["16:15","Йога","Yoqa","Yoga"],
  ["17:00","Sound Healing","Sound Healing","Sound Healing"],
  ["18:00","Рефлексия","Düşüncə vaxtı","Reflection"],
  ["18:10","Лёгкий перекус","Yüngül qəlyanaltı","Light snack"],
  ["18:30","BBQ и общение","Manqal və ünsiyyət","BBQ and conversation"],
  ["20:30","Отдых и смена одежды","İstirahət və geyim dəyişikliyi","Rest and change of clothes"]
 ]],
 ['BLACK',openingDay,[
  ["21:00","Открытие","Açılış","Opening"],
  ["21:10","Дыхание дракона","Əjdaha nəfəsi","Dragon Breath",["Только после подтверждения безопасности организатором.","Yalnız təşkilatçı təhlükəsizliyi təsdiqlədikdən sonra.","Subject to the organiser’s safety approval."]],
  ["21:40","Круг откровенности","Səmimi söhbət dairəsi","Sharing circle"],
  ["22:10","Свобода движения","Hərəkət azadlığı","Freedom of movement"],
  ["22:30","Вечерняя медитация","Axşam meditasiyası","Evening meditation"],
  ["22:50","Круг благодарности","Minnətdarlıq dairəsi","Gratitude circle"],
  ["23:00","Свободное время и отдых","Sərbəst vaxt və istirahət","Free time and rest"]
 ]],
 ['REBIRTH',closingDay,[
  ["09:00","Пробуждение","Oyanış","Wake-up"],
  ["09:30","Утренняя медитация","Səhər meditasiyası","Morning meditation"],
  ["10:00","Завтрак","Səhər yeməyi","Breakfast"],
  ["11:00","Свободное время","Sərbəst vaxt","Free time"],
  ["13:30","Сбор личных вещей","Şəxsi əşyaların yığılması","Pack personal belongings"],
  [closingTime,"Выезд","Yola düşmə","Departure"]
 ]]
];

const copy={
 programme:['Официальная программа','Rəsmi proqram','Official programme'],
 timeZone:['Время Баку','Bakı vaxtı','Baku time'],
 countdown:['До начала твоего RESTART осталось','Retritin başlamasına qalıb','Time until the retreat starts'],
 inProgress:['RESTART НАЧАЛСЯ','RESTART BAŞLADI','RESTART HAS BEGUN'],
 startedMessage:['Твоё путешествие к себе начинается здесь','Özünə doğru səyahətin burada başlayır','Your journey back to yourself begins here'],
 ended:['Ретрит завершён','Retrit başa çatıb','The retreat has ended'],
 days:['Дни','Gün','Days'],hours:['Часы','Saat','Hours'],minutes:['Минуты','Dəqiqə','Minutes'],seconds:['Секунды','Saniyə','Seconds'], after:['После ретрита','Retritdən sonra','After the retreat'],
 arrival:['Прибытие','Gəliş','Arrival'],
};

const languageIndex=lang=>Math.max(0,languages.indexOf(lang));

export function retreatOfficialClock(now=new Date(),event) {
 const start=event?.starts_at ?? retreatStart;
 const end=event?.ends_at ?? retreatEnd;
 const current=Number(now);
 if (current>=Date.parse(end)) return {phase:'ended'};
 if (current>=Date.parse(start)) return {phase:'inProgress'};
 const total=Math.max(0,Math.ceil((Date.parse(start)-current)/1000));
 return {phase:'countdown',days:Math.floor(total/86400),hours:Math.floor(total/3600)%24,
  minutes:Math.floor(total/60)%60,seconds:total%60};
}

const clockUnits=['days','hours','minutes','seconds'];

export function renderRetreatHeroClock(lang,now=new Date(),event) {
 const t=key=>copy[key][languageIndex(lang)];
 const clock=retreatOfficialClock(now,event);
 let content='<p>'+t(clock.phase)+'</p>';
 if (clock.phase==='countdown') content+='<div class="retreat-clock-grid">'+
  clockUnits.map(key=>'<div><strong data-clock-unit="'+key+'">'+String(clock[key]).padStart(2,'0')+'</strong><span>'+t(key)+'</span></div>').join('')+'</div>';
 if (clock.phase==='inProgress') content+='<p>'+t('startedMessage')+'</p>';
 if (clock.phase==='ended') content+='<a class="button" href="#retreat/after">'+t('after')+'</a>';
 return '<div class="retreat-clock" data-retreat-hero-clock data-phase="'+clock.phase+'" aria-live="off">'+content+'</div>';
}

function countdownText(lang,now) {
 const index=languageIndex(lang);
 const clock=retreatOfficialClock(now);
 if (clock.phase==='inProgress') return copy.inProgress[index]+' · '+copy.startedMessage[index];
 if (clock.phase!=='countdown') return copy[clock.phase][index];
 return copy.countdown[index]+' · '+clockUnits.map(key=>clock[key]+' '+copy[key][index]).join(' ');
}

export function renderRetreatOfficial(lang,{now=new Date(),summaryOnly=false}={}) {
 const index=languageIndex(lang);
 const t=key=>copy[key][index];
 const displayDay=new Intl.DateTimeFormat(languages[index],{day:'numeric',month:'long',year:'numeric',timeZone:schoolTimeZone});
 const label=day=>displayDay.format(new Date(day+'T12:00:00+04:00'));
 return '<section class="panel" aria-labelledby="retreat-official-title"><h2 id="retreat-official-title">'+t('programme')+'</h2>'+
  '<p><time datetime="'+retreatStart+'">'+label(openingDay)+' '+openingTime+'</time> – '+
  '<time datetime="'+retreatEnd+'">'+label(closingDay)+' '+closingTime+'</time> · '+t('timeZone')+'</p>'+
  (summaryOnly?'':'<p role="timer" aria-live="off" data-retreat-official-clock>'+countdownText(lang,now)+'</p>')+
  '<p>'+t('arrival')+' · '+label(openingDay)+' '+arrivalTime+'</p>'+
  (summaryOnly?'':
  sessions.map(([phase,day,items])=>'<section class="retreat-timeline retreat-timeline--'+phase.toLowerCase()+'"><h3>'+(phase==='REBIRTH'?'NEW BEGINNING':phase+' EXPERIENCE')+' · '+label(day)+'</h3><ol class="history">'+
   items.map(row=>'<li><time datetime="'+bakuInstant(day,row[0])+'">'+row[0]+'</time><div>'+
    row[index+1]+(row[4]?'<small>'+row[4][index]+'</small>':'')+'</div></li>').join('')+'</ol></section>') .join(''))+
  '</section>';
}

export function bindRetreatOfficial(outlet,lang,event) {
 const timer=outlet.querySelector('[data-retreat-official-clock]');
 let hero=outlet.querySelector('[data-retreat-hero-clock]');
 if (!timer && !hero) return;
 if (hero) {
  const interval=setInterval(()=>{
   if (!hero.isConnected) {clearInterval(interval);return;}
   const now=new Date();
   const clock=retreatOfficialClock(now,event);
   if (hero.dataset.phase!==clock.phase) {
    const parent=hero.parentElement;
    hero.outerHTML=renderRetreatHeroClock(lang,now,event);
    hero=parent.querySelector('[data-retreat-hero-clock]');
   } else if (clock.phase==='countdown') {
    for (const node of hero.querySelectorAll('[data-clock-unit]')) node.textContent=String(clock[node.dataset.clockUnit]).padStart(2,'0');
   }
   if (clock.phase==='ended') clearInterval(interval);
  },1000);
  return ()=>clearInterval(interval);
 }
 const now=new Date();
 timer.textContent=countdownText(lang,now);
 if (retreatOfficialClock(now).phase==='ended') return;
 const interval=setInterval(()=>{
  if (!timer.isConnected) {clearInterval(interval);return;}
  const now=new Date();
  timer.textContent=countdownText(lang,now);
  if (retreatOfficialClock(now).phase==='ended') clearInterval(interval);
 },1000);
 return ()=>clearInterval(interval);
}

export function renderRetreatCalendarEvent(lang,event,{programme=false}={}) {
 const index=languageIndex(lang);
 if (!event) return '<p class="muted">'+['Календарь пока недоступен.','Təqvim hazırda əlçatan deyil.','The calendar is currently unavailable.'][index]+'</p>';
 if (programme && event.id===novemberRetreat) return renderRetreatOfficial(lang);
 const date=retreatDateFormat(lang);
 const statuses={
  registration:['Регистрация открыта','Qeydiyyat açıqdır','Registration open'],
  preparation:['Подготовка к ретриту','Retritə hazırlıq','Preparing for the retreat'],
  inProgress:['Ретрит проходит','Retrit davam edir','Retreat underway'],
  ended:copy.ended
 };
 const heading=statuses[calendarPhase(event)][index];
 const prelim=event.preliminary?'<small>'+['Время предварительное','Saatlar ilkindir','Provisional times'][index]+'</small>':'';
 const rows=[
  ['arrives_at',copy.arrival[index]],
  ['starts_at',['Открытие','Açılış','Opening'][index]],
  ['ends_at',['Выезд','Yola düşmə','Departure'][index]]
 ];
 return '<section class="panel"><h2>'+heading+'</h2>'+prelim+
  '<dl>'+rows.map(([key,label])=>'<dt>'+label+'</dt><dd>'+date.format(new Date(event[key]))+'</dd>').join('')+'</dl>'+
  '<small>'+copy.timeZone[index]+'</small>'+
  (programme && event.title==='RESTART RETREAT — REBIRTH EXPERIENCE'?'<p>'+['Порядок практик остаётся сюрпризом.','Praktikaların ardıcıllığı sürpriz olaraq qalır.','The order of practices remains a surprise.'][index]+'</p>':programme?'<p>'+['Опубликованная программа доступна в кабинете участника.','Dərc edilmiş proqram iştirakçı kabinetindədir.','The published programme is available in the participant account.'][index]+'</p><a class="button" href="https://gulmaliyevelxan97-ai.github.io/restart-2-pilot/participants/">'+['Кабинет участника','İştirakçı kabineti','Participant account'][index]+'</a>':'')+
  '</section>';
}
