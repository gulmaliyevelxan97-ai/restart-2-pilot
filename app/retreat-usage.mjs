// Consent-gated, aggregate RESTART RETREAT usage events. Never pass form or account data.
const id='G-RXVXZ1CV0P';
const key='restart.retreat.analytics.consent.v1';
const disabled='ga-disable-'+id;
const appPage=new URL('./',import.meta.url).href;
const sitePage=new URL('../',import.meta.url).href;
const page=()=>currentSection==='site'?sitePage:appPage;
const scope=()=>currentSection==='site'?'website':'retreat';
const langList=['ru','az','en'];
const publicSections=new Set(['site','overview','opening','preparation','programme','mentor','practices','practice','schedule']);
const allowedEvents=new Set(['retreat_visit','retreat_section_open','retreat_review_play','retreat_review_complete','retreat_push_click','retreat_push_enabled','retreat_push_disabled','retreat_install','retreat_preparation_click','retreat_site_app_click','retreat_site_contact_click','retreat_site_join_click','retreat_inquiry_sent']);
let consent=null, initialized=false, visited=false, lastSection='', currentSection='', language='ru', settings;
try{consent=localStorage.getItem(key);}catch{}
window[disabled]=consent!=='yes';
const copy={
 ru:['Конфиденциальность и статистика','Разрешишь анонимную статистику использования? Google Analytics получает данные о визите и устройстве и может сохранять cookies. Имена и ответы в формах не передаются. Выбор можно изменить внизу страницы.','Разрешить','Не сейчас','Статистика разрешена','Статистика отключена'],
 az:['Məxfilik və statistika','İstifadə statistikasına razılıq verirsiniz? Google Analytics ziyarət və cihaz məlumatlarını alır və kukilər saxlaya bilər. Adlar və forma cavabları göndərilmir. Seçimi səhifənin sonunda dəyişə bilərsiniz.','İcazə ver','İndi yox','Statistikaya icazə verilib','Statistika söndürülüb'],
 en:['Privacy and analytics','Allow usage analytics? Google Analytics receives visit and device data and may use cookies. Names and form answers are not sent. Change your preference at the bottom of the page.','Allow','Not now','Analytics allowed','Analytics is off']
};
function update(){
 if(!settings)return;
 const c=copy[language];
 settings.querySelector('summary').textContent=c[0];
 settings.querySelector('[data-note]').textContent=c[1];
 settings.querySelector('[data-allow]').textContent=c[2];
 settings.querySelector('[data-decline]').textContent=c[3];
 settings.querySelector('[role=status]').textContent=consent==='yes'?c[4]:c[5];
 settings.classList.toggle('retreat-analytics-pending',consent===null);
}
function start(){
 if(initialized||consent!=='yes')return;
 initialized=true;window[disabled]=false;
 const ref=(()=>{try{return new URL(document.referrer).origin;}catch{return '';}})();
 window.dataLayer=window.dataLayer||[];
 window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
 window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
 window.gtag('consent','update',{analytics_storage:'granted'});
 window.gtag('js',new Date());
 window.gtag('config',id,{send_page_view:false,page_location:page(),page_referrer:ref,page_title:'RESTART RETREAT',allow_google_signals:false,allow_ad_personalization_signals:false});
 const script=document.createElement('script');
 script.async=true;script.referrerPolicy='origin';script.src='https://www.googletagmanager.com/gtag/js?id='+id;
 document.head.append(script);
}
export function trackRetreatUsage(name,value){
 if(consent!=='yes'||!initialized||window[disabled]||!currentSection||!allowedEvents.has(name))return;
 const data={send_to:id,page_location:page(),page_title:'RESTART RETREAT',page_referrer:'',language,app_scope:scope(),retreat_section:currentSection};
 if(name==='retreat_review_play'||name==='retreat_review_complete'){
  if(!Number.isInteger(value)||value<1||value>20)return;
  data.review_number=value;
 }
 window.gtag('event',name,data);
}
function record(){
 if(consent!=='yes'||!currentSection)return;
 start();
 if(!visited){
  visited=true;
  window.gtag('event','page_view',{send_to:id,page_location:page(),page_title:'RESTART RETREAT',page_referrer:'',language,app_scope:scope()});
  trackRetreatUsage('retreat_visit');
 }
 if(lastSection!==currentSection){lastSection=currentSection;trackRetreatUsage('retreat_section_open');}
}
function choose(value){
 if(value!=='yes'&&value!=='no')return;
 consent=value;try{localStorage.setItem(key,value);}catch{}
 window[disabled]=value!=='yes'||!currentSection;
 if(initialized)window.gtag('consent','update',{analytics_storage:value==='yes'&&currentSection?'granted':'denied'});
 if(value==='yes')record();else lastSection='';
 settings.open=false;update();
}
export function updateRetreatUsage(route,lang){
 language=langList.includes(lang)?lang:'ru';
 const section=route.name==='retreat'?(route.id||'overview'):route.name;
 const wasPublic=Boolean(currentSection);
 currentSection=publicSections.has(section)?section:'';
 window[disabled]=consent!=='yes'||!currentSection;
 if(initialized&&consent==='yes'&&wasPublic!==Boolean(currentSection))window.gtag('consent','update',{analytics_storage:currentSection?'granted':'denied'});
 if(!currentSection){lastSection='';update();return;}
 update();record();
}
export function initRetreatUsage(){
 if(settings)return;
 settings=document.createElement('details');settings.className='retreat-analytics-consent';
 settings.innerHTML='<summary></summary><p data-note></p><div class="actions"><button type="button" class="cta" data-allow></button><button type="button" data-decline></button></div><p role="status"></p>';
 (document.querySelector('.release-footer')||document.querySelector('.footer'))?.before(settings);
 settings.open=consent===null;update();
 settings.querySelector('[data-allow]').addEventListener('click',()=>choose('yes'));
 settings.querySelector('[data-decline]').addEventListener('click',()=>choose('no'));
 document.addEventListener('click',event=>{
  if(!event.isTrusted)return;
  if(event.target.closest('[data-push-enable]'))trackRetreatUsage('retreat_push_click');
  if(event.target.closest('a[href="#retreat/preparation"]'))trackRetreatUsage('retreat_preparation_click');
 },true);
 for(const [type,name] of [['play','retreat_review_play'],['ended','retreat_review_complete']]){
  document.addEventListener(type,event=>{
   if(!event.target.matches?.('.retreat-review-video'))return;
   const index=[...document.querySelectorAll('.retreat-review-video')].indexOf(event.target);
   if(index>=0)trackRetreatUsage(name,index+1);
  },true);
 }
 window.addEventListener('appinstalled',()=>trackRetreatUsage('retreat_install'));
 window.addEventListener('storage',event=>{if(event.key===key&&event.newValue!==consent)choose(event.newValue==='yes'?'yes':'no');});
}
