import {calendarPhase, loadRetreatCalendar, retreatDateFormat} from './app/retreat-calendar.mjs';
import {bindRetreatOfficial, renderRetreatHeroClock} from './app/retreat-official.mjs';

// The announced December edition remains visible on the first visit if the calendar is unavailable.
const announcedEdition = {
  title: 'RESTART RETREAT — WHITE & BLACK EXPERIENCE',
  arrives_at: '2026-12-05T15:00:00+04:00',
  starts_at: '2026-12-05T16:00:00+04:00',
  ends_at: '2026-12-06T14:00:00+04:00',
  preliminary: true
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
  const upcoming = events.find(event => calendarPhase(event) !== 'ended');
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
      : 'Регистрация на ближайший ретрит пока закрыта.';
    showCountdown(upcoming);
  } else {
    element('next-date').textContent = 'Следующая дата уточняется';
    element('next-title').hidden = true;
    element('schedule').textContent = 'Следующая дата уточняется.';
  }

  const past = events.filter(event => calendarPhase(event) === 'ended').reverse();
  if (!past.length || events[0] === announcedEdition) return;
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

const events = await loadRetreatCalendar();
events.sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
if (events.length) {
  renderCalendar(events);
} else {
  renderCalendar([announcedEdition]);
  element('schedule-status').textContent = 'Предварительное расписание по Баку. Уточните время у организатора.';
  element('registration-status').textContent = 'Актуальный статус регистрации уточняйте у организатора.';
}
