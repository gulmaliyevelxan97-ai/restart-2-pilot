import {applySiteLanguage} from './retreat-copy.mjs?v=2026.12.19.6';
import {calendarPhase, loadRetreatCalendar, retreatDateFormat} from './app/retreat-calendar.mjs';
import {bindRetreatOfficial, renderRetreatHeroClock} from './app/retreat-official.mjs';

// Confirmed public details until the founder publishes the matching account event.
const announcedEdition = {
  title: 'RESTART RETREAT — REBIRTH EXPERIENCE',
  arrives_at: '2026-12-26T14:00:00+04:00',
  starts_at: '2026-12-26T16:00:00+04:00',
  ends_at: '2026-12-27T12:00:00+04:00',
  preliminary: false
};

const language = ['ru','az','en'].includes(new URL(location.href).searchParams.get('lang')) ? new URL(location.href).searchParams.get('lang') : 'ru';
const ui = applySiteLanguage(language);
const date = retreatDateFormat(language, false);
const dateTime = retreatDateFormat(language);
const element = id => document.getElementById(id);
const formatRange = event => date.formatRange(new Date(event.starts_at), new Date(event.ends_at));

function showCountdown(event) {
  const outlet = element('countdown');
  if (calendarPhase(event) === 'ended') {
    outlet.hidden = true;
    return;
  }
  outlet.innerHTML = renderRetreatHeroClock(language, new Date(), event);
  outlet.hidden = false;
  const dispose = bindRetreatOfficial(outlet, language, event);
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
  const isWhiteEdition = upcoming && Date.parse(upcoming.starts_at) === Date.parse(announcedEdition.starts_at) && upcoming.title === announcedEdition.title;
  element('rebirth-info').hidden = !isWhiteEdition;
  element('hero-facts').hidden = !isWhiteEdition;
  element('programme-note').hidden = !isWhiteEdition;
  element('edition-dress').hidden = !isWhiteEdition;
  element('programme-link').hidden = !upcoming || upcoming === announcedEdition || isWhiteEdition;
  element('edition-label').textContent = upcoming?.title.replace(/^RESTART RETREAT\s*[—–-]\s*/i, '') ?? 'RESTART RETREAT';
  if (upcoming) {
    element('next-date').textContent = formatRange(upcoming) + ' · ' + ui.baku;
    element('next-title').hidden = false;
    element('next-title').textContent = upcoming.title;
    element('schedule').textContent = [
      ui.arrival + ' — ' + dateTime.format(new Date(upcoming.arrives_at)),
      ui.opening + ' — ' + dateTime.format(new Date(upcoming.starts_at)),
      ui.departure + ' — ' + dateTime.format(new Date(upcoming.ends_at))
    ].join('\n');
    element('schedule-status').textContent = upcoming.preliminary ? ui.preliminary : ui.baku;
    element('registration-status').textContent = upcoming.registration_open
      ? ui.open
      : ui.invite;
    showCountdown(upcoming);
  } else {
    element('next-date').textContent = ui.pending;
    element('next-title').hidden = true;
    element('schedule').textContent = ui.pending;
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
