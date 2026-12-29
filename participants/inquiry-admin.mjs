import {mountOwnerInquiryPush} from './owner-inquiry-push.mjs?v=2026.12.29.8';
import {retreatCalendarEditor} from '../app/retreat-calendar-editor.mjs';
import {mentorProgrammeEditor} from '../app/retreat-programme-editor.mjs';
import {loadRetreatCalendar} from '../app/retreat-calendar.mjs?v=2026.12.29.5';
const labels={
 ru:{title:'Заявки RESTART RETREAT',intro:'Заявки с публичного сайта. Подтверждайте место и оплату только после фактического согласования. Лимит учитывает подтверждённые заявки и участников с доступом к ретриту.',offer:'Условия будущего ретрита',choose:'Выберите ретрит',price:'Цена (AZN, необязательно)',capacity:'Общий лимит мест (необязательно)',whatsapp:'Подтверждённая ссылка WhatsApp (https://wa.me/…)',save:'Сохранить условия',refresh:'Обновить',noEvents:'Опубликуйте новый ретрит в календаре; затем здесь можно настроить условия.',empty:'Новых заявок нет.',error:'Не удалось загрузить или сохранить данные. Проверьте доступ и лимит мест.',saved:'Сохранено',interest:'Интерес к следующему ретриту',name:'Имя',email:'Email',status:'Статус',date:'Дата',pending:'На рассмотрении',confirmed:'Подтверждена',waitlist:'Лист ожидания',paid:'Оплачена',cancelled:'Отменена',completed:'Завершена',declined:'Отклонена',confirmPaid:'Подтвердить, что оплата фактически получена?',confirm:'Подтвердить изменение статуса?'},
 az:{title:'RESTART RETREAT müraciətləri',intro:'Açıq saytdan gələn müraciətlər. Yeri və ödənişi yalnız faktiki razılaşmadan sonra təsdiq edin. Limit təsdiqlənmiş müraciətləri və retritə girişi olan iştirakçıları əhatə edir.',offer:'Növbəti retritin şərtləri',choose:'Retriti seçin',price:'Qiymət (AZN, istəyə bağlı)',capacity:'Ümumi yer limiti',whatsapp:'Təsdiqlənmiş WhatsApp keçidi (https://wa.me/…)',save:'Şərtləri saxla',refresh:'Yenilə',noEvents:'Yeni retriti təqvimdə dərc edin, sonra burada şərtləri təyin edin.',empty:'Müraciət yoxdur.',error:'Məlumat yüklənmədi və ya saxlanmadı. Giriş hüququnu və yer limitini yoxlayın.',saved:'Saxlanıldı',interest:'Növbəti retritə maraq',name:'Ad',email:'E-poçt',status:'Status',date:'Tarix',pending:'Baxılır',confirmed:'Təsdiqlənib',waitlist:'Gözləmə siyahısı',paid:'Ödənilib',cancelled:'Ləğv edilib',completed:'Tamamlanıb',declined:'Rədd edilib',confirmPaid:'Ödənişin faktiki alındığını təsdiq edirsiniz?',confirm:'Status dəyişikliyini təsdiq edirsiniz?'},
 en:{title:'RESTART RETREAT inquiries',intro:'Inquiries from the public website. Confirm attendance and payment only after actual agreement. Capacity includes confirmed inquiries and admitted participants.',offer:'Upcoming retreat details',choose:'Select retreat',price:'Price (AZN, optional)',capacity:'Total capacity (optional)',whatsapp:'Confirmed WhatsApp link (https://wa.me/…)',save:'Save details',refresh:'Refresh',noEvents:'Publish a new retreat in the calendar to configure its details here.',empty:'No inquiries.',error:'Unable to load or save. Check access and capacity.',saved:'Saved',interest:'Interest in the next retreat',name:'Name',email:'Email',status:'Status',date:'Date',pending:'Pending review',confirmed:'Confirmed',waitlist:'Waitlist',paid:'Paid',cancelled:'Cancelled',completed:'Completed',declined:'Declined',confirmPaid:'Confirm that payment was actually received?',confirm:'Confirm status change?'}
};
const phoneCopy={ru:['Телефон','Написать в WhatsApp','Позвонить','Если участник также получил кабинет по email, проверь дубликаты: контакты разных типов не объединяются без подтверждения.'],az:['Telefon','WhatsApp-da yaz','Zəng et','İştirakçı e-poçtla kabinet də alıbsa, təkrarları yoxla: müxtəlif əlaqə növləri təsdiqsiz birləşdirilmir.'],en:['Phone','Message on WhatsApp','Call','If a participant also has an email account, review duplicates: different contact types are not merged without confirmation.']};
const states=['pending','confirmed','waitlist','paid','cancelled','completed','declined'];
export function hideInquiryAdmin(){for(const id of ['guest-inquiry-admin','owner-calendar-admin','owner-programme-admin']){const root=document.getElementById(id);if(root){const clean=root.cloneNode(false);clean.hidden=true;root.replaceWith(clean);}}}
export async function mountInquiryAdmin(client,lang,current,user){
 hideInquiryAdmin();
 const root=document.getElementById('guest-inquiry-admin');if(!root)return;
 const {data:owner,error:roleError}=await client.rpc('restart_push_owner');if(roleError||owner!==true||!current())return;
 const c=labels[lang]||labels.ru, phoneLabels=phoneCopy[lang]||phoneCopy.ru;root.hidden=false;
 const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const calendar=document.getElementById('owner-calendar-admin');
 if(calendar&&user){calendar.hidden=false;void retreatCalendarEditor({outlet:calendar,client,user,lang,current,esc}).catch(()=>{if(current())calendar.textContent=c.error;});}
 const programme=document.getElementById('owner-programme-admin');
 if(programme&&user){programme.hidden=false;void mentorProgrammeEditor({outlet:programme,client,user,lang,current,esc}).catch(()=>{if(current())programme.textContent=c.error;});}
 const rosterCopy={ru:['Занято','Свободно','Участники с доступом','На рассмотрении','Лист ожидания','Оплачено','Последние 250 заявок выбранного события','Все / интерес к будущим датам'],az:['Dolu','Boş','Girişi olan iştirakçılar','Baxılır','Gözləmə siyahısı','Ödənilib','Seçilən tədbirin son 250 müraciəti','Hamısı / gələcək tarixlərə maraq'],en:['Occupied','Remaining','Admitted participants','Pending','Waitlist','Paid','Latest 250 inquiries for the selected event','All / future-date interest']}[lang]||[];
 let selected='',scope='event',busy=false;
 async function load(message=''){
  if(!current())return;
  root.innerHTML='<h3>'+c.title+'</h3><p>'+c.intro+'</p><button data-inquiry-refresh type="button">'+c.refresh+'</button><p role="status">'+esc(message)+'</p><div data-owner-inquiry-push></div><div data-offer></div><div data-roster></div><div data-inquiries></div>';
  root.querySelector('[data-inquiry-refresh]').onclick=()=>load();
  void mountOwnerInquiryPush({root:root.querySelector('[data-owner-inquiry-push]'),client,lang,current});
  try{
   const [events,offers]=await Promise.all([loadRetreatCalendar(),client.from('restart_retreat_offers').select('event_id,price_azn,capacity,whatsapp_url')]);
   if(!current())return;if(offers.error)throw Error('read');
   const future=events.filter(v=>Date.parse(v.ends_at)>Date.now());
   selected=events.some(e=>e.id===selected)?selected:future[0]?.id||events.at(-1)?.id||'';
   let request=client.from('restart_retreat_inquiries').select('id,event_id,full_name,email,phone,status,created_at').order('created_at',{ascending:false}).limit(250);
   if(scope==='event'&&selected)request=request.eq('event_id',selected);
   const [query,roster]=await Promise.all([request,selected?client.rpc('restart_retreat_roster_summary',{p_event:selected}):Promise.resolve({data:null})]);
   if(!current())return;if(query.error)throw Error('read');
   const summary=root.querySelector('[data-roster]');
   if(roster.data){const r=roster.data;summary.innerHTML='<h4>'+esc(c.capacity)+'</h4><p>'+rosterCopy.slice(0,6).map((label,i)=>esc(label)+': <strong>'+esc([r.occupied,r.remaining??'—',r.members,r.pending,r.waitlist,r.paid][i])+'</strong>').join(' · ')+'</p>';}
   else if(selected&&roster.error)summary.textContent=c.error;
   const filter=document.createElement('button');filter.type='button';filter.textContent=scope==='event'?rosterCopy[7]:c.choose;filter.onclick=()=>{scope=scope==='event'?'all':'event';void load();};summary.append(filter);

   const offer=root.querySelector('[data-offer]'),items=root.querySelector('[data-inquiries]');
   if(selected){
    const detail=offers.data.find(e=>e.event_id===selected)||{};
    offer.innerHTML='<details open><summary>'+c.offer+'</summary><form data-offer-form><label>'+c.choose+'<select name="event_id">'+events.slice().reverse().map(e=>'<option value="'+esc(e.id)+'"'+(e.id===selected?' selected':'')+'>'+esc(e.title+' · '+new Date(e.starts_at).toLocaleDateString(lang,{timeZone:'Asia/Baku'}))+'</option>').join('')+'</select></label><label>'+c.price+'<input name="price" type="number" min="0" max="9999999" step=".01" value="'+esc(detail.price_azn)+'"></label><label>'+c.capacity+'<input name="capacity" type="number" min="1" max="10000" step="1" value="'+esc(detail.capacity)+'"></label><label>'+c.whatsapp+'<input name="whatsapp" type="url" placeholder="https://wa.me/" value="'+esc(detail.whatsapp_url)+'"></label><button>'+c.save+'</button></form></details>';
    offer.querySelector('select').onchange=e=>{selected=e.target.value;scope='event';void load();};
    offer.querySelector('form').onsubmit=async e=>{
     e.preventDefault();if(busy)return;const f=new FormData(e.currentTarget),button=e.currentTarget.querySelector('button');busy=true;button.disabled=true;
     try{
      const url=String(f.get('whatsapp')||'').trim();
      if(url&&!/^https:\/\/wa\.me\/[1-9][0-9]{7,14}$/.test(url))throw Error('url');
      const payload={price_azn:f.get('price')===''?null:Number(f.get('price')),capacity:f.get('capacity')===''?null:Number(f.get('capacity')),whatsapp_url:url||null};
      const table=client.from('restart_retreat_offers');const result=offers.data.some(e=>e.event_id===selected)?await table.update(payload).eq('event_id',selected).select('event_id').single():await table.insert({event_id:selected,...payload});
      if(result.error)throw Error('save');await load(c.saved);
     }catch{if(current())root.querySelector('[role=status]').textContent=c.error;}finally{busy=false;button.disabled=false;}
    };
   }else offer.textContent=c.noEvents;
   const contact=row=>{
    if(typeof row.phone==='string'&&/^\+[1-9][0-9]{7,14}$/.test(row.phone)){
     const number=esc(row.phone);
     return '<p>'+esc(phoneLabels[0])+': '+number+'</p><p><a href="https://wa.me/'+number.slice(1)+'" target="_blank" rel="noopener noreferrer">'+esc(phoneLabels[1])+'</a> · <a href="tel:'+number+'">'+esc(phoneLabels[2])+'</a></p>';
    }
    return '<p>'+esc(row.email||'—')+'</p>';
   };
   const rows=query.data;
   const counts=Object.fromEntries(states.map(s=>[s,rows.filter(r=>r.status===s).length]));
   items.innerHTML='<p>'+esc(rosterCopy[6])+'</p><p>'+esc(phoneLabels[3])+'</p><p>'+states.map(s=>esc(c[s])+': '+counts[s]).join(' · ')+'</p>'+(rows.length?rows.map(row=>'<article class="guest-inquiry-row"><strong>'+esc(row.full_name)+'</strong>'+contact(row)+'<p>'+esc(events.find(e=>e.id===row.event_id)?.title||c.interest)+' · '+esc(new Date(row.created_at).toLocaleDateString(lang,{timeZone:'Asia/Baku'}))+'</p><form data-row="'+esc(row.id)+'" data-original="'+esc(row.status)+'"><label>'+c.status+'<select name="status">'+states.map(s=>'<option value="'+s+'"'+(row.status===s?' selected':'')+'>'+c[s]+'</option>').join('')+'</select></label><button>'+c.save+'</button></form></article>').join(''):'<p>'+c.empty+'</p>');
   items.querySelectorAll('form').forEach(form=>form.onsubmit=async e=>{
    e.preventDefault();if(busy)return;const status=new FormData(form).get('status');
    if(status===form.dataset.original)return;
    if(!confirm(status==='paid'?c.confirmPaid:c.confirm))return;
    busy=true;form.querySelector('button').disabled=true;
    try{const result=await client.from('restart_retreat_inquiries').update({status}).eq('id',form.dataset.row).eq('status',form.dataset.original).select('id,status').single();if(result.error||result.data?.status!==status)throw Error('save');await load(c.saved);}
    catch{if(current())root.querySelector('[role=status]').textContent=c.error;}finally{busy=false;form.querySelector('button').disabled=false;}
   });
  }catch{if(current())root.querySelector('[role=status]').textContent=c.error;}
 }
 await load();
 if(current()&&location.hash==='#guest-inquiry-admin')root.scrollIntoView({block:'start'});
}
