const copy={
 ru:['Дневник','Письмо себе','Моё намерение','Итоговая рефлексия','Запись видите только вы.','Сохранить','Удалить','Сохранено','Не удалось сохранить. Если вы редактировали запись на другом устройстве, откройте этот раздел заново.','Удалить эту запись?'],
 az:['Gündəlik','Özümə məktub','Niyyətim','Yekun düşüncələr','Qeydi yalnız siz görə bilərsiniz.','Saxla','Sil','Saxlanıldı','Saxlamaq mümkün olmadı. Qeydi başqa cihazda redaktə etmisinizsə, bu bölməni yenidən açın.','Bu qeyd silinsin?'],
 en:['Journal','Letter to myself','My intention','Final reflection','Only you can see this entry.','Save','Delete','Saved','Could not save. If you edited this note on another device, reopen this section.','Delete this entry?']
};
const kinds=['journal','letter','intention','reflection'];

export function addPrivateNotes(group,{client,cohort,user,lang,current}) {
 const t=copy[lang]??copy.ru;
 const details=document.createElement('details');
 const summary=document.createElement('summary');
 summary.textContent=t[0]+' · '+t[1];
 details.append(summary);
 group.append(details);
 let loaded=false;
 details.addEventListener('toggle',async()=>{
  if(!details.open || loaded || !current()) return;
  loaded=true;
  const {data,error}=await client.from('restart_retreat_private_notes').select('kind,content,revision').eq('cohort_id',cohort).eq('user_id',user);
  if(!current() || !details.isConnected) return;
  if(error){loaded=false;summary.textContent=t[8];return;}
  summary.textContent=t[0]+' · '+t[1];
  const description=document.createElement('p');
  description.textContent=t[4];
  details.append(description);
  for(const [index,kind] of kinds.entries()){
   let row=data.find(item=>item.kind===kind);
   const form=document.createElement('form');
   const label=document.createElement('label');
   label.textContent=t[index];
   const field=document.createElement('textarea');
   field.rows=4;
   field.maxLength=12000;
   field.value=row?.content??'';
   label.append(field);
   const save=document.createElement('button');
   save.textContent=t[5];
   const remove=document.createElement('button');
   remove.type='button';
   remove.textContent=t[6];
   remove.hidden=!row;
   const status=document.createElement('p');
   status.setAttribute('role','status');
   form.append(label,save,remove,status);
   details.append(form);
   const table=()=>client.from('restart_retreat_private_notes');
   const match=query=>query.eq('cohort_id',cohort).eq('user_id',user).eq('kind',kind).eq('revision',row.revision);
   form.onsubmit=async event=>{
    event.preventDefault();
    if(!current() || !field.value.trim() || save.disabled) return;
    save.disabled=true;
    try{
     const request=row?match(table().update({content:field.value})):table().insert({cohort_id:cohort,kind,content:field.value});
     const result=await request.select('kind,content,revision').single();
     if(!current()) return;
     if(result.error){status.textContent=t[8];return;}
     row=result.data;
     remove.hidden=false;
     status.textContent=t[7];
    }finally{save.disabled=false;}
   };
   remove.onclick=async()=>{
    if(!row || !current() || save.disabled || !confirm(t[9])) return;
    save.disabled=true;
    try{
     const result=await match(table().delete()).select('kind').single();
     if(!current()) return;
     if(result.error){status.textContent=t[8];return;}
     row=undefined;
     field.value='';
     remove.hidden=true;
     status.textContent='';
    }finally{save.disabled=false;}
   };
  }
 });
}
