import {retreatChecklist} from './retreat-preparation.mjs';
import {languages} from './state.mjs';
import {bakuDateInput,calendarPhase} from './retreat-calendar.mjs';

const copy={
 title:['Календарь ретритов','Retrit təqvimi','Retreat calendar'],
 name:['Название','Ad','Title'],
 arrive:['Прибытие','Gəliş','Arrival'],
 start:['Открытие','Açılış','Opening'],
 end:['Выезд','Yola düşmə','Departure'],
 prelim:['Предварительное время','İlkin vaxt','Provisional times'],
 publish:['Показывать на сайте','Saytda göstər','Publish on the site'],
 register:['Открыть регистрацию','Qeydiyyatı aç','Open registration'],
 save:['Сохранить','Saxla','Save'],
 create:['Новый ретрит','Yeni retrit','New retreat'],
 copy:['Копировать программу в черновик','Proqramı qaralama kimi köçür','Copy programme as a draft'],
 source:['Предыдущий ретрит','Əvvəlki retrit','Previous retreat'],
 ok:['Сохранено.','Saxlanıldı.','Saved.'],
 copied:['Пунктов скопировано','Köçürülən bəndlər','Sessions copied'],
 bad:['Проверьте даты, статус регистрации и наличие программы. Если данные изменились, откройте раздел заново.','Tarixləri, qeydiyyat statusunu və proqramı yoxlayın. Məlumat dəyişibsə, bölməni yenidən açın.','Check dates, registration status and programme. Reopen the section if the data changed.'],
 checklist:['Чек-лист подготовки','Hazırlıq siyahısı','Preparation checklist'],
 invitation:['Личная ссылка-приглашение','Şəxsi dəvət linki','Personal invitation link'],
 issue:['Создать ссылку','Link yarat','Create link'],
 copyLink:['Скопируйте ссылку и передайте участнику лично.','Linki kopyalayıb iştirakçıya şəxsən göndərin.','Copy the link and share it privately with the participant.'],
 history:['История ретритов','Retritlərin tarixçəsi','Retreat history'],
 time:['Все даты и время по Баку.','Tarixlər və saatlar Bakı vaxtı ilədir.','All dates and times are in Baku time.']
};

export async function retreatCalendarEditor({outlet,client,user,lang,current,esc}) {
 const t=key=>copy[key][Math.max(0,languages.indexOf(lang))];
 let busy=false;
 async function load(message='') {
  const {data:groups,error}=await client.from('restart_retreat_members')
   .select('cohort_id,restart_retreat_cohorts(title,admission_open)')
   .eq('user_id',user.id).eq('role','mentor');
  if (error) throw error;
  const records=groups.length?await client.from('restart_retreat_calendar')
   .select('*').in('cohort_id',groups.map(row=>row.cohort_id)).order('starts_at',{ascending:false}):{data:[]};
  if (records.error) throw records.error;
  if (!current()) return;
  const events=new Map(records.data.map(row=>[row.cohort_id,row]));
  const rows=[...groups].sort((a,b)=>(events.get(b.cohort_id)?.starts_at ?? '').localeCompare(events.get(a.cohort_id)?.starts_at ?? ''));
  const form=(group,event)=>'<form data-calendar-save data-id="'+esc(group?.cohort_id ?? '')+'" data-revision="'+(event?.revision ?? '')+'">'+
   '<label>'+t('name')+'<input name="title" required maxlength="160" value="'+esc(group?.restart_retreat_cohorts?.title ?? '')+'"></label>'+
   [['arrive','arrives_at'],['start','starts_at'],['end','ends_at']].map(([label,key])=>
    '<label>'+t(label)+'<input type="datetime-local" name="'+key+'" required value="'+bakuDateInput(event?.[key])+'"></label>').join('')+
   [['prelim',event?.preliminary ?? true],['publish',event?.published],['register',group?.restart_retreat_cohorts?.admission_open]].map(([key,checked])=>
    '<label class="check"><input type="checkbox" name="'+key+'"'+(checked?' checked':'')+'>'+t(key)+'</label>').join('')+
   '<button>'+t('save')+'</button></form>';
  const editor=group=>{
   const event=events.get(group.cohort_id);
   const previous=rows.filter(row=>row.cohort_id!==group.cohort_id && events.has(row.cohort_id) &&
    calendarPhase(events.get(row.cohort_id))==='ended');
   const makeCopy=event && Date.parse(event.arrives_at)>Date.now() && previous.length?
    '<form data-calendar-copy data-id="'+esc(group.cohort_id)+'"><label>'+t('source')+'<select name="source">'+
    previous.map(row=>'<option value="'+esc(row.cohort_id)+'">'+esc(bakuDateInput(events.get(row.cohort_id).starts_at).slice(0,10)+' · '+row.restart_retreat_cohorts.title)+'</option>').join('')+
    '</select></label><button>'+t('copy')+'</button></form>':'';
   const checklist=event?'<details><summary>'+t('checklist')+'</summary><form data-calendar-checklist data-id="'+esc(group.cohort_id)+'" data-revision="'+event.revision+'">'+
    Object.entries(retreatChecklist).map(([key,labels])=>'<fieldset><legend>'+labels[Math.max(0,languages.indexOf(lang))]+'</legend>'+
     languages.map((language,index)=>'<label>'+language.toUpperCase()+'<input name="'+key+'.'+language+'" maxlength="180" placeholder="'+
      esc(labels[index])+'" value="'+esc(event.checklist?.[key]?.[language] ?? '')+'"></label>').join('')+'</fieldset>').join('')+
    '<button>'+t('save')+'</button></form></details>':'';
   const invite=event && calendarPhase(event)!=='ended'?
    '<details><summary>'+t('invitation')+'</summary><form data-calendar-invite data-id="'+esc(group.cohort_id)+'"><label>Email<input required type="email" name="email" maxlength="254"></label><button>'+t('issue')+'</button><div data-invite-result></div></form></details>':'';
   return '<details><summary>'+esc((event?bakuDateInput(event.starts_at).slice(0,10)+' · ':'')+group.restart_retreat_cohorts.title)+'</summary>'+form(group,event)+makeCopy+checklist+invite+'</details>';
  };
  const ended=rows.filter(row=>events.has(row.cohort_id) && calendarPhase(events.get(row.cohort_id))==='ended');
  outlet.innerHTML='<section class="panel"><h2>'+t('title')+'</h2><p>'+t('time')+'</p>'+
   '<p role="status" data-calendar-status>'+esc(message)+'</p><details><summary>'+t('create')+'</summary>'+form()+'</details>'+
   rows.filter(row=>!ended.includes(row)).map(editor).join('')+
   (ended.length?'<h3>'+t('history')+'</h3>'+ended.map(editor).join(''):'')+'</section>';
 }
 outlet.addEventListener('submit',async event=>{
  const form=event.target;
  if (!form.matches('[data-calendar-save],[data-calendar-copy],[data-calendar-checklist],[data-calendar-invite]')) return;
  event.preventDefault();
  event.stopPropagation();
  if (busy || !current()) return;
  busy=true;
  form.querySelector('button').disabled=true;
  try {
   const fields=new FormData(form);
   const date=key=>fields.get(key)+':00+04:00';
   const copying=form.hasAttribute('data-calendar-copy');
   if (form.hasAttribute('data-calendar-invite')) {
    const bytes=crypto.getRandomValues(new Uint8Array(32));
    const token=Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
    const result=await client.rpc('restart_issue_retreat_invitation',{p_id:form.dataset.id,p_email:fields.get('email'),p_token:token});
    if (result.error) throw result.error;
    if (!current()) return;
    const output=form.querySelector('[data-invite-result]');
    output.innerHTML='<label>'+t('copyLink')+'<input type="text" readonly></label>';
    output.querySelector('input').value='https://gulmaliyevelxan97-ai.github.io/restart-2-pilot/participants/#invite='+token;
    output.querySelector('input').select();
    return;
   }
   if (form.hasAttribute('data-calendar-checklist')) {
    const checklist={};
    for (const [key,value] of fields) {
     if (!value.trim()) continue;
     const [item,language]=key.split('.');
     (checklist[item] ??= {})[language]=value.trim();
    }
    const result=await client.rpc('restart_save_retreat_checklist',{p_id:form.dataset.id,p_revision:Number(form.dataset.revision),p_checklist:checklist});
    if (result.error) throw result.error;
    await load(t('ok'));
    return;
   }
   const result=copying?
    await client.rpc('restart_copy_retreat_programme',{p_source:fields.get('source'),p_target:form.dataset.id}):
    await client.rpc('restart_manage_retreat_calendar',{
     p_id:form.dataset.id || null,p_title:fields.get('title'),p_arrives:date('arrives_at'),
     p_starts:date('starts_at'),p_ends:date('ends_at'),p_preliminary:fields.has('prelim'),
     p_published:fields.has('publish'),p_registration:fields.has('register'),p_revision:Number(form.dataset.revision) || null
    });
   if (result.error) throw result.error;
   await load(copying?t('copied')+' · '+result.data:t('ok'));
  } catch {
   if (current()) outlet.querySelector('[data-calendar-status]').textContent=t('bad');
  } finally {
   busy=false;
   form.querySelector('button').disabled=false;
  }
 });
 try { await load(); } catch { if (current()) outlet.textContent=t('bad'); }
}
