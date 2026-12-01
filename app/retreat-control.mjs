import {retreatCalendarEditor} from './retreat-calendar-editor.mjs';
import {languages} from './state.mjs';

const sections = {
 events: ['Мои ретриты','Retritlərim','My retreats'],
 participants: ['Участники','İştirakçılar','Participants'],
 programme: ['Программа','Proqram','Programme'],
 forms: ['Анкеты','Anketlər','Forms'],
 tasks: ['Задания','Tapşırıqlar','Assignments'],
 messages: ['Сообщения и объявления','Mesajlar və elanlar','Messages and announcements'],
 analytics: ['Сводка','İcmal','Overview']
};
const copy = {
 title: ['Управление ретритами','Retritlərin idarə edilməsi','Retreat Control Center'],
 loading: ['Проверяем доступ…','Giriş yoxlanılır…','Checking access…'],
 denied: ['Кабинет доступен основателю и наставникам назначенных групп.','Kabinet təsisçi və təyin olunmuş qrupların mentorları üçün əlçatandır.','The founder and assigned cohort mentors can access this workspace.'],
 unavailable: ['Не удалось загрузить кабинет. Попробуйте ещё раз.','Kabinet yüklənmədi. Yenidən cəhd edin.','The workspace could not load. Try again.'],
 retry: ['Повторить','Yenidən cəhd et','Try again'],

};

export const retreatControlTitle = copy.title;
export const retreatControlSection = id => Object.hasOwn(sections,id) ? id : 'events';

async function data(query) {
 const result = await query;
 if (result.error) throw result.error;
 return result.data;
}

export async function readRetreatControlAccess(client,user) {
 if (!user?.id || user.is_anonymous) return null;
 const [role, memberships] = await Promise.all([
  data(client.from('restart_school_roles').select('role').eq('user_id',user.id).maybeSingle()),
  data(client.from('restart_retreat_members').select('cohort_id').eq('user_id',user.id).eq('role','mentor'))
 ]);
 const founder = role?.role === 'owner';
 return founder || memberships.length ? {founder, hasCohorts: Boolean(memberships.length)} : null;
}

export async function retreatControlPage({outlet,client,user,lang,current,section,mount,esc}) {
 const index = Math.max(0,languages.indexOf(lang));
 const t = key => copy[key][index];
 async function load() {
  if (!current()) return;
  outlet.textContent=t('loading');
  try {
   const access = await readRetreatControlAccess(client,user);
   if (!current()) return;
   if (!access) {outlet.textContent=t('denied');return;}
   const nav = access.hasCohorts ? Object.entries(sections).map(([key,labels])=>
    '<a href="#retreat-mentor/'+key+'"'+(key===section?' aria-current="page"':'')+'>'+labels[index]+'</a>').join('') : '';
   const create = access.founder && section==='events' ? '<div data-calendar-editor></div>' : '';
   outlet.innerHTML=(nav?'<nav class="retreat-nav" aria-label="'+t('title')+'">'+nav+'</nav>':'')+
    create+'<section data-retreat-control-body></section>';
   if (create) void retreatCalendarEditor({outlet:outlet.querySelector('[data-calendar-editor]'),client,user,lang,current,esc});
   if (access.hasCohorts) mount(section,outlet.querySelector('[data-retreat-control-body]'));
  } catch {
   if (current()) outlet.innerHTML='<p role="alert">'+t('unavailable')+'</p><button type="button" data-retreat-retry>'+t('retry')+'</button>';
  }
 }

 outlet.onclick = event => {
  if (event.target.closest('[data-retreat-retry]')) void load();
 };
 await load();
}
