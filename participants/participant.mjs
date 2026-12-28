import {mountInquiryAdmin,hideInquiryAdmin} from './inquiry-admin.mjs?v=2026.12.29.5';
import {mountRebirthAdmin,hideRebirthAdmin} from './rebirth-push-admin.mjs';
import {addPrivateNotes} from './private-notes.mjs';
import {notifications} from './notifications.mjs?v=2026.12.01.4';
import {participantLanguage,localize,translateParticipant} from './locale.mjs?v=2026.12.01.5';
import {retreatOfficialClock} from '../app/retreat-official.mjs';
import {renderRetreatPreparation,bindRetreatPreparation} from '../app/retreat-preparation.mjs';
import {loadRetreatCalendar,currentRetreat,calendarPhase,retreatDateFormat,retreatStorage} from '../app/retreat-calendar.mjs?v=2026.12.29.5';
import {retreatLifecycle,usesWhiteFormat,isJanuaryRetreat} from '../app/retreat-phase.mjs?v=2026.12.29.5';
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm';

const supabasePublicKey="sb_publishable_TF8t3aEV8EJWoVVCyKKrFA_tLo_-0e0";
const client=createClient('https://lpsudmemxqkywkpixgae.supabase.co',supabasePublicKey,{
 auth:{flowType:'pkce',detectSessionInUrl:false,storageKey:'restart.participant.staging.auth.v1'}
});
const {auth}=client;
const callback=new URL('./',location.href).href;
const confirmationHelp='Подтвердите email по ссылке из последнего письма RESTART, затем войдите с паролем, который создали. Если письма нет, проверьте «Спам» или отправьте письмо ещё раз.';
const el=id=>document.getElementById(id);
let language=participantLanguage();
function guestAccessCopy(){const copy={ru:['Свободный доступ','Пользуйтесь приложением без регистрации. Личный кабинет нужен только для персональных возможностей.','Открыть приложение без входа →'],az:['Sərbəst giriş','Tətbiqdən qeydiyyatsız istifadə edin. Şəxsi kabinet yalnız fərdi imkanlar üçündür.','Tətbiqi giriş etmədən aç →'],en:['Free access','Use the app without registration. A personal account is only needed for private features.','Open the app without signing in →']}[language];['guest-access-title','guest-access-note','guest-access-link'].forEach((id,i)=>el(id).textContent=copy[i]);}
guestAccessCopy();
el('participant-language').value=language;
translateParticipant(language);
const push=notifications({client,getLanguage:()=>language});
el('participant-language').onchange=()=>{
 language=el('participant-language').value;
 const localeUrl=new URL(location.href);if(localeUrl.searchParams.has('lang')){localeUrl.searchParams.set('lang',language);history.replaceState(history.state,'',localeUrl.href);}
 translateParticipant(language);
 guestAccessCopy();
 googleStatusCopy();
 renderEventHeader();
 renderMentorInviteCopy();
 if(!el('account').hidden){
  void auth.updateUser({data:{restart_language:language}});
  void refreshAccess(++accessRevision);
 }
};
const escape=value=>String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const notice=message=>{
 const status=el('status');
 status.textContent=localize(message,language);
 if(message) status.focus();
};

// The public announcement is informational, never a cohort or an invitation.
const announcedEdition = {
 title:'RESTART RETREAT — REBIRTH EXPERIENCE', arrives_at:'2026-12-26T14:00:00+04:00',
 starts_at:'2026-12-26T16:00:00+04:00', ends_at:'2026-12-27T12:00:00+04:00', preliminary:false
};
const announcementOnly={ru:'Личные приглашения на этот ретрит организатор отправит отдельно.',az:'Bu görüş üçün şəxsi dəvətləri təşkilatçı ayrıca göndərəcək.',en:'The organizer will send personal invitations for this retreat separately.'};
const previewCopy={
 ru:['Что вас ждёт','Йога, медитация, шавасана и живое звучание ханга, тибетских поющих чаш и других шаманских музыкальных инструментов, чайная церемония, «Дыхание дракона» (добровольный индивидуальный массаж огнём при соблюдении мер безопасности), рефлексия года, намерение на новый год, FREEDOM, совместный завтрак и секретная программа. Стоимость — 70 AZN. Два дня, ночёвка по желанию.','Наденьте удобную белую одежду или возьмите её с собой. Второй комплект не нужен.','Приложение открыто без регистрации. Персональная ссылка нужна только для закрытых возможностей личного кабинета.'],
 az:['Sizi nə gözləyir?','Yoqa, meditasiya, şavasana və hanq, Tibet səs kasaları, digər şaman musiqi alətlərinin canlı sədaları, çay mərasimi, «Əjdaha nəfəsi» (təhlükəsizlik qaydalarına əməl etməklə könüllü fərdi od masajı), ilin yekunlarına nəzər, yeni il üçün niyyət, FREEDOM, birgə səhər yeməyi və gizli proqram. Qiymət — 70 AZN. İki gün, gecələmək istəyə bağlıdır.','Rahat ağ geyimdə gəlin və ya onu özünüzlə gətirin. İkinci dəst lazım deyil.','Tətbiq qeydiyyatsız açıqdır. Fərdi keçid yalnız şəxsi kabinetin qapalı imkanları üçün lazımdır.'],
 en:['What to expect','Yoga, meditation, shavasana with live handpan, Tibetan singing bowls and other shamanic musical instruments, tea ceremony, Dragon Breath (optional individual fire massage subject to safety measures), year-end reflection, intention setting, FREEDOM, shared breakfast and a secret programme. Price: 70 AZN. Two days, overnight stay optional.','Wear comfortable white clothing or bring it with you. No second outfit is needed.','The app is open without registration. A personal access link is only required for private account features.']
};
function renderPublicPreview(event, phase){
 const preview=el('retreat-preview');
 preview.hidden=!event || phase==='ended' || (!isJanuaryRetreat(event)&&(Date.parse(event.starts_at)!==Date.parse(announcedEdition.starts_at) || event.title!==announcedEdition.title));
 if(preview.hidden) return;
 ['preview-title','preview-practice','preview-dress','preview-access'].forEach((id,i)=>{
  el(id).textContent=isJanuaryRetreat(event)&&i===1?({ru:'Йога, медитация, шавасана, звукотерапия, чайная церемония, FREEDOM и духовные танцы. Два дня, ночёвка по желанию.',az:'Yoqa, meditasiya, şavasana, səs terapiyası, çay mərasimi, FREEDOM və ruhani rəqslər. İki gün, gecələmək istəyə bağlıdır.',en:'Yoga, meditation, shavasana, sound therapy, tea ceremony, FREEDOM and spiritual dance. Two days, overnight stay optional.'}[language]):previewCopy[language][i];
 });
}
const calendarPromise=loadRetreatCalendar();
let featuredRetreat;
const eventCopy={
 ru:{arrives:'Прибытие',starts:'Открытие',ends:'Завершение',baku:'время Баку',provisional:'время предварительное',pending:'Даты появятся после публикации организатором.',countdown:'До открытия',units:['дн.','ч.','мин.','с.']},
 az:{arrives:'Gəliş',starts:'Açılış',ends:'Yekun',baku:'Bakı vaxtı',provisional:'vaxt ilkin olaraq göstərilib',pending:'Tarixlər təşkilatçı dərc etdikdən sonra görünəcək.',countdown:'Açılışa qalıb',units:['gün','saat','dəq.','san.']},
 en:{arrives:'Arrival',starts:'Opening',ends:'End',baku:'Baku time',provisional:'provisional times',pending:'Dates will appear once published by the organizer.',countdown:'Until opening',units:['d','h','min','s']}
};
function updateRetreatCountdown(){
 if(!featuredRetreat||featuredRetreat.preliminary) return;
 const clock=retreatOfficialClock(new Date(),featuredRetreat);
 if(clock.phase==='ended') renderPublicPreview(featuredRetreat,clock.phase);
 const active=clock.phase==='countdown';
 const text=eventCopy[language];
 const countdown=el('participant-countdown');
 countdown.hidden=!active;
 if(active){
  countdown.textContent=text.countdown+' · '+['days','hours','minutes','seconds']
   .map((unit,index)=>clock[unit]+' '+text.units[index]).join(' ');
 }
 el('participant-phase').textContent=localize(active?'Подготовка к ретриту':clock.phase==='ended'?'Ретрит завершён':'Ретрит проходит',language);
}
function renderEventHeader(){
 const event=featuredRetreat;
 const text=eventCopy[language];
 const dateFormatter=retreatDateFormat(language);
 el('participant-edition').textContent=isJanuaryRetreat(event)?'RESTART RETREAT · '+retreatDateFormat(language,false).format(new Date(event.starts_at)):event?.title.replace(/^RESTART RETREAT\s*[—–-]\s*/i,'') || 'RESTART RETREAT';
 renderPublicPreview(event,event && calendarPhase(event));
 const access=el('event-access-status');
 access.hidden=event!==announcedEdition;
 access.textContent=access.hidden?'':announcementOnly[language];
 el('event-times').textContent=event?
  [[text.arrives,event.arrives_at],[text.starts,event.starts_at],[text.ends,event.ends_at]]
   .map(([label,value])=>label+' '+dateFormatter.format(new Date(value)))
   .concat(text.baku,event.preliminary?[text.provisional]:[]).join(' · '):text.pending;
 updateRetreatCountdown();
}
void calendarPromise.then(events=>{
 featuredRetreat=retreatLifecycle(events).event;
 renderEventHeader();
 if(featuredRetreat && calendarPhase(featuredRetreat)!=='ended'){
  const timer=setInterval(()=>{
   updateRetreatCountdown();
   if(calendarPhase(featuredRetreat)==='ended') clearInterval(timer);
  },1000);
 }
});
let recovery=false;
const recoveryKey='restart.participant.recovery.user';
const invitationKey='restart.participant.pending-invitation.v1';
const invitationPattern=/^[a-f0-9]{64}$/;
let pendingInvitation;

function rememberInvitation(){
 const url=new URL(location.href);
 const candidate=new URLSearchParams(url.hash.slice(1)).get('invite');
 if(candidate!==null){
  if(!invitationPattern.test(candidate)) return;
  pendingInvitation=candidate;
  try{localStorage.setItem(invitationKey,candidate);}catch{}
  history.replaceState(null,'',url.pathname+url.search);
 }else{
  try{
   const saved=localStorage.getItem(invitationKey);
   if(invitationPattern.test(saved??'')) pendingInvitation=saved;
  }catch{}
 }
}
function forgetInvitation(){
 try{
  if(localStorage.getItem(invitationKey)===pendingInvitation) localStorage.removeItem(invitationKey);
 }catch{}
 pendingInvitation=undefined;
}
const oauthKey='restart.participant.oauth';
const oauthInvitationKey='restart.participant.oauth-invitation.v1';
function clearGoogleFlow(){
 sessionStorage.removeItem(oauthKey);
 sessionStorage.removeItem(oauthInvitationKey);
}
function googleStatusCopy(){
 const status=el('google-status'),button=el('google');
 const state=button.dataset.available;
 status.hidden=el('login').hidden||state==='true'||!state;
 status.textContent=state==='false'?({ru:'Вход через Google пока недоступен. Используйте вход по email.',az:'Google ilə giriş hələ əlçatan deyil. E-poçtla daxil olun.',en:'Google sign-in is not available yet. Sign in with email.'}[language]):({ru:'Не удалось проверить вход через Google. Попробуйте войти по email.',az:'Google ilə giriş yoxlanmadı. E-poçtla daxil olun.',en:'Could not check Google sign-in. Try signing in with email.'}[language]);
 el('sync-link').textContent=({ru:'Синхронизация личных записей',az:'Şəxsi qeydlərin sinxronizasiyası',en:'Sync personal records'}[language]);
 el('sync-link').href='../app/?lang='+language+'#profile';
}
async function configureGoogle(){
 try{
  const response=await fetch('https://lpsudmemxqkywkpixgae.supabase.co/auth/v1/settings',{
   headers:{apikey:supabasePublicKey},cache:'no-store'
  });
  if(!response.ok)throw Error('settings');
  if((await response.json()).external?.google===true){
   el('google').dataset.available='true';
   el('google').hidden=el('login').hidden;
  }else el('google').dataset.available='false';
 }catch{el('google').dataset.available='unknown';}
 googleStatusCopy();
}
el('google').onclick=async()=>{
 const button=el('google');
 button.disabled=true;
 try{
  // Pin the link to this tab so another invitation cannot replace it during the Google round trip.
  sessionStorage.setItem(oauthInvitationKey,pendingInvitation??'');
  sessionStorage.setItem(oauthKey,'google');
  const {error}=await auth.signInWithOAuth({
   provider:'google',options:{redirectTo:callback,scopes:'openid email profile',queryParams:{prompt:'select_account'}}
  });
  if(error) throw error;
 }catch{
  clearGoogleFlow();
  notice('Вход через Google не завершился. Повторите попытку или войдите через email.');
  button.disabled=false;
 }
};

let mentorInviteEvent=null;
const mentorInviteCopy={
 ru:['Приглашения','Укажите email участника. Ссылка действительна только для этого адреса.','Создать приглашение','Персональная ссылка','Скопировать ссылку','Приглашение готово. Отправьте его только этому участнику.','Не удалось создать приглашение. Проверьте адрес и доступ.','Ссылка скопирована.','Выделите ссылку и скопируйте её вручную.','Вы вошли как организатор. Создавайте личные приглашения выше.'],
 az:['Dəvətlər','İştirakçının e-poçt ünvanını daxil edin. Keçid yalnız həmin ünvan üçün etibarlıdır.','Dəvət yarat','Şəxsi keçid','Keçidi kopyala','Dəvət hazırdır. Yalnız həmin iştirakçıya göndərin.','Dəvət yaradılmadı. Ünvanı və giriş hüququnu yoxlayın.','Keçid kopyalandı.','Keçidi seçib əl ilə kopyalayın.','Təşkilatçı kimi daxil olmusunuz. Yuxarıda şəxsi dəvətlər yaradın.'],
 en:['Invitations','Enter the participant email. The link is valid only for this email address.','Create invitation','Personal link','Copy link','Invitation is ready. Send it only to this participant.','Could not create the invitation. Check the email and access.','Link copied.','Select and copy the link manually.','You are signed in as organizer. Create personal invitations above.']
};
function renderMentorInviteCopy(){
 const labels=mentorInviteCopy[language]||mentorInviteCopy.ru;
 el('mentor-invite-title').textContent=labels[0]+(mentorInviteEvent?' · '+mentorInviteEvent.title:'');
 el('mentor-invite-description').textContent=labels[1];el('mentor-invite-create').textContent=labels[2];el('mentor-invite-link-label').textContent=labels[3];el('mentor-invite-copy').textContent=labels[4];
}
function resetMentorInvite(){
 mentorInviteEvent=null;el('mentor-invitations').hidden=true;el('mentor-invite-result').hidden=true;el('mentor-invite-link').value='';el('mentor-invite-status').textContent='';el('mentor-invite-form').reset();
}
el('mentor-invite-form').addEventListener('submit',async e=>{
 e.preventDefault();const current=mentorInviteEvent;if(!current)return;
 const label=mentorInviteCopy[language]||mentorInviteCopy.ru;
 const button=el('mentor-invite-create');const form=e.currentTarget;const email=form.elements.email.value.trim().toLowerCase();
 button.disabled=true;el('mentor-invite-result').hidden=true;el('mentor-invite-link').value='';el('mentor-invite-status').textContent='';
 try{
  const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
  const {error}=await client.rpc('restart_issue_retreat_invitation',{p_id:current.id,p_email:email,p_token:token});
  if(error)throw error;if(mentorInviteEvent?.id!==current.id || el('account').hidden)return;
  const url=new URL('./',location.href);url.search='';url.hash='invite='+token;
  el('mentor-invite-link').value=url.href;el('mentor-invite-result').hidden=false;el('mentor-invite-status').textContent=label[5];form.reset();
 }catch{if(mentorInviteEvent?.id===current.id)el('mentor-invite-status').textContent=label[6];}
 finally{button.disabled=false;}
});
el('mentor-invite-copy').onclick=async()=>{
 const link=el('mentor-invite-link');if(!link.value||!mentorInviteEvent)return;
 const copy=mentorInviteCopy[language]||mentorInviteCopy.ru;
 try{await navigator.clipboard.writeText(link.value);el('mentor-invite-status').textContent=copy[7];}
 catch{link.focus();link.select();el('mentor-invite-status').textContent=copy[8];}
};

let accessRevision=0;
function show(mode){
 for(const id of ['gate','login','recover','recovery-code','password','account']){
  el(id).hidden=mode==='login'?!['gate','login','recover','recovery-code'].includes(id):id!==mode;
 }
 el('resend-confirmation').hidden=true;
 el('participant-nav').hidden=mode!=='account';
 if(mode!=='account'){hideRebirthAdmin();hideInquiryAdmin();resetMentorInvite();void push.sync(null);}
 el('register').hidden=mode!=='login'||!pendingInvitation;
 el('gate').hidden=mode!=='login'||Boolean(pendingInvitation);
 el('google').hidden=mode!=='login'||el('google').dataset.available!=='true';
 googleStatusCopy();
 el('invitation-note').hidden=mode!=='login'||!pendingInvitation;
 const revision=++accessRevision;
 el('retreat-access').textContent='';
 el('retreat-access').removeAttribute('aria-busy');
 if(mode==='account'){
  if(location.hash==='#notifications') el('notifications').scrollIntoView({block:'start'});
  void refreshAccess(revision);
 }
}

async function refreshAccess(revision){
 const target=el('retreat-access');
 const button=el('refresh-access');
 button.disabled=true;
 target.setAttribute('aria-busy','true');
 target.textContent='Проверяем доступ к ретриту…';
 try{
  const identity=await auth.getUser();
  if(identity.error || !identity.data.user) throw new Error('Authentication required');
  const account=identity.data.user;
  const user=account.id;
  el('participant-greeting').textContent=account.user_metadata?.full_name || 'RESTART RETREAT';
  void push.sync(account).catch(()=>{});
  void mountRebirthAdmin(client,language,()=>revision===accessRevision&&!el('account').hidden).catch(()=>{});
  void mountInquiryAdmin(client,language,()=>revision===accessRevision&&!el('account').hidden,account).catch(()=>{});

  let invitationRejected=false;
  if(pendingInvitation){
   const {error}=await client.rpc('restart_redeem_retreat_invitation',{p_token:pendingInvitation});
   if(revision!==accessRevision) return;
   if(error && error.code!=='42501') throw error;
   invitationRejected=Boolean(error);
   if(!error) forgetInvitation();
  }
  const membership=await client.from('restart_retreat_members').select('cohort_id,role').eq('user_id',user);
  if(revision!==accessRevision) return;
  if(membership.error) throw new Error('Access check failed');
  const cohorts=membership.data.filter(row=>row.role==='participant').map(row=>row.cohort_id);
  const mentorEvents=await calendarPromise;
  if(revision!==accessRevision)return;
  const upcomingMentor=currentRetreat(mentorEvents);
  const mentorAllowed=upcomingMentor && calendarPhase(upcomingMentor)!=='ended' && membership.data.some(row=>row.role==='mentor' && row.cohort_id===upcomingMentor.id);
  if(mentorAllowed){mentorInviteEvent=upcomingMentor;renderMentorInviteCopy();el('mentor-invitations').hidden=false;}
  else resetMentorInvite();
  const invitationProblem='Приглашение не принято. Если вы вошли с другим email, выйдите и снова откройте свою личную ссылку. Если адрес совпадает, попросите организатора проверить срок действия ссылки.';
  if(!cohorts.length){
   if(mentorAllowed){target.textContent=(mentorInviteCopy[language]||mentorInviteCopy.ru)[9];return;}
   target.textContent=localize(invitationRejected?invitationProblem:
    'Откройте личную ссылку-приглашение в этом браузере. Доступ к программе откроется автоматически после входа.',language);
   return;
  }
  const [programme,details,tasks]=await Promise.all([
   client.from('restart_retreat_programme_items')
    .select('cohort_id,title,description,starts_at,ends_at').in('cohort_id',cohorts).eq('published',true).order('starts_at').limit(100),
   client.from('restart_retreat_event_details').select('cohort_id,location').in('cohort_id',cohorts).eq('published',true),
   client.from('restart_retreat_assignments').select('cohort_id,title,instructions,due_at').in('cohort_id',cohorts).order('due_at')
  ]);
  if(revision!==accessRevision) return;
  if(programme.error) throw programme.error;
  const events=await calendarPromise;
  if(revision!==accessRevision) return;
  target.textContent='';
  if(invitationRejected){
   const problem=document.createElement('p');
   problem.textContent=localize(invitationProblem,language);
   target.append(problem);
  }
  const formatter=new Intl.DateTimeFormat(language,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Baku'});
  const order=[...events.map(event=>event.id).filter(id=>cohorts.includes(id)), ...cohorts.filter(id=>!events.some(event=>event.id===id))];
  for(const id of order){
   const event=events.find(row=>row.id===id);
   const group=document.createElement('section');
   const heading=document.createElement('h3');
   heading.textContent=event?formatter.format(new Date(event.starts_at))+' · '+event.title:'Программа ретрита';
   group.append(heading);
   if(event && calendarPhase(event)==='ended'){
    const archive=document.createElement('p');
    archive.textContent='История ретритов';
    group.append(archive);
   }
   const map=details.data?.find(row=>row.cohort_id===id && /^https:\/\/maps\.app\.goo\.gl\/[A-Za-z0-9]+(?:\?g_st=ac)?$/.test(row.location))?.location;
   if(map){
    const directions=document.createElement('a');
    directions.href=map;
    directions.target='_blank';
    directions.rel='noopener noreferrer';
    directions.textContent='Построить маршрут';
    group.append(directions);
   }
   if(event){
    const preparation=document.createElement('a');
    preparation.href='../app/?retreat='+id+'#retreat/preparation';
    preparation.textContent='Открыть подготовку в приложении';
    group.append(preparation);
   }
   const organisation=document.createElement('details');
   const checklistTitle=document.createElement('summary');
   checklistTitle.textContent='Организационный чек-лист';
   organisation.append(checklistTitle);
   const checklistBody=document.createElement('div');
   organisation.append(checklistBody);
   organisation.addEventListener('toggle',async()=>{
    if(!organisation.open || checklistBody.hasChildNodes()) return;
    const checklist=await client.rpc('restart_read_retreat_checklist',{p_id:id});
    if(revision!==accessRevision || !organisation.isConnected) return;
    if(checklist.error){
     checklistBody.textContent='Не удалось загрузить чек-лист. Закройте и снова откройте раздел.';
     organisation.addEventListener('toggle',()=>{if(!organisation.open) checklistBody.textContent='';},{once:true});
     return;
    }
    if(!checklist.data) return;
    const storage=retreatStorage(localStorage,{id:id+'.'+user});
    checklistBody.innerHTML=renderRetreatPreparation(language,escape,storage,false,checklist.data,usesWhiteFormat(event));
    bindRetreatPreparation(checklistBody,language,storage);
   });
   group.append(organisation);
   const forms=document.createElement('details');
   const formsLabel=document.createElement('summary');
   formsLabel.textContent=({ru:'Анкеты',az:'Anketlər',en:'Questionnaires'})[language];
   forms.append(formsLabel);
   group.append(forms);
   forms.addEventListener('toggle',async()=>{
    if(!forms.open || forms.childElementCount>1) return;
    const outlet=document.createElement('div');
    forms.append(outlet);
    const {retreatFormsPage}=await import('../app/retreat-forms.mjs');
    await retreatFormsPage({outlet,client,user:account,lang:language,esc:escape,participantCohort:id,
     current:()=>revision===accessRevision && forms.isConnected});
   });
   addPrivateNotes(group,{client,cohort:id,user,lang:language,current:()=>revision===accessRevision});
   const messages=document.createElement('details');
   const messagesLabel=document.createElement('summary');
   messagesLabel.textContent=localize('Сообщения наставника',language);
   if(!target.querySelector('#messages')) messages.id='messages';
   messages.append(messagesLabel);
   group.append(messages);
   messages.addEventListener('toggle',async()=>{
    if(!messages.open || messages.childElementCount>1) return;
    const outlet=document.createElement('div');
    messages.append(outlet);
    const {retreatConnectPage}=await import('../app/retreat-connect.mjs');
    await retreatConnectPage({outlet,client,user:account,lang:language,esc:escape,participantCohort:id,
     current:()=>revision===accessRevision && messages.isConnected});
   });

   const assigned=tasks.data?.filter(task=>task.cohort_id===id) ?? [];
   if(assigned.length){
    const taskHeading=document.createElement('h4');
    taskHeading.textContent=localize('Задания',language);
    if(!document.getElementById('tasks')) taskHeading.id='tasks';
    const taskList=document.createElement('ul');
    for(const task of assigned){
     const item=document.createElement('li');
     item.textContent=task.title+(task.due_at?' · '+formatter.format(new Date(task.due_at)):'');
     if(task.instructions){
      const description=document.createElement('p');
      description.textContent=task.instructions;
      item.append(description);
     }
     taskList.append(item);
    }
    group.append(taskHeading,taskList);
   }
   const items=programme.data.filter(item=>item.cohort_id===id);
   if(items.length){
    const list=document.createElement('ol');
    list.className='approved-timeline';
    const now=Date.now();
    const currentIndex=items.findLastIndex(item=>Date.parse(item.starts_at)<=now);
    const live=event && calendarPhase(event)==='inProgress';
    for(const [index,item] of items.entries()){
     const row=document.createElement('li');
     row.textContent=formatter.format(new Date(item.starts_at))+' · '+item.title;
     if(live && index===currentIndex && (!item.ends_at || Date.parse(item.ends_at)>now)) row.classList.add('active-session');
     if(live && index===currentIndex+1) row.classList.add('next-session');
     if(item.description){const description=document.createElement('p');description.textContent=item.description;row.append(description);}
     list.append(row);
    }
    group.append(list);
   }else{
    const empty=document.createElement('p');
    empty.textContent=localize('Доступ подтверждён. Программа занятий появится после публикации организатором.',language);
    group.append(empty);
   }
   target.append(group);
  }
  const upcoming=currentRetreat(events);
  if(upcoming && !cohorts.includes(upcoming.id) && calendarPhase(upcoming)!=='ended'){
   const hint=document.createElement('p');
   hint.textContent=localize('Для доступа к предстоящему ретриту откройте личную ссылку-приглашение. Ваш аккаунт RESTART уже готов.',language);
   target.prepend(hint);
  }
 }catch{
  if(revision===accessRevision) target.textContent='Не удалось проверить доступ. Нажмите «Обновить статус и программу», чтобы повторить.';
 }finally{
  if(revision===accessRevision){
   button.disabled=false;
   target.removeAttribute('aria-busy');
  }
 }
}
function openRecovery(session){
 if(!session?.user?.id) throw new Error('Missing recovery session');
 recovery=true;
 sessionStorage.setItem(recoveryKey,session.user.id);
 show('password');
 notice('Задайте новый пароль.');
}

function guard(id,operation){
 const form=el(id);
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=form.querySelector('button');
  if(button.disabled) return;
  button.disabled=true;
  try{await operation(Object.fromEntries(new FormData(form)));}
  catch{notice('Запрос не завершился. Проверьте соединение и повторите попытку.');}
  finally{button.disabled=false;}
 });
}

async function initialize(){
 const url=new URL(location.href);
 const code=url.searchParams.get('code');
 const fragment=new URLSearchParams(url.hash.slice(1));
 const failed=url.searchParams.has('error')||url.searchParams.has('error_code')||fragment.has('error')||
  fragment.has('error_code')||fragment.has('access_token')||fragment.has('refresh_token');
 if(code||failed){
  const google=sessionStorage.getItem(oauthKey)==='google';
  const pinnedInvitation=sessionStorage.getItem(oauthInvitationKey);
  if(google && pinnedInvitation!==null){
   pendingInvitation=invitationPattern.test(pinnedInvitation)?pinnedInvitation:undefined;
  }
  clearGoogleFlow();
  history.replaceState(null,'',url.pathname);
  if(failed){
   show('login');
   if(google){notice('Для первого входа выберите Google-аккаунт с адресом из приглашения. Также можно войти через email.');return;}
   el('resend-confirmation').hidden=false;
   if(fragment.get('type')==='signup' && fragment.has('access_token') && !fragment.has('error') && !fragment.has('error_code')){
    notice('После перехода по ссылке войдите с паролем, который вы создали при регистрации.');
   }else{
    notice('Ссылка устарела или уже использована. Если email уже подтверждён, войдите. Иначе запросите новое письмо подтверждения. Код восстановления вводится отдельно.');
   }
   return;
  }
  const flowId=url.searchParams.get('sb_flow_id');
  const {data,error}=await auth.exchangeCodeForSession(code,flowId===null?undefined:{flowId});
  if(error && google){show('login');notice('Не удалось завершить вход через Google. Повторите его в этом браузере или войдите через email.');return;}
  if(error){show('login');el('resend-confirmation').hidden=false;notice('Если вы уже нажали ссылку в письме, попробуйте войти с паролем. Если email ещё не подтверждён, отправьте письмо повторно и откройте его в этом браузере.');return;}
  if(data.redirectType==='recovery') openRecovery(data.session);
  else {sessionStorage.removeItem(recoveryKey);show('account');notice('Вход выполнен.');}
  return;
 }
 const {data,error}=await auth.getSession();
 if(error) throw error;
 if(data.session && sessionStorage.getItem(recoveryKey)===data.session.user.id) {openRecovery(data.session);return;}
 sessionStorage.removeItem(recoveryKey);
 show(data.session?'account':'login');
 notice('');
}
function validName(name){
 return name.length>0 && name.length<=160 && !/[\u0000-\u001f\u007f-\u009f]/u.test(name);
}
guard('register',async ({firstName,lastName,email,password,confirmation,consent})=>{
 const name=firstName.trim()+' '+lastName.trim();
 if(!validName(firstName.trim()) || !validName(lastName.trim()) || !validName(name) || consent!=='yes'){
  notice('Проверьте имя, фамилию и согласие.');return;
 }
 if(password!==confirmation || Array.from(password).length<12 || new TextEncoder().encode(password).length>72){
  notice('Пароли должны совпадать. Допустимо от 12 символов и не более 72 байт.');return;
 }
 if(!pendingInvitation){show('login');notice('Чтобы создать аккаунт, откройте личное приглашение.');return;}
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pendingInvitation));
 const inviteHash=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
 clearGoogleFlow();
 const {data,error}=await auth.signUp({email,password,options:{emailRedirectTo:callback,data:{full_name:name,registration_data_consent_version:1,retreat_invite_hash:inviteHash}}});
 if(error){
  el('login').elements.email.value=email;
  notice(error.status===429?'Слишком много запросов. Подождите и проверьте последнее письмо.':
   'Не удалось создать аккаунт. Если вы уже регистрировались, войдите или восстановите пароль. Для нового аккаунта проверьте email из приглашения.');
  return;
 }
 el('register').reset();
 if(data.session){await auth.signOut({scope:'local'});show('login');notice('Регистрация временно недоступна. Обратитесь к организатору.');return;}
 el('login').elements.email.value=email;
 el('resend-confirmation').hidden=false;
 notice('Запрос на регистрацию принят. Откройте последнее письмо RESTART в этом браузере и подтвердите email. Затем войдите со своим паролем.');
});
guard('login',async ({email,password})=>{
 const {error}=await auth.signInWithPassword({email,password});
 if(error){
  if(error.code==='email_not_confirmed'){
   el('resend-confirmation').hidden=false;
   notice(confirmationHelp);
  }else if(error.status===429) notice('Слишком много попыток. Подождите перед повторным входом.');
  else if(error.code==='invalid_credentials'){
   el('recover').elements.email.value=email;
   notice('Email или пароль не совпадают. Проверьте, что используете данные регистрации. Если забыли пароль, нажмите «Восстановить пароль» и введите код из письма.');
  }else notice('Не удалось войти. Проверьте соединение и попробуйте снова.');
  return;
 }
 sessionStorage.removeItem(recoveryKey);
 el('login').reset();show('account');notice('');
});
el('resend-confirmation').onclick=async ()=>{
 const action=el('resend-confirmation');
 const email=el('login').elements.email;
 if(!email.reportValidity() || action.disabled) return;
 action.disabled=true;
 try{
  clearGoogleFlow();
  const {error}=await auth.resend({type:'signup',email:email.value.trim(),options:{emailRedirectTo:callback}});
  if(error){notice(error.status===429?'Письмо уже запрашивали недавно. Подождите и проверьте последнее письмо RESTART.':'Не удалось повторно отправить письмо. Попробуйте позже.');return;}
  notice('Если адрес ожидает подтверждения, на него придёт письмо RESTART. Откройте самую свежую ссылку в этом браузере.');
 }catch{
  notice('Не удалось отправить запрос. Проверьте соединение и попробуйте снова.');
 }finally{
  action.disabled=false;
 }
};
guard('recover',async ({email})=>{
 clearGoogleFlow();
 const {error}=await auth.resetPasswordForEmail(email,{redirectTo:callback});
 if(error){
  notice(error.status===429?'Запросы отправляются слишком часто. Подождите перед повтором и используйте последнее письмо.':'Не удалось отправить письмо. Попробуйте позже.');
  return;
 }
 el('recovery-code').elements.email.value=email;
 notice('Если аккаунт существует, письмо придёт на этот адрес. Введите код из письма. Если в письме только ссылка, откройте её в том же браузере.');
});
guard('recovery-code',async ({email,code})=>{
 if(!/^[0-9]{6,10}$/.test(code)) {notice('Введите код из последнего письма.');return;}
 const {data,error}=await auth.verifyOtp({email,token:code,type:'recovery'});
 if(error){notice(error.status===429?'Слишком много попыток. Подождите перед повтором.':'Код недействителен или истёк. Используйте код из самого свежего письма.');return;}
 el('recovery-code').reset();
 openRecovery(data.session);
});
guard('password',async ({password,confirmation})=>{
 if(!recovery) return;
 if(password!==confirmation||new TextEncoder().encode(password).length>72){notice('Пароли должны совпадать. Допустимо от 12 символов и не более 72 байт.');return;}
 const {error}=await auth.updateUser({password});
 if(error){notice('Не удалось сохранить пароль. Запросите новую ссылку или повторите попытку.');return;}
 const result=await auth.signOut({scope:'local'});
 if(result.error){notice('Пароль изменён. Закройте вкладку и войдите снова.');return;}
 recovery=false;sessionStorage.removeItem(recoveryKey);el('password').reset();show('login');notice('Пароль изменён. Войдите с новым паролем.');
});
window.addEventListener('hashchange',()=>{
 const requested=['#messages','#tasks','#programme'].includes(location.hash)?document.querySelector(location.hash):null;
 if(requested?.tagName==='DETAILS') requested.open=true;
 requested?.scrollIntoView({block:'start'});
 if(location.hash==='#notifications' && !el('account').hidden) void push.inbox();
});
el('refresh-access').onclick=()=>{
 if(!el('account').hidden && !el('refresh-access').disabled) void refreshAccess(++accessRevision);
};
el('logout').onclick=async ()=>{
 try {await push.deactivate();} catch {}
 const {error}=await auth.signOut({scope:'local'});
 if(error){notice('Не удалось завершить сеанс. Повторите попытку.');return;}
 forgetInvitation();
 sessionStorage.removeItem(recoveryKey);show('login');notice('Вы вышли из аккаунта.');
};
rememberInvitation();
void configureGoogle();
initialize().catch(()=>notice('Не удалось загрузить форму. Обновите страницу.'));
