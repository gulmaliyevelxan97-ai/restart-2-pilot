// Media copied byte-for-byte from the founder's approved RESTART school archive.
const media='./mentor-media/';
const labels={
 ru:{nunchaku:'Мастер владения нунчаками',sport:'Спортивный путь',trophy:'Эльхан Гюльмалыев с кубком и медалью на чемпионате',university:'Преподавание в университете',academic:'Преподаватель Академии физической культуры',academicBody:'Помимо RESTART, Эльхан преподаёт в вузе — в Академии физической культуры.',yoga:'Преподаватель йоги',bowl:'Эльхан Гюльмалыев с поющей чашей',workshops:'Тренинги и мастер-классы',group:'Групповое фото с участниками',talk:'Эльхан выступает перед участниками мастер-класса',outdoors:'Групповая практика на свежем воздухе',play:'Воспроизвести видео',pause:'Приостановить видео',areas:'Направления работы'},
 az:{nunchaku:'Nunçaku ustası',sport:'İdman yolu',trophy:'Elxan Gülmalıyev çempionatda kubok və medalla',university:'Universitetdə tədris fəaliyyəti',academic:'Bədən Tərbiyəsi Akademiyasının müəllimi',academicBody:'RESTART-dakı fəaliyyəti ilə yanaşı, Elxan ali təhsil müəssisəsində — Bədən Tərbiyəsi Akademiyasında dərs deyir.',yoga:'Yoqa müəllimi',bowl:'Elxan Gülmalıyev səs kasası ilə',workshops:'Təlimlər və ustad dərsləri',group:'İştirakçılarla qrup fotosu',talk:'Elxan ustad dərsinin iştirakçıları qarşısında çıxış edir',outdoors:'Açıq havada qrup məşqi',play:'Videonu oynat',pause:'Videonu dayandır',areas:'Fəaliyyət istiqamətləri'},
 en:{nunchaku:'Nunchaku master',sport:'Athletic background',trophy:'Elxan Gülmalıyev with a trophy and medal at the championship',university:'University teaching',academic:'Physical Education Academy instructor',academicBody:'Alongside RESTART, Elxan teaches in higher education at the Physical Education Academy.',yoga:'Yoga teacher',bowl:'Elxan Gülmalıyev with a singing bowl',workshops:'Training and masterclasses',group:'Group photo with participants',talk:'Elxan speaking to masterclass participants',outdoors:'Outdoor group practice',play:'Play video',pause:'Pause video',areas:'Areas of work'}
};
function photo(file,width,height,alt,linked=false){
 const url=media+file;
 const image='<img src="'+url+'" width="'+width+'" height="'+height+'" loading="lazy" decoding="async" alt="'+alt+'">';
 return '<figure class="mentor-photo">'+(linked?'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+image+'</a>':image)+'<figcaption>'+alt+'</figcaption></figure>';
}
function motion({poster,file,width,height,alt,title,c,primary=false}){
 return '<figure class="mentor-motion'+(primary?' mentor-motion--hero':'')+'"><div class="mentor-motion-frame" data-mentor-motion><img src="'+media+poster+'" width="'+width+'" height="'+height+'" alt="'+alt+'" '+(primary?'fetchpriority="high"':'loading="lazy"')+' decoding="async"><video data-src="'+media+file+'" poster="'+media+poster+'" muted playsinline loop preload="none" aria-hidden="true"></video></div><figcaption><span>'+title+'</span><button type="button" class="mentor-motion-toggle" data-mentor-video-toggle aria-label="'+c.play+'" title="'+c.play+'">▶</button></figcaption></figure>';
}
export function renderMentorPage({lang,t,tr,content}){
 const c=labels[lang]??labels.ru;
 const {history,background,teaching,pillars,work}=content;
 return `<a class="link back" href="#retreat">← ${t('retreatTab')}</a>
 <section class="mentor-hero mentor-hero--media" aria-labelledby="mentor-name">
 <div class="mentor-intro"><p class="eyebrow">${t('mentor')}</p><h1 id="mentor-name">Elxan Gülmalıyev</h1>
 <p class="mentor-role">${t('mentorRole')}</p>
 <ul class="mentor-credentials"><li>${tr(background[0])}</li><li>${c.academic}</li><li>${tr(background[2])}</li></ul>
 <div class="actions"><a class="button" href="https://www.instagram.com/elxanaze001/" target="_blank" rel="noopener noreferrer">Instagram · @elxanaze001</a></div></div>
 ${motion({poster:'founder-nunchaku-first-frame.webp',file:'founder-portrait.mp4',width:540,height:960,alt:'Elxan Gülmalıyev · '+c.nunchaku,title:c.nunchaku,c,primary:true})}
 </section>
 <div class="mentor-details">
 <section class="panel"><h2>${t('mentorStory')}</h2><p>${tr(history)}</p></section>
 <section class="panel mentor-feature" aria-labelledby="mentor-sport"><div><h2 id="mentor-sport">${c.sport}</h2><ul class="mentor-achievements">${background.map(item=>'<li>'+tr(item)+'</li>').join('')}</ul></div>${photo('founder-championship.webp',1024,1029,c.trophy,true)}</section>
 <section class="panel mentor-academic" aria-labelledby="mentor-university"><h2 id="mentor-university">${c.university}</h2><p>${c.academicBody}</p></section>
 <section class="panel mentor-feature" aria-labelledby="mentor-teaching"><div><h2 id="mentor-teaching">${c.yoga}</h2><p>${tr(teaching)}</p></div>${motion({poster:'founder-yoga.webp',file:'founder-yoga.mp4',width:432,height:702,alt:c.bowl,title:c.yoga,c})}</section>
 <section class="panel" aria-labelledby="mentor-workshops"><h2 id="mentor-workshops">${c.workshops}</h2><div class="mentor-gallery">${photo('founder-workshop-group.webp',1280,788,c.group,true)}${photo('founder-workshop-talk.webp',1280,853,c.talk,true)}${photo('founder-workshop-outdoors.webp',960,1280,c.outdoors,true)}</div></section>
 <section class="panel"><h2>${c.areas}</h2><ul class="mentor-achievements">${work.map(item=>'<li>'+tr(item)+'</li>').join('')}</ul></section>
 <section class="mentor-pillars"><h2>${t('mentorPillars')}</h2><dl>${Object.entries(pillars).map(([name,copy])=>'<div class="panel"><dt>'+name+'</dt><dd>'+tr(copy)+'</dd></div>').join('')}</dl></section>
 </div>`;
}

// Start only in view, always muted; respect reduced motion and keep the verified
// poster until an actual video frame is available. Clean up on route/language change.
export function bindMentorMedia(root,lang){
 const c=labels[lang]??labels.ru, motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
 const cleanups=[];
 for(const frame of root.querySelectorAll('[data-mentor-motion]')){
  const video=frame.querySelector('video'),button=frame.closest('figure').querySelector('[data-mentor-video-toggle]');
  let visible=false,wanted=!motionPreference.matches,requested=false,disposed=false,frameRequest;
  const label=playing=>{button.textContent=playing?'Ⅱ':'▶';button.setAttribute('aria-label',playing?c.pause:c.play);button.title=playing?c.pause:c.play;};
  function showPoster(){
   if(frameRequest!==undefined){video.cancelVideoFrameCallback?.(frameRequest);frameRequest=undefined;}
   frame.classList.remove('is-playing');
   label(false);
  }
  function sync(){
   if(disposed)return;
   if(!visible||document.visibilityState==='hidden'||!wanted){requested=false;video.pause();showPoster();return;}
   if(requested)return;
   requested=true;video.muted=true;
   if(!video.hasAttribute('src'))video.src=video.dataset.src;
   video.play().catch(()=>{if(!disposed){requested=false;wanted=false;showPoster();}});
  }
  function onPlaying(){
   if(disposed||!wanted||!visible||video.paused)return;
   if(video.requestVideoFrameCallback){
    if(frameRequest===undefined)frameRequest=video.requestVideoFrameCallback(()=>{frameRequest=undefined;if(!disposed&&wanted&&visible&&!video.paused){frame.classList.add('is-playing');label(true);}});
   }else{frame.classList.add('is-playing');label(true);}
  }
  function changePreference(){wanted=!motionPreference.matches;sync();}
  function error(){requested=false;wanted=false;showPoster();}
  video.addEventListener('playing',onPlaying);video.addEventListener('pause',showPoster);video.addEventListener('error',error);
  button.onclick=()=>{wanted=video.paused&&!requested;sync();};
  motionPreference.addEventListener?.('change',changePreference);
  document.addEventListener('visibilitychange',sync);
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{if(disposed)return;visible=entries.some(e=>e.isIntersecting);sync();},{threshold:.2}):null;
  if(observer)observer.observe(frame);else{visible=true;sync();}
  cleanups.push(()=>{disposed=true;observer?.disconnect();motionPreference.removeEventListener?.('change',changePreference);document.removeEventListener('visibilitychange',sync);video.removeEventListener('playing',onPlaying);video.removeEventListener('pause',showPoster);video.removeEventListener('error',error);video.pause();showPoster();});
 }
 return ()=>cleanups.forEach(fn=>fn());
}
