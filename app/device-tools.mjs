// Local-only plans and portable journal/practice backup. Never includes authentication,
// invitation, payment, push or guest-inquiry credentials.
import {catalog} from './content.mjs';
import {languages,dateKey,shiftDate,fromDateKey} from './state.mjs';
const planKey='restart.retreat.continuity.v1';
const idPattern=/^[a-f0-9-]{36}$/i;
const dayValid=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'));
const ids=new Map(catalog.map(p=>[p.id,p]));
const rotations=['meditation','yoga','breathing','mobility','recovery','strength'];
const tr=(lang,items)=>items[Math.max(0,languages.indexOf(lang))];
function readPlan(storage=globalThis.localStorage){try{const p=JSON.parse(storage.getItem(planKey));return [7,14,30].includes(p?.days)&&dayValid(p.start)?p:null;}catch{return null;}}
export function continuityPlan(start,days){
 if(!dayValid(start)||![7,14,30].includes(days))return [];
 return Array.from({length:days},(_,i)=>({date:dateKey(shiftDate(fromDateKey(start),i)),practice:rotations[i%rotations.length]}));
}
export function renderContinuity(lang,sessions=[],now=new Date(),storage=globalThis.localStorage){
 const l=(ru,az,en)=>tr(lang,[ru,az,en]), current=readPlan(storage),today=dateKey(now);
 const steps=current?continuityPlan(current.start,current.days):[];
 const completed=steps.filter(step=>sessions.some(s=>s.day===step.date&&s.practice===step.practice&&s.seconds>0)).length;
 const daily=steps.find(step=>step.date===today), item=ids.get(daily?.practice);
 const planMarkup=current?'<p>'+completed+' / '+current.days+' · '+l('завершено','tamamlanıb','completed')+'</p><progress max="'+current.days+'" value="'+completed+'"></progress>'+
  (item?'<p>'+l('Сегодня','Bu gün','Today')+' · '+tr(lang,item.title)+'</p><a class="button" href="#practice/'+item.id+'">'+l('Начать практику','Praktikaya başla','Start practice')+'</a>':'<p>'+l('Период плана завершён или ещё не начался.','Planın müddəti bitib və ya hələ başlamayıb.','The plan period has finished or has not started.')+'</p>'):'';
 return '<section class="panel" data-continuity><h2>'+l('Путь после ретрита','Retritdən sonrakı yol','The journey after retreat')+'</h2><p>'+l('Выбери 7, 14 или 30 дней коротких практик из существующего каталога. Пропускать дни можно.','Mövcud kataloqdan 7, 14 və ya 30 günlük qısa praktikaları seç. Günləri ötürmək olar.','Choose 7, 14 or 30 days of short practices from the existing catalogue. It is fine to skip days.')+'</p>'+planMarkup+'<form data-continuity-form><label>'+l('Продолжительность','Müddət','Duration')+'<select name="days">'+[7,14,30].map(n=>'<option value="'+n+'"'+(current?.days===n?' selected':'')+'>'+n+' '+l('дней','gün','days')+'</option>').join('')+'</select></label><button type="submit">'+l(current?'Начать новый план':'Начать план',current?'Yeni plana başla':'Plana başla',current?'Start a new plan':'Start plan')+'</button></form><p data-device-message role="status"></p></section>';
}
export function cleanBackup(input){
 if(input?.type!=='restart-device-backup'||input.version!==1||!Array.isArray(input.sessions)||!Array.isArray(input.journal)||input.sessions.length>10000||input.journal.length>10000)throw Error('invalid backup');
 const sessions=input.sessions.map(s=>{
  if(!idPattern.test(s?.id)||!ids.has(s.practice)||!dayValid(s.day)||!Number.isInteger(s.seconds)||s.seconds<0||s.seconds>ids.get(s.practice).minutes*60)throw Error('invalid session');
  return {id:s.id,practice:s.practice,day:s.day,seconds:s.seconds};
 });
 const journal=input.journal.map(j=>{
  if(!idPattern.test(j?.id)||!dayValid(j.date))throw Error('invalid entry');
  const entry={id:j.id,date:j.date};
  for(const f of ['mood','energy','wellbeing']){if(!['0','1','2','3'].includes(String(j[f]??'0')))throw Error('invalid scale');entry[f]=String(j[f]??'0');}
  for(const f of ['before','after','notes']){if(typeof(j[f]??'')!=='string'||(j[f]??'').length>2000)throw Error('invalid note');entry[f]=j[f]??'';}
  return entry;
 });
 return {sessions,journal};
}
export function mergeBackup(existing,backup){
 const clean=cleanBackup(backup);
 const merge=(old,added)=>{const result=new Map(old.map(x=>[x.id,x]));for(const item of added)if(!result.has(item.id))result.set(item.id,item);return [...result.values()];};
 return {sessions:merge(existing.sessions,clean.sessions),journal:merge(existing.journal,clean.journal)};
}
export function renderBackup(lang){
 const l=(ru,az,en)=>tr(lang,[ru,az,en]);
 return '<section class="panel" data-backup><h2>'+l('Резервная копия','Ehtiyat nüsxə','Device backup')+'</h2><p>'+l('Сохрани дневник и историю практик в личный файл. В файле есть личные записи — храни его в безопасности. Ничего не отправляется в интернет. При восстановлении существующие записи сохраняются.','Gündəliyi və məşq tarixçəsini şəxsi faylda saxla. Faylda şəxsi qeydlər var — onu təhlükəsiz saxla. İnternetə heç nə göndərilmir; bərpa zamanı mövcud qeydlər qorunur.','Save your journal and practice history in a private file. It contains personal notes; keep it secure. Nothing is uploaded. Import preserves existing records.')+'</p><button type="button" data-backup-export>'+l('Скачать копию','Nüsxəni endir','Download backup')+'</button><label>'+l('Восстановить из файла','Fayldan bərpa et','Restore from file')+'<input type="file" accept=".json,application/json" data-backup-file></label><p role="status" data-device-message></p></section>';
}
export function bindDeviceTools(root,{lang,repo,refresh}){
 const l=(ru,az,en)=>tr(lang,[ru,az,en]);
 const plan=root.querySelector('[data-continuity-form]');
 if(plan)plan.addEventListener('submit',e=>{
  e.preventDefault();e.stopPropagation();const n=Number(new FormData(plan).get('days'));if(![7,14,30].includes(n))return;
  try{localStorage.setItem(planKey,JSON.stringify({days:n,start:dateKey()}));refresh();}
  catch{plan.parentElement.querySelector('[data-device-message]').textContent=l('Не удалось сохранить план.','Plan saxlanmadı.','Unable to save the plan.');}
 });
 const panel=root.querySelector('[data-backup]');if(!panel)return;
 const msg=panel.querySelector('[data-device-message]');
 panel.querySelector('[data-backup-export]').onclick=()=>{
  const s=repo.read(), data={type:'restart-device-backup',version:1,sessions:s.sessions,journal:s.journal};const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const uri=URL.createObjectURL(blob),a=document.createElement('a');a.href=uri;a.download='restart-device-backup-'+dateKey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(uri),1000);
 };
 panel.querySelector('[data-backup-file]').onchange=async e=>{
  const file=e.target.files?.[0];if(!file)return;
  try{if(file.size>10*1024*1024)throw Error('too large');const input=JSON.parse(await file.text()),merged=mergeBackup(repo.read(),input);const before=repo.read();repo.write(merged);
   msg.textContent=repo.available?l('Добавлено записей: ','Əlavə edilən qeydlər: ','Records added: ')+((merged.sessions.length-before.sessions.length)+(merged.journal.length-before.journal.length)):l('Браузер не смог сохранить данные.','Brauzer məlumatları saxlaya bilmədi.','The browser could not save the data.');
  }catch{msg.textContent=l('Файл не подходит. Данные не изменены.','Fayl uyğun deyil. Məlumatlar dəyişməyib.','Invalid backup. No data changed.');}finally{e.target.value='';}
 };
}
