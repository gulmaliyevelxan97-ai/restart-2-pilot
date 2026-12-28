// Pure lifecycle rules shared by the public website and the installed app.
import {calendarPhase} from './retreat-calendar.mjs?v=2026.12.29.5';
export function retreatLifecycle(events=[],now=new Date()){
 const ordered=[...events].sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
 const upcoming=ordered.find(event=>calendarPhase(event,now)!=='ended');
 const history=ordered.filter(event=>calendarPhase(event,now)==='ended').reverse();
 return {event:upcoming,latest:history[0],history,phase:upcoming?calendarPhase(upcoming,now):'between'};
}
export function selectedRetreatForRoute(events,requested,section='',now=new Date()){
 const state=retreatLifecycle(events,now);
 const selected=events.find(event=>event.id===requested);
 // Preserve explicit archive links and previously shared deep links.
 return selected ?? state.event ?? (section?state.latest:undefined);
}
const practices=['meditation','yoga','breathing','mobility','strength','recovery'];
export function practiceOfDay(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Baku'}).formatToParts(now);
 const day=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const index=Math.floor(Date.UTC(+day.year,+day.month-1,+day.day)/86400000);
 return practices[((index%practices.length)+practices.length)%practices.length];
}
export const isDecemberRebirth=event=>event?.title==='RESTART RETREAT — REBIRTH EXPERIENCE'&&Date.parse(event.starts_at)===Date.parse('2026-12-26T16:00:00+04:00');

// January uses the confirmed white-clothing/overnight format; historical REBIRTH remains separate.
export const isJanuaryRetreat=event=>Boolean(event?.title?.startsWith("RESTART RETREAT")&&Number.isFinite(Date.parse(event.starts_at))&&(()=>{const d=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Baku",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(event.starts_at)).map(x=>[x.type,x.value]));return d.year==="2027"&&d.month==="01"&&d.day==="09";})());
export const usesWhiteFormat=event=>isDecemberRebirth(event)||isJanuaryRetreat(event);
