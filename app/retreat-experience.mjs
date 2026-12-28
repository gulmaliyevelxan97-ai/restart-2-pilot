import {renderRebirthPush} from './rebirth-push.mjs?v=2026.12.29.5';
import {novemberRetreat,retreatDateFormat,calendarPhase} from './retreat-calendar.mjs?v=2026.12.29.5';
import {renderRetreatHeroClock,renderRetreatOfficial,renderRetreatCalendarEvent} from './retreat-official.mjs';
import {retreatChecklistCount} from './retreat-preparation.mjs';
import {readRetreatLetter} from './retreat-letter.mjs';
import {readRetreatIntention,retreatGuidedComplete} from './retreat-intention.mjs';
import {languages} from './state.mjs';

import {practiceOfDay,isDecemberRebirth,isJanuaryRetreat,usesWhiteFormat} from './retreat-phase.mjs?v=2026.12.29.5';
import {renderRetreatOpening} from './retreat-opening.mjs';

const title = 'RESTART RETREAT';
const media = './retreat-media/';
const heroImage = 'group-yoga.webp';
const copy = {
 entry:['Открыть раздел ретрита','Retrit bölməsini aç','Explore the retreat'],
 welcome:['Добро пожаловать','Xoş gəlmisən','Welcome'],
 philosophy:[
  'Пространство, чтобы замедлиться, прислушаться к телу и яснее понять своё намерение.',
  'Yavaşlamaq, bədənini dinləmək və niyyətini daha aydın anlamaq üçün bir məkan.',
  'A space to slow down, listen to your body and find clarity about your intention.'
 ],
 journey:['Твой путь','Sənin yolun','Your journey'],
 journeyIntro:['Выбери, с чего начать. К любому этапу можно вернуться.','Haradan başlayacağını seç. İstənilən mərhələyə qayıda bilərsən.','Choose where to begin. You can return to any stage.'],
 before:['До ретрита','Retritdən əvvəl','Before the retreat'],
 live:['Во время ретрита','Retrit zamanı','During the retreat'],
 integrate:['После ретрита','Retritdən sonra','After the retreat'],
 awaken:['Пробуждение','Oyanış','Awakening'],
 immerse:['Погружение','Dərinləşmə','Immersion'],
 awareness:['Осознание','Dərk etmə','Awareness'],
 integration:['Интеграция','Gündəlik həyata dönüş','Integration'],
 journal:['Мой дневник','Gündəliyim','My journal'],
 nextStep:['Продолжить путь','Yola davam et','Continue the journey'],
 letter:['Письмо себе','Özümə məktub','Letter to myself'],
 overview:['Обзор','İcmal','Overview'],
 mentorWelcome:['Приветствие наставника','Mentorun salamı','A welcome from your mentor'],
 opening:['Начало пути','Yolun başlanğıcı','The beginning of the journey'],
 preparation:['Подготовка','Hazırlıq','Preparation'],
 after:['После ретрита','Retritdən sonra','After the retreat'],
 myIntention:['Моё намерение','Niyyətim','My intention'],
 mentor:['Мой наставник','Mentorum','My mentor'],
 practiceYoga:['Йога','Yoqa','Yoga'],
 practiceMeditation:['Медитация','Meditasiya','Meditation'],
 practiceSound:['Шавасана и звукотерапия','Şavasana və səs terapiyası','Shavasana and sound therapy'],
 practiceTea:['Чайная церемония','Çay mərasimi','Tea ceremony'],
 practiceGallery:['Атмосфера практик','Praktikaların atmosferi','Practice atmosphere'],
 practiceNote:['Иллюстрации атмосферы, не фотографии места проведения.','Atmosferin vizual təsvirləridir, məkanın fotoları deyil.','Atmosphere illustrations, not venue photographs.'],
 pool:['Бассейн виллы','Villanın hovuzu','Villa pool'],
 atmosphere:['Визуализация атмосферы ретрита','Retrit atmosferinin vizual təsviri','Visualisation of the retreat atmosphere'],
 whiteAttire:['Белая одежда','Ağ geyim','White clothing'],
 blackAttire:['Чёрная одежда','Qara geyim','Black clothing'],
 packingNote:['Возьми личные вещи для ночёвки. Плавки или купальник — по желанию.','Gecələmək üçün lazım olan şəxsi əşyalarını götür. Çimərlik geyimi istəyə bağlıdır.','Bring personal items for an overnight stay. Swimwear is optional.'],
 assignmentPending:['Ожидает назначения наставником','Mentorun təyinatı gözlənilir','Awaiting mentor assignment'],
 villa:['Фотография виллы','Villanın fotosu','Villa photograph'],
 lounge:['Гостиная виллы','Villanın qonaq otağı','Villa lounge'],
 illustration:['Концептуальная визуализация','Konsept vizualı','Concept illustration'],
 attire:['WHITE EXPERIENCE — белая одежда. BLACK EXPERIENCE — чёрная одежда. Плавки или купальник — по желанию.','WHITE EXPERIENCE üçün ağ, BLACK EXPERIENCE üçün qara geyim. Çimərlik geyimi istəyə bağlıdır.','White clothing for WHITE EXPERIENCE, black clothing for BLACK EXPERIENCE. Swimwear is optional.'],
 rules:['Участие и личные границы','İştirak və şəxsi sərhədlər','Participation and personal boundaries'],
 presence:['Уважай себя и других. Делись только тем, чем хочешь поделиться. Бережно относись к личным историям, без давления и осуждения.','Özünə və başqalarına hörmət et. Yalnız paylaşmaq istədiyini danış. Şəxsi hekayələrə təzyiq və mühakimə olmadan yanaş.','Respect yourself and others. Share only what you wish to share. Treat personal stories with care, without pressure or judgement.'],
 support:['Если почувствуешь дискомфорт, сообщи наставнику.','Narahatlıq hiss etsən, mentora bildir.','Tell your mentor if you feel uncomfortable.'],
 principles:['Практики добровольны. Можно отказаться или остановиться в любой момент. Уважайте личные границы и конфиденциальность. Прикосновения, фото и видео требуют предварительного согласия.','Praktikalar könüllüdür. İstənilən vaxt imtina edə və ya dayana bilərsiniz. Şəxsi sərhədlərə və məxfiliyə hörmət edin. Toxunuş, foto və video çəkilişi üçün əvvəlcədən razılıq alınmalıdır.','Practices are optional. You may decline or stop at any time. Respect personal boundaries and confidentiality. Touch, photos and video require prior consent.'],
 registration:['Личный кабинет (по желанию)','Şəxsi kabinet (istəyə bağlı)','Personal account (optional)'],
 readiness:['Забота о себе','Özünə qayğı','Self-care'],
 currentState:['Оценка текущего состояния','Hazırkı halın qiymətləndirilməsi','Current-state check-in'],
 selfDiscovery:['Встреча с собой','Özünlə görüş','Meet yourself'],
 meditation:['Пятиминутная медитация «Начало пути»','Beş dəqiqəlik «Yolun başlanğıcı» meditasiyası','Five-minute “Beginning of the journey” meditation'],
 checklist:['Организационный чек-лист','Hazırlıq siyahısı','Preparation checklist'],
 formsAccess:['Анкеты доступны, когда наставник назначит их в приложении.','Mentor anketləri təyin etdikdə onları tətbiqdə görə bilərsiniz.','Forms appear in the app once the mentor assigns them.'],
 nav:['Разделы ретрита','Retrit bölmələri','Retreat sections'],
 concept:['Две стороны ретрита','Retritin iki tərəfi','Two sides of the retreat'],
 white:['Свет, осознанность и открытость.','İşıq, fərqindəlik və açıqlıq.','Light, awareness and openness.'],
 black:['Тишина, глубина и внутреннее исследование.','Sükut, dərinlik və özünü kəşf.','Stillness, depth and inner exploration.'],
 pending:['Подробности появятся после утверждения организатором.','Təfərrüatlar təşkilatçı təsdiqlədikdən sonra burada görünəcək.','Details will appear here after the organiser confirms them.'],
 afterIntro:['Самое важное — то, что ты унесёшь с собой.','Ən vacibi özünlə aparacağındır.','What matters most is what you take with you.'],
 afterTitle:['Это только начало','Bu hələ başlanğıcdır','This is only the beginning'],
 closing:['Сила тела. Ясность разума. Гармония внутри.','Bədənin gücü. Zehnin aydınlığı. Daxili harmoniya.','Strength of body. Clarity of mind. Harmony within.'],
 followup:['Можно вернуться к своим ответам через 24 часа, 3 дня или 7 дней.','Cavablarına 24 saat, 3 gün və ya 7 gün sonra qayıda bilərsən.','Return to your answers in 24 hours, 3 days or 7 days.'],
 date:['Дата и время','Tarix və saat','Date and time'],
 programme:['Полная программа','Tam proqram','Full programme'],
 location:['Место проведения','Keçirildiyi yer','Location'],
 dress:['Дресс-код','Geyim qaydası','Dress code'],
 packing:['Что взять с собой','Özünlə nə götürməli','What to bring'],
 prepareRebirth:['Что тебя ждёт','Səni nə gözləyir','What to expect'],
 prepare:['Добровольные практики перед ретритом','Retritdən əvvəl könüllü məşqlər','Optional preparation'],
 breathe:['Спокойное дыхание','Sakit nəfəs','Gentle breathing'],
 meditate:['Медитация','Meditasiya','Meditation'],
 personal:['Мой ретрит','Retritim','My retreat'],
 intention:['Анкеты и «Моё намерение»','Anketlər və «Niyyətim»','Forms and “My intention”'],
 tasks:['Задания','Tapşırıqlar','Tasks'],
 connect:['Наставник и объявления','Mentor və elanlar','Mentor and announcements'],
 guest:['Общие практики и подготовка открыты без регистрации. Для индивидуальных заданий и переписки нужен личный кабинет.','Ümumi praktikalar və hazırlıq qeydiyyatsız açıqdır. Fərdi tapşırıqlar və yazışmalar üçün şəxsi kabinet lazımdır.','General practices and preparation are open without registration. Individual tasks and messages require a personal account.'],
 back:['На экран «Сегодня»','«Bu gün» bölməsinə','Back to Today']
};

const translator = lang => key => copy[key][Math.max(0,languages.indexOf(lang))];

export function renderRetreatCard(lang) {
 const t=translator(lang);
 return '<a class="retreat-feature" href="#retreat"><span class="eyebrow">BODY · MIND · SPIRIT</span>'+
  '<strong>'+title+'</strong><span>'+t('entry')+' <span aria-hidden="true">→</span></span></a>';
}

const sections = [
 ['', 'overview'], ['opening','opening'], ['preparation','preparation'],
 ['intention','myIntention'], ['programme','programme'], ['mentor','mentor'], ['letter','letter'], ['after','after']
];

export function retreatSection(id) {
 return sections.some(([section])=>section===id) ? id : '';
}

export function renderRetreatExperience(lang,{section='',signedIn=false,intention='',preparation='',reflection='',letter='',now=new Date(),event,history=[],storage,session,esc,calendarLoaded=true,calendarStatus="online",offer=null}={}) {
 const t=translator(lang);
 const link=(route,label)=>'<a class="button" href="#'+route+'">'+t(label)+'</a>';
 const panel=(key,body)=>'<section class="panel retreat-panel"><h2>'+t(key)+'</h2>'+body+'</section>';
 const restricted='<p>'+t('guest')+'</p>';
 const language=Math.max(0,languages.indexOf(lang));
 if (!event && esc) return renderBetweenRetreats(lang,history,esc,now,calendarLoaded,calendarStatus);
 const phase=event?calendarPhase(event,now):'preparation';
 const archived=phase==='ended';
 const underway=phase==='inProgress';
 const rebirth=isDecemberRebirth(event), january=isJanuaryRetreat(event), whiteFormat=usesWhiteFormat(event);
 const prepCount=retreatChecklistCount(storage,whiteFormat);
 const programmeLabel=['Что тебя ждёт','Səni nə gözləyir','What to expect'][language];
 const descriptions=[
  ['Место, правила и вещи','Məkan, qaydalar və əşyalar','Venue, guidelines and packing'],
  ['Твои шаги до встречи','Görüşə qədər addımların','Your steps before we meet'],
  ['Вопросы для себя','Özün üçün suallar','Questions for yourself'],
  rebirth?['Практики и формат встречи','Praktikalar və görüşün formatı','Practices and event format']:['Все события по времени Баку','Bakı vaxtı ilə bütün tədbirlər','Every session in Baku time'],
  ['Задания, связь и обратная связь','Tapşırıqlar, əlaqə və rəy','Tasks, messages and feedback'],
  ['Сохрани слова для будущего себя','Gələcək özünə sözlərini saxla','Keep a note for your future self'],
  ['Возьми опыт с собой','Təcrübəni özünlə apar','Carry the experience with you']
 ];
 const icons=['◈','✓','◇','◷','↔','✉','☀'];
 const saved=['Сохранено','Saxlanılıb','Saved'][language];
 const statuses=[prepCount===6?saved:prepCount?prepCount+' / 6':'', '',(readRetreatIntention(session)||retreatGuidedComplete('intention',session))?saved:'',
  '', '',readRetreatLetter(storage).text?saved:'',''];
 const returnUpcoming=archived && !section?'<p><a href="?#retreat">'+['К главному экрану','Əsas ekrana qayıt','Back to the home screen'][language]+'</a></p>':'';
 const historyLink=history.length && !section?'<section class="panel"><h2>'+['История ретритов','Retritlərin tarixçəsi','Retreat history'][language]+'</h2>'+
  history.map(row=>'<p><a href="?retreat='+row.id+'#retreat">'+retreatDateFormat(lang,false).format(new Date(row.starts_at))+' · '+esc(row.title)+'</a></p>').join('')+'</section>':'';
 const details=opts=>esc?renderRetreatCalendarEvent(lang,event,opts):renderRetreatOfficial(lang,opts);
 const back=section?'<a class="link retreat-home-link" href="#retreat">'+t('overview')+'</a>':'';
 const nav=section?'':'<nav class="retreat-route" aria-label="'+t('nav')+'"><ol>'+
  sections.slice(1).map(([id,label],i)=>'<li><a href="#retreat/'+id+'"><span class="retreat-step-number" aria-hidden="true">'+
   String(i+1).padStart(2,'0')+'</span><span class="retreat-step-icon" aria-hidden="true">'+icons[i]+'</span><span><strong>'+
   (whiteFormat&&id==='programme'?programmeLabel:t(label))+'</strong><small>'+descriptions[i][language]+'</small>'+(statuses[i]?'<small class="retreat-step-status">'+statuses[i]+'</small>':'')+
   '</span><span aria-hidden="true">›</span></a></li>').join('')+'</ol></nav>';
 const photo=(file,label)=>'<img class="retreat-photo" src="'+media+file+'" alt="'+t(label)+'" loading="lazy" decoding="async">';
 const practiceGallery=whiteFormat?renderAuthenticPracticeGallery(language,t('practiceGallery')):'<div class="retreat-practice-gallery" data-no-swipe tabindex="0" role="region" aria-label="'+t('practiceGallery')+'">'+
  [['group-yoga.webp','practiceYoga'],['group-meditation.webp','practiceMeditation'],['practice-sound.webp','practiceSound'],['practice-tea.webp','practiceTea']].map(([file,label])=>'<figure>'+photo(file,label)+'<figcaption>'+t(label)+'</figcaption></figure>').join('')+'</div><p class="muted">'+t('practiceNote')+'</p>';
 const conceptImage=file=>'<figure>'+photo(file,'illustration')+'<figcaption>'+t('illustration')+'</figcaption></figure>';
 const flow=whiteFormat?panel('preparation','<p>'+['Подготовься спокойно, в своём темпе. Все эти шаги доступны без регистрации. Личные практики — по желанию.','Öz ritmində, tələsmədən hazırlaş. Bütün bu addımlar qeydiyyatsız açıqdır. Şəxsi praktikalar könüllüdür.','Prepare at your own pace. These steps are open without registration. Personal practices are optional.'][language]+'</p><div class="actions">'+link('retreat/programme','prepareRebirth')+link('retreat/intention','myIntention')+link('retreat/opening','meditation')+'</div>'):panel('preparation','<ol class="retreat-stages"><li><a href="https://gulmaliyevelxan97-ai.github.io/restart-2-pilot/participants/">'+t('registration')+'</a></li>'+
  ['readiness','currentState','selfDiscovery'].map(key=>'<li>'+(signedIn?'<a href="#retreat-forms">'+t(key)+'</a>':t(key)+
  '<small class="retreat-stage-status">'+t('assignmentPending')+'</small>')+'</li>').join('')+
  '<li><a href="#retreat/opening">'+t('meditation')+'</a></li>'+
  '<li><a href="#retreat/intention">'+t('myIntention')+'</a></li><li><a href="#retreat/opening">'+t('checklist')+'</a></li></ol><p>'+t('formsAccess')+'</p>');
 const rebirthLead=(january?[
  "Движение, медитация и живое общение. Время для себя, в своём ритме.",
  "Hərəkət, meditasiya və canlı ünsiyyət. Öz ritmində özünə vaxt ayır.",
  "Movement, meditation and connection. Make time for yourself, at your own pace."
 ]:[
  'Заверши год с благодарностью. Войди в новый — с ясным намерением.',
  'İli minnətdarlıqla başa vur. Yeni ilə aydın niyyətlə qədəm qoy.',
  'Close the year with gratitude. Enter the new one with a clear intention.'
 ])[language];
 const rebirthDate=whiteFormat?retreatDateFormat(lang,false):null;
 const rebirthDates=rebirthDate?(typeof rebirthDate.formatRange==='function'?rebirthDate.formatRange(new Date(event.arrives_at),new Date(event.ends_at)):rebirthDate.format(new Date(event.arrives_at))+' — '+rebirthDate.format(new Date(event.ends_at))):'';
 const rebirthFacts=january?(([offer?.price_azn==null?null:new Intl.NumberFormat(lang,{style:"currency",currency:"AZN"}).format(Number(offer.price_azn)),["2 дня · ночёвка по желанию · белая одежда","2 gün · gecələmək istəyə bağlıdır · ağ geyim","2 days · optional overnight stay · white clothing"][language]].filter(Boolean)).join(" · ")):[
  '70 AZN · 2 дня · ночёвка по желанию · белая одежда',
  '70 AZN · 2 gün · gecələmək istəyə bağlıdır · ağ geyim',
  '70 AZN · 2 days · optional overnight stay · white clothing'
 ][language];
 const welcomeMessage=(january?[
  "Приглашаю тебя на встречу RESTART: выйти из привычного ритма, услышать себя и провести время в движении и спокойствии. Ничего не нужно доказывать. До встречи!",
  "Səni RESTART görüşünə dəvət edirəm: gündəlik ritmdən uzaqlaş, özünü dinlə və hərəkətə, sakitliyə vaxt ayır. Heç nəyi sübut etməyə ehtiyac yoxdur. Görüşənədək!",
  "Join us at RESTART to step away from your usual rhythm, reconnect with yourself and make time for movement and calm. There is nothing to prove. See you there!"
 ]:[
  'Я приглашаю тебя на два дня выйти из привычного ритма, услышать себя и осознанно завершить этот год. Здесь не нужно ничего доказывать. Просто приходи и выбирай свой ритм. До встречи на RESTART.',
  'Səni iki günlük görüşə dəvət edirəm: gündəlik ritmdən bir az uzaqlaşmaq, özünü daha dərindən hiss etmək və ili şüurlu şəkildə başa vurmaq üçün. Burada heç nəyi sübut etməyə ehtiyac yoxdur. Olduğun kimi gəl və öz ritmini seç. RESTART-da görüşənədək.',
  'I invite you to step away from your everyday rhythm for two days, reconnect with yourself and close the year mindfully. There is nothing to prove here. Come as you are and choose your own pace. See you at RESTART.'
 ])[language];
 const welcome=whiteFormat?'<section class="panel retreat-panel rebirth-welcome"><h2>'+['Приветствие наставника','Mentorun salamı','A welcome from your mentor'][language]+'</h2><p>'+welcomeMessage+'</p><p class="rebirth-signature"><strong>Elxan Gülmalıyev</strong><small>'+['Основатель RESTART','RESTART-ın təsisçisi','Founder of RESTART'][language]+'</small></p><a class="button" href="#mentor">'+['Об основателе RESTART','RESTART-ın təsisçisi haqqında','About the RESTART founder'][language]+'</a></section>':panel('welcome','<p>'+t('philosophy')+'</p>');
 const practiceItems=[
  ['Йога, медитация и шавасана','Yoqa, meditasiya və şavasana','Yoga, meditation and shavasana'],
  ['Звукотерапия: живое звучание ханга, тибетских поющих чаш и других шаманских музыкальных инструментов','Səs terapiyası: hanq, Tibet səs kasaları və digər şaman musiqi alətlərinin canlı sədaları','Sound therapy: live handpan, Tibetan singing bowls and other shamanic musical instruments'],
  ['Чайная церемония','Çay mərasimi','Tea ceremony'],
  ['«Дыхание дракона» — практика с огнём. Индивидуальный огненный массаж — отдельно, по желанию и при соблюдении мер безопасности.','«Əjdaha nəfəsi» — odla praktika. Fərdi od masajı ayrıca, könüllü və təhlükəsizlik qaydaları ilə.','Dragon Breath — a fire practice. Individual fire massage is separate and optional, subject to safety measures.'],
  january?['Рефлексия и личное намерение','Düşüncə və şəxsi niyyət','Reflection and personal intention']:['Рефлексия уходящего года и намерение на новый','Geridə qalan il haqqında düşüncə və yeni il üçün niyyət','Year-end reflection and intention for the new year'],
  ['FREEDOM — музыка, караоке, духовные танцы, общение и секретная программа','FREEDOM — musiqi, karaoke, ruhani rəqslər, ünsiyyət və gizli proqram','FREEDOM — music, karaoke, spiritual dance, connection and a secret programme'],
  ['Утренняя йога, медитация и совместный завтрак','Səhər yoqası, meditasiya və birgə səhər yeməyi','Morning yoga, meditation and shared breakfast'],
  ['Особенная секретная программа','Xüsusi gizli proqram','A special secret programme']
 ];
 const concept=(!whiteFormat&&event?.title&&!event.title.includes('WHITE & BLACK'))?panel('welcome','<p>'+t('philosophy')+'</p><a class="button" href="../#calendar">'+programmeLabel+'</a>'):whiteFormat?'<section class="panel retreat-panel rebirth-concept"><h2>'+programmeLabel+'</h2><ul class="rebirth-practices">'+practiceItems.map(item=>'<li>'+item[language]+'</li>').join('')+'</ul><p class="muted">'+['Порядок практик остаётся сюрпризом. Участие в каждой практике добровольное.','Praktikaların ardıcıllığı sürpriz olaraq qalır. Hər praktikada iştirak könüllüdür.','The order of practices remains a surprise. Each practice is optional.'][language]+'</p><p class="rebirth-facts">'+rebirthFacts+'</p></section>':panel('concept','<p>WHITE &amp; BLACK EXPERIENCE</p><div class="retreat-experiences">'+
  '<details class="retreat-white"><summary>WHITE EXPERIENCE</summary><p>'+t('white')+'</p>'+conceptImage('white-concept.webp')+'</details>'+
  '<details class="retreat-black"><summary>BLACK EXPERIENCE</summary><p>'+t('black')+'</p>'+conceptImage('black-concept.webp')+'</details></div>');
 const attire=(!whiteFormat&&event?.title&&!event.title.includes('WHITE & BLACK'))?panel('dress','<p>'+t('pending')+'</p>'):whiteFormat?panel('dress','<p>'+['Удобная белая одежда. Второй комплект не нужен.','Rahat ağ geyim. İkinci geyim dəsti lazım deyil.','Comfortable white clothing. No second outfit needed.'][language]+'</p>'):panel('dress','<div class="retreat-experiences"><article class="retreat-white"><h3>WHITE EXPERIENCE</h3><p>'+
  t('whiteAttire')+'</p>'+conceptImage('white-concept.webp')+'</article><article class="retreat-black"><h3>BLACK EXPERIENCE</h3><p>'+
  t('blackAttire')+'</p>'+conceptImage('black-concept.webp')+'</article></div>');
 const primary='<div class="retreat-primary">'+(archived?'<a class="button" href="#retreat/after">'+['Продолжить после ретрита','Retritdən sonra davam et','Continue after the retreat'][language]+'</a>':underway?'<a class="button" href="#retreat/programme">'+['Программа ретрита','Retritin proqramı','Retreat programme'][language]+'</a>':whiteFormat?'<a class="button" href="#retreat/preparation">'+['Начать подготовку','Hazırlığa başla','Start preparing'][language]+'</a>':link('retreat/opening','opening'))+'</div>';
 const content={
  '':()=>(archived?'':whiteFormat?'':welcome)+panel('practiceGallery',practiceGallery)+(whiteFormat?renderRetreatReviews(language):'')+ (signedIn?'<div id="retreat-event-details-outlet"></div>':'')+concept,
  programme:()=>details({programme:!january})+(signedIn?panel('programme',link('retreat-programme','programme')):'')+concept,
  opening:()=>panel('opening',(event?.id===novemberRetreat?'<div class="retreat-villa-gallery">'+photo('villa.webp','villa')+photo('villa-pool.webp','pool')+photo('villa-lounge.webp','lounge')+'</div>':practiceGallery)+
    details({summaryOnly:true})+
    (signedIn?'<div id="retreat-event-details-outlet"></div>':'<p>'+['Адрес организатор сообщит после подтверждения участия в WhatsApp.','Ünvanı təşkilatçı iştirak WhatsApp vasitəsilə təsdiqləndikdən sonra bildirəcək.','The organizer will share the address after attendance is confirmed on WhatsApp.'][language]+'</p>'))+attire+panel('packing','<p>'+(whiteFormat?['Вода, удобная белая одежда, тёплая кофта и личные вещи. Если планируешь остаться, возьми принадлежности для ночёвки.','Su, rahat ağ geyim, isti üst geyim və şəxsi əşyalar. Gecələyəcəksənsə, bunun üçün lazım olan əşyaları da götür.','Bring water, comfortable white clothing, a warm layer and personal essentials. Pack overnight items if you plan to stay.'][language]:event?.title?.includes('WHITE & BLACK')?t('packingNote'):t('pending'))+'</p>')+panel('rules','<ul class="retreat-rules">'+['presence','principles','support'].map((key,i)=>
     '<li><span aria-hidden="true">'+['◇','✓','↔'][i]+'</span>'+t(key)+'</li>').join('')+'</ul>')+
    '<section id="retreat-checklist" class="panel retreat-panel"><h2>'+t('checklist')+'</h2>'+preparation+'</section>'+renderRetreatOpening(lang),
  preparation:()=>flow+(whiteFormat?panel('checklist',preparation):
    panel('prepare','<div class="actions">'+link('retreat/opening','opening')+link('practice/breathing','breathe')+link('practice/meditation','meditate')+'</div>')),
  intention:()=>intention+(signedIn?panel('intention',link('retreat-forms','intention')):''),
  mentor:()=>panel('mentor',signedIn?'<div class="actions">'+link('retreat-tasks','tasks')+link('retreat-connect','connect')+'</div>':restricted+'<a class="button" href="https://gulmaliyevelxan97-ai.github.io/restart-2-pilot/participants/">'+['Личный кабинет (по желанию)','Şəxsi kabinet (istəyə bağlı)','Personal account (optional)'][language]+'</a>'),
  letter:()=>letter,
  after:()=>'<section class="panel retreat-horizon"><span aria-hidden="true">◯</span><h2>'+t('afterTitle')+'</h2><p>'+t('afterIntro')+'</p></section>'+reflection+
   panel('after','<p>'+t('followup')+'</p>'+link('retreat/intention','myIntention')+link('retreat/letter','letter')+'<div class="retreat-next-step"><h3>'+t('nextStep')+'</h3><div class="actions">'+link('journal','journal')+link('practice/meditation','meditate')+'</div></div>'+
    (signedIn?'<div class="actions">'+link('retreat-forms','intention')+link('retreat-connect','connect')+'</div>':'')+'<p>'+t('closing')+'</p>')
 };
 const liveHome=whiteFormat&&!section&&!archived;
 const titleMarkup='<h1>RESTART RETREAT</h1><p class="retreat-edition">'+(january?esc(rebirthDates):event && esc && event.title!=='RESTART RETREAT — WHITE & BLACK EXPERIENCE'?esc(event.title.replace(/^RESTART RETREAT\s*[—–-]\s*/,'')):'WHITE &amp; BLACK EXPERIENCE')+'</p>';
 const clock=()=>event?.preliminary?'':event || !esc?renderRetreatHeroClock(lang,now,event):'';
 const stillCover=()=>'<figure class="retreat-hero-figure"><img class="retreat-photo retreat-cover" src="'+media+heroImage+'" alt="" width="1536" height="1024" fetchpriority="high" decoding="async"><figcaption>'+t('atmosphere')+'</figcaption></figure>';
 return back+'<header class="retreat-feature retreat-hero retreat-hero--edition'+(liveHome?' retreat-hero--rebirth-home':'')+'">'+(liveHome?clock():'')+titleMarkup+
  (liveHome?'':'<span class="eyebrow">BODY · MIND · SPIRIT</span>')+
  (section?'':(liveHome?renderRebirthCover(language)+'<p class="rebirth-date">'+rebirthDates+'</p><p class="rebirth-facts">'+rebirthFacts+'</p><span class="eyebrow">BODY · MIND · SPIRIT</span><p class="rebirth-lead">'+rebirthLead+'</p>':clock()+(whiteFormat?renderRebirthCover(language):stillCover()))+
   details({summaryOnly:true})+(!archived&&!underway?'<div class="actions"><a class="button" href="../?lang='+lang+'#registration">'+(event?.registration_open&&!event.preliminary?['Участвовать в ретрите','Retritdə iştirak et','Join the retreat'][language]:['Узнать о ретрите','Retrit barədə öyrən','Learn about the retreat'][language])+'</a></div>':'')+(liveHome?'':primary)+
   (archived||underway?'':'<div class="retreat-check-progress"><label for="retreat-home-progress">'+t('checklist')+' · '+prepCount+' / 6</label>'+
   '<progress id="retreat-home-progress" value="'+prepCount+'" max="6"></progress></div>'))+'</header>'+
  (!section&&whiteFormat&&!archived?welcome:'')+nav+content[retreatSection(section)]()+returnUpcoming+historyLink+(liveHome?primary:'')+(!section&&!archived?renderRebirthPush(lang):'');
}

export function renderBetweenRetreats(lang,history=[],esc=(s)=>String(s),now=new Date(),loaded=true,calendarStatus='online'){
 const i=Math.max(0,languages.indexOf(lang));
 const l=(ru,az,en)=>[ru,az,en][i];
 const latest=[...history].sort((a,b)=>Date.parse(b.starts_at)-Date.parse(a.starts_at))[0];
 const practice=practiceOfDay(now);
 const names={meditation:l('Медитация','Meditasiya','Meditation'),yoga:l('Йога','Yoqa','Yoga'),breathing:l('Спокойное дыхание','Sakit nəfəs','Gentle breathing'),mobility:l('Свободное движение','Sərbəst hərəkət','Free movement'),strength:l('Силовая практика','Güc məşqi','Strength practice'),recovery:l('Восстановление','Bərpa','Recovery')};
 const archive=latest?'<section class="panel"><h2>'+l('Последний ретрит','Son retrit','Latest retreat')+'</h2><p>'+esc(latest.title)+'</p><p>'+retreatDateFormat(lang,false).format(new Date(latest.starts_at))+'</p><div class="actions"><a class="button" href="?retreat='+esc(latest.id)+'#retreat">'+l('Вспомнить ретрит','Retriti xatırla','Revisit the retreat')+'</a><a class="button" href="?retreat='+esc(latest.id)+'#retreat/after">'+l('После ретрита','Retritdən sonra','After the retreat')+'</a></div></section>':'';
 const historyMarkup=history.length?'<details class="panel"><summary>'+l('История ретритов','Retritlərin tarixçəsi','Retreat history')+'</summary>'+[...history].sort((a,b)=>Date.parse(b.starts_at)-Date.parse(a.starts_at)).map(event=>'<p><a href="?retreat='+esc(event.id)+'#retreat">'+retreatDateFormat(lang,false).format(new Date(event.starts_at))+' · '+esc(event.title)+'</a></p>').join('')+'</details>':'';
 return '<header class="retreat-feature retreat-hero retreat-hero--between"><span class="eyebrow">BODY · MIND · SPIRIT</span><h1>RESTART RETREAT</h1><p>'+l('Сила тела. Внутреннее спокойствие.','Bədənin gücü. Daxili sakitlik.','Strength of body. Inner calm.')+'</p><p class="retreat-next-status" role="status">'+(loaded?calendarStatus==='unavailable'?l('Календарь временно недоступен. Обнови после подключения.','Təqvim müvəqqəti əlçatan deyil. İnternetə qoşulduqda yenilə.','Calendar temporarily unavailable. Reconnect to refresh.'):l('Следующая дата уточняется','Növbəti tarix dəqiqləşdirilir','Next date to be announced'):l('Обновляем календарь…','Təqvim yenilənir…','Updating the calendar…'))+'</p><div class="actions"><a class="button retreat-gold" href="../?lang='+lang+'#registration">'+l('Узнать о следующем ретрите','Növbəti retrit barədə öyrən','Find out about the next retreat')+'</a><a class="button" href="#practices">'+l('Практики','Praktikalar','Practices')+'</a></div>'+renderRebirthCover(i)+'</header>'+
 '<section class="panel"><h2>'+l('Практика дня','Günün praktikası','Practice of the day')+'</h2><p>'+names[practice]+'</p><a class="button" href="#practice/'+practice+'">'+l('Начать практику','Praktikaya başla','Start practice')+'</a></section>'+archive+renderRebirthPush(lang)+
 '<details class="panel"><summary>'+l('Отзывы и атмосфера RESTART','RESTART rəyləri və atmosferi','RESTART voices and atmosphere')+'</summary>'+renderAuthenticPracticeGallery(i,l('Кадры ретритов','Retrit kadrları','Retreat footage'))+renderRetreatReviews(i)+'</details>'+historyMarkup+
 '<section class="panel"><h2>'+l('Твой путь','Sənin yolun','Your journey')+'</h2><div class="actions"><a class="button" href="#mentor">'+l('Наставник','Mentor','Mentor')+'</a><a class="button" href="#path">'+l('Прогресс','İrəliləyiş','Progress')+'</a><a class="button" href="../participants/">'+l('Личный кабинет','Şəxsi kabinet','Personal account')+'</a></div></section>';
}


function renderRebirthCover(language){
 const play=['Воспроизвести видео','Videonu oynat','Play video'][language];
 const soundOn=['Включить звук','Səsi aç','Turn sound on'][language];
 const caption=['Кадры с ретрита RESTART','RESTART retritindən kadrlar','Footage from a RESTART retreat'][language];
 return '<figure class="retreat-hero-figure retreat-live-cover"><div class="retreat-video-frame"><video class="retreat-photo retreat-cover retreat-video" loop playsinline preload="none" poster="'+media+'rebirth-cover.jpg" width="540" height="676" aria-label="'+caption+'"><source src="'+media+'rebirth-cover-sound.mp4" type="video/mp4"></video><button class="retreat-video-toggle retreat-sound-toggle" type="button" aria-label="'+soundOn+'" title="'+soundOn+'" hidden>🔊</button><button class="retreat-video-toggle" type="button" aria-label="'+play+'" title="'+play+'" hidden>▶</button></div><figcaption>'+caption+'</figcaption></figure>';
}
export function bindRetreatCover(screen,lang){
 bindPracticeGallery(screen,lang);
 bindRetreatReviews(screen);
 const video=screen.querySelector('.retreat-video');
 const button=screen.querySelector('.retreat-video-toggle:not(.retreat-sound-toggle)');
 const sound=screen.querySelector('.retreat-sound-toggle');
 if(!video||!button||!sound)return;
 const language=Math.max(0,languages.indexOf(lang));
 const play=['Воспроизвести видео','Videonu oynat','Play video'][language];
 const pause=['Остановить видео','Videonu dayandır','Pause video'][language];
 const soundOn=['Включить звук','Səsi aç','Turn sound on'][language];
 const soundOff=['Выключить звук','Səsi söndür','Turn sound off'][language];
 const key='restart.rebirth.coverSound';
 const sync=()=>{
  const label=video.paused?play:pause;
  button.textContent=video.paused?'▶':'Ⅱ';button.setAttribute('aria-label',label);button.title=label;
  const soundLabel=video.muted?soundOn:soundOff;
  sound.textContent=video.muted?'🔇':'🔊';sound.setAttribute('aria-label',soundLabel);sound.title=soundLabel;
  sound.setAttribute('aria-pressed',String(!video.muted));
 };
 try{video.muted=localStorage.getItem(key)==='off';}catch{video.muted=false;}
 video.addEventListener('play',sync);
 video.addEventListener('pause',sync);
 video.addEventListener('volumechange',sync);
 video.addEventListener('error',()=>{button.hidden=true;sound.hidden=true;const photo=document.createElement('img');photo.className=video.className;photo.src=video.poster;photo.alt=video.getAttribute('aria-label')||'';photo.width=540;photo.height=676;video.replaceWith(photo);});
 button.addEventListener('click',()=>{if(video.paused)video.play().catch(sync);else video.pause();});
 sound.addEventListener('click',()=>{
  video.muted=!video.muted;
  try{localStorage.setItem(key,video.muted?'off':'on');}catch{}
  if(!video.muted&&video.paused)video.play().catch(sync);
  sync();
 });
 button.hidden=false;sound.hidden=false;sync();
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  video.play().catch(()=>{
   if(!video.isConnected)return;
   // Browsers can require a gesture before audio starts. Keep the cover moving silently in that case.
   video.muted=true;sync();video.play().catch(sync);
  });
 }
}

const reviewClips=['review-389186','review-389181','review-387867','review-387870','review-389969'];
function renderRetreatReviews(language){
 const heading=['Голоса RESTART','RESTART səsləri','Voices of RESTART'][language];
 const note=['Отзывы участников после шавасаны.','Şavasanadan sonra iştirakçıların rəyləri.','Participant reflections after shavasana.'][language];
 const label=['Видеоотзыв','Video rəy','Video testimonial'][language];
 return '<section class="panel retreat-panel retreat-reviews"><h2>'+heading+'</h2><p class="muted">'+note+'</p><div class="retreat-practice-gallery retreat-reviews-gallery" data-no-swipe tabindex="0" role="region" aria-label="'+heading+'">'+reviewClips.map((file,i)=>'<figure><video class="retreat-review-video" controls playsinline preload="none" poster="'+media+file+'.jpg" width="360" height="640" aria-label="'+label+' '+(i+1)+'"><source src="'+media+file+'.mp4" type="video/mp4"></video></figure>').join('')+'</div></section>';
}
function bindRetreatReviews(screen){
 const reviews=[...screen.querySelectorAll('.retreat-review-video')];
 const hero=screen.querySelector('.retreat-video');
 reviews.forEach(video=>video.addEventListener('play',()=>{
  hero?.pause();
  reviews.forEach(other=>{if(other!==video)other.pause();});
 }));
 hero?.addEventListener('play',()=>reviews.forEach(video=>video.pause()));
}
const galleryClips=[
 ['practice-391529',['Шавасана','Şavasana','Shavasana']],
 ['practice-387844',['Звукотерапия','Səs terapiyası','Sound therapy']]
];
function renderAuthenticPracticeGallery(language,title){
 const play=['Воспроизвести видео','Videonu oynat','Play video'][language];
 const note=['Реальные кадры с прошедших ретритов RESTART.','Əvvəlki RESTART retritlərindən real kadrlar.','Real footage from previous RESTART retreats.'][language];
 return '<div class="retreat-practice-gallery retreat-authentic-gallery" data-no-swipe tabindex="0" role="region" aria-label="'+title+'">'+galleryClips.map(([file,labels])=>'<figure><div class="retreat-practice-video-frame"><video class="retreat-practice-video" muted loop playsinline preload="none" poster="'+media+file+'.jpg" width="480" height="600" aria-label="'+labels[language]+'"><source src="'+media+file+'.mp4" type="video/mp4"></video><button class="retreat-video-toggle retreat-practice-video-toggle" type="button" aria-label="'+play+'" title="'+play+'" hidden>▶</button></div><figcaption>'+labels[language]+'</figcaption></figure>').join('')+'</div><p class="muted">'+note+'</p>';
}
let galleryObserver;
function bindPracticeGallery(screen,lang){
 galleryObserver?.disconnect();
 const language=Math.max(0,languages.indexOf(lang));
 const play=['Воспроизвести видео','Videonu oynat','Play video'][language];
 const pause=['Остановить видео','Videonu dayandır','Pause video'][language];
 const videos=[...screen.querySelectorAll('.retreat-practice-video')];
 if(!videos.length)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 videos.forEach(video=>{
  const button=video.parentElement.querySelector('button');
  const sync=()=>{const label=video.paused?play:pause;button.textContent=video.paused?'▶':'Ⅱ';button.setAttribute('aria-label',label);button.title=label;};
  video.muted=true;button.hidden=false;sync();
  video.addEventListener('play',sync);video.addEventListener('pause',sync);
  video.addEventListener('error',()=>{button.hidden=true;const still=document.createElement('img');still.src=video.poster;still.alt=video.getAttribute('aria-label')||'';video.replaceWith(still);});
  button.addEventListener('click',()=>{if(video.paused){delete video.dataset.manualPause;video.play().catch(sync);}else{video.dataset.manualPause='1';video.pause();}});
 });
 if(!reduced&&'IntersectionObserver' in window){
  galleryObserver=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting,intersectionRatio})=>{
   if(isIntersecting&&intersectionRatio>=.55&&!target.dataset.manualPause)target.play().catch(()=>{});
   else target.pause();
  }),{threshold:[0,.55]});
  videos.forEach(v=>galleryObserver.observe(v));
 }
}
