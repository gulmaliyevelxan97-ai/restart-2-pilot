import {calendarPhase, loadRetreatCalendar, retreatDateFormat} from './app/retreat-calendar.mjs';
import {bindRetreatOfficial, renderRetreatHeroClock} from './app/retreat-official.mjs';

// Confirmed public details until the founder publishes the matching account event.
const announcedEdition = {
  title: 'RESTART RETREAT — WHITE EXPERIENCE',
  arrives_at: '2026-12-12T14:00:00+04:00',
  starts_at: '2026-12-12T16:00:00+04:00',
  ends_at: '2026-12-13T12:00:00+04:00',
  preliminary: false
};

const date = retreatDateFormat('ru', false);
const dateTime = retreatDateFormat('ru');
const element = id => document.getElementById(id);
const formatRange = event => date.formatRange(new Date(event.starts_at), new Date(event.ends_at));

function showCountdown(event) {
  const outlet = element('countdown');
  if (calendarPhase(event) === 'ended') {
    outlet.hidden = true;
    return;
  }
  outlet.innerHTML = renderRetreatHeroClock('ru', new Date(), event);
  outlet.hidden = false;
  const dispose = bindRetreatOfficial(outlet, 'ru', event);
  // Keep the link produced when the countdown ends pointed at the retreat app.
  const clock = new MutationObserver(() => {
    const link = outlet.querySelector('a[href="#retreat/after"]');
    if (link) link.href = './app/#retreat/after';
  });
  clock.observe(outlet, {childList: true, subtree: true});
  addEventListener('pagehide', event => {
    if (event.persisted) return;
    dispose?.();
    clock.disconnect();
  });
}

function renderCalendar(events) {
  const upcoming = events.find(event => calendarPhase(event) !== 'ended')
    ?? (calendarPhase(announcedEdition) !== 'ended' ? announcedEdition : undefined);
  const isWhiteEdition = upcoming && Date.parse(upcoming.starts_at) === Date.parse(announcedEdition.starts_at);
  element('edition-dress').hidden = !isWhiteEdition;
  element('programme-link').hidden = !upcoming || upcoming === announcedEdition;
  element('edition-label').textContent = upcoming?.title.replace(/^RESTART RETREAT\s*[—–-]\s*/i, '') ?? 'RESTART RETREAT';
  if (upcoming) {
    element('next-date').textContent = formatRange(upcoming) + ' · время Баку';
    element('next-title').textContent = upcoming.title;
    element('schedule').textContent = [
      'Прибытие — ' + dateTime.format(new Date(upcoming.arrives_at)),
      'Открытие — ' + dateTime.format(new Date(upcoming.starts_at)),
      'Выезд — ' + dateTime.format(new Date(upcoming.ends_at))
    ].join('\n');
    element('schedule-status').textContent = upcoming.preliminary ? 'Время предварительное. Часовой пояс — Баку.' : 'Время Баку.';
    element('registration-status').textContent = upcoming.registration_open
      ? 'Регистрация открыта для приглашённых.'
      : 'Личные приглашения организатор отправляет отдельно.';
    showCountdown(upcoming);
  } else {
    element('next-date').textContent = 'Следующая дата уточняется';
    element('next-title').hidden = true;
    element('schedule').textContent = 'Следующая дата уточняется.';
  }

  const past = events.filter(event => calendarPhase(event) === 'ended').reverse();
  if (!past.length) return;
  element('past-events').replaceChildren(...past.map(event => {
    const article = document.createElement('article');
    const heading = document.createElement('h3');
    const day = document.createElement('p');
    heading.textContent = event.title;
    day.textContent = formatRange(event);
    article.append(heading, day);
    return article;
  }));
}



const practiceGallery = document.getElementById('practice-gallery');
const galleryTools = document.querySelector('.gallery-tools');
if (practiceGallery && galleryTools) {
  const previous = galleryTools.querySelector('[data-gallery-prev]');
  const next = galleryTools.querySelector('[data-gallery-next]');
  const update = () => {
    previous.disabled = practiceGallery.scrollLeft <= 2;
    next.disabled = practiceGallery.scrollLeft + practiceGallery.clientWidth >= practiceGallery.scrollWidth - 2;
  };
  const move = direction => {
    const item = practiceGallery.querySelector('figure');
    const gap = parseFloat(getComputedStyle(practiceGallery).columnGap) || 0;
    practiceGallery.scrollBy({left: direction * (item.getBoundingClientRect().width + gap), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  };
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  practiceGallery.addEventListener('scroll', update, {passive:true});
  addEventListener('resize', update);
  galleryTools.hidden = false;
  update();
}

const events = await loadRetreatCalendar();
events.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
renderCalendar(events);
