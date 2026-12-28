import {retreatCalendarEditor} from '../app/retreat-calendar-editor.mjs';
import {loadRetreatCalendar} from '../app/retreat-calendar.mjs';
const labels={
 ru:{title:'Заявки RESTART RETREAT',intro:'Заявки с публичного сайта. Подтверждайте место и оплату только после фактического согласования. Лимит учитывает только заявки этого раздела, не отдельные приглашения.',offer:'Условия будущего ретрита',choose:'Выберите ретрит',price:'Цена (AZN, необязательно)',capacity:'Лимит мест по заявкам (необязательно)',whatsapp:'Подтверждённая ссылка WhatsApp (https://wa.me/…)',save:'Сохранить условия',refresh:'Обновить',noEvents:'Опубликуйте новый ретрит в календаре; затем здесь можно настроить условия.',empty:'Новых заявок нет.',error:'Не удалось загрузить или сохранить данные. Проверьте доступ и лимит мест.',saved:'Сохранено',interest:'Интерес к следующему ретриту',name:'Имя',email:'Email',status:'Статус',date:'Дата',pending:'На рассмотрении',confirmed:'Подтверждена',waitlist:'Лист ожидания',paid:'Оплачена',cancelled:'Отменена',completed:'Завершена',declined:'Отклонена',confirmPaid:'Подтвердить, что оплата фактически получена?',confirm:'Подтвердить изменение статуса?'},
 az:{title:'RESTART RETREAT müraciətləri',intro:'Açıq saytdan gələn müraciətlər. Yeri və ödənişi yalnız faktiki razılaşmadan sonra təsdiq edin. Limit yalnız bu bölmənin müraciətlərinə aiddir.',offer:'Növbəti retritin şərtləri',choose:'Retriti seçin',price:'Qiymət (AZN, istəyə bağlı)',capacity:'Müraciətlər üzrə yer limiti',whatsapp:'Təsdiqlənmiş WhatsApp keçidi (https://wa.me/…)',save:'Şərtləri saxla',refresh:'Yenilə',noEvents:'Yeni retriti təqvimdə dərc edin, sonra burada şərtləri təyin edin.',empty:'Müraciət yoxdur.',error:'Məlumat yüklənmədi və ya saxlanmadı. Giriş hüququnu və yer limitini yoxlayın.',saved:'Saxlanıldı',interest:'Növbəti retritə maraq',name:'Ad',email:'E-poçt',status:'Status',date:'Tarix',pending:'Baxılır',confirmed:'Təsdiqlənib',waitlist:'Gözləmə siyahısı',paid:'Ödənilib',cancelled:'Ləğv edilib',completed:'Tamamlanıb',declined:'Rədd edilib',confirmPaid:'Ödənişin faktiki alındığını təsdiq edirsiniz?',confirm:'Status dəyişikliyini təsdiq edirsiniz?'},
 en:{title:'RESTART RETREAT inquiries',intro:'Inquiries from the public website. Confirm attendance and payment only after actual agreement. Capacity covers this inquiry workflow, not separate invitations.',offer:'Upcoming retreat details',choose:'Select retreat',price:'Price (AZN, optional)',capacity:'Capacity for inquiries (optional)',whatsapp:'Confirmed WhatsApp link (https://wa.me/…)',save:'Save details',refresh:'Refresh',noEvents:'Publish a new retreat in the calendar to configure its details here.',empty:'No inquiries.',error:'Unable to load or save. Check access and capacity.',saved:'Saved',interest:'Interest in the next retreat',name:'Name',email:'Email',status:'Status',date:'Date',pending:'Pending review',confirmed:'Confirmed',waitlist:'Waitlist',paid:'Paid',cancelled:'Cancelled',completed:'Completed',declined:'Declined',confirmPaid:'Confirm that payment was actually received?',confirm:'Confirm status change?'}
};
const states=['pending','confirmed','waitlist','paid','cancelled','completed','declined'];
export function hideInquiryAdmin(){for(const id of ['guest-inquiry-admin','owner-calendar-admin']){const root=document.getElementById(id);if(root){const clean=root.cloneNode(false);clean.hidden=true;root.replaceWith(clean);}}}
export async function mountInquiryAdmin(client,lang,current,user){
 hideInquiryAdmin();
 const root=document.getElementById('guest-inquiry-admin');if(!root)return;
 const {data:owner,error:roleError}=await client.rpc('restart_push_owner');if(roleError||owner!==true||!current())return;
 const c=labels[lang]||labels.ru;root.hidden=false;
 const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const calendar=document.getElementById('owner-calendar-admin');
 if(calendar&&user){calendar.hidden=false;void retreatCalendarEditor({outlet:calendar,client,user,lang,current,esc}).catch(()=>{if(current())calendar.textContent=c.error;});}
 let selected='',busy=false;
 async function load(message=''){
  if(!current())return;
  root.innerHTML='<h3>'+c.title+'</h3><p>'+c.intro+'</p><button data-inquiry-refresh type="button">'+c.refresh+'</button><p role="status">'+esc(message)+'</p><div data-offer></div><div data-inquiries></div>';
  root.querySelector('[data-inquiry-refresh]').onclick=()=>load();
  try{
   const [events,query,offers]=await Promise.all([loadRetreatCalendar(),client.from('restart_retreat_inquiries').select('id,event_id,full_name,email,status,created_at').order('created_at',{ascending:false}).limit(250),client.from('restart_retreat_offers').select('event_id,price_azn,capacity,whatsapp_url')]);
   if(!current())return;if(query.error||offers.error)throw Error('read');
   const future=events.filter(v=>Date.parse(v.starts_at)>Date.now());
   selected=future.some(e=>e.id===selected)?selected:future[0]?.id||'';
   const offer=root.querySelector('[data-offer]'),items=root.querySelector('[data-inquiries]');
   if(selected){
    const detail=offers.data.find(e=>e.event_id===selected)||{};
    offer.innerHTML='<details open><summary>'+c.offer+'</summary><form data-offer-form><label>'+c.choose+'<select name="event_id">'+future.map(e=>'<option value="'+esc(e.id)+'"'+(e.id===selected?' selected':'')+'>'+esc(e.title+' · '+new Date(e.starts_at).toLocaleDateString(lang,{timeZone:'Asia/Baku'}))+'</option>').join('')+'</select></label><label>'+c.price+'<input name="price" type="number" min="0" max="9999999" step=".01" value="'+esc(detail.price_azn)+'"></label><label>'+c.capacity+'<input name="capacity" type="number" min="1" max="10000" step="1" value="'+esc(detail.capacity)+'"></label><label>'+c.whatsapp+'<input name="whatsapp" type="url" placeholder="https://wa.me/" value="'+esc(detail.whatsapp_url)+'"></label><button>'+c.save+'</button></form></details>';
    offer.querySelector('select').onchange=e=>{selected=e.target.value;void load();};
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
   const rows=query.data;
   const counts=Object.fromEntries(states.map(s=>[s,rows.filter(r=>r.status===s).length]));
   items.innerHTML='<p>'+states.map(s=>esc(c[s])+': '+counts[s]).join(' · ')+'</p>'+(rows.length?rows.map(row=>'<article class="guest-inquiry-row"><strong>'+esc(row.full_name)+'</strong><p>'+esc(row.email)+'</p><p>'+esc(events.find(e=>e.id===row.event_id)?.title||c.interest)+' · '+esc(new Date(row.created_at).toLocaleDateString(lang,{timeZone:'Asia/Baku'}))+'</p><form data-row="'+esc(row.id)+'" data-original="'+esc(row.status)+'"><label>'+c.status+'<select name="status">'+states.map(s=>'<option value="'+s+'"'+(row.status===s?' selected':'')+'>'+c[s]+'</option>').join('')+'</select></label><button>'+c.save+'</button></form></article>').join(''):'<p>'+c.empty+'</p>');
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
}
