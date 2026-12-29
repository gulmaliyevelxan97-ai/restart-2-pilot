import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../participants/sw.js',import.meta.url),'utf8');
const notice='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
function simulate(){
 const listeners={};let notification,opened;
 const scope='https://example.com/restart-2-pilot/participants/';
 const self={addEventListener:(event,fn)=>listeners[event]=fn,registration:{scope,showNotification:(title,opts)=>{notification={title,...opts};return Promise.resolve();}},
 clients:{matchAll:async()=>[],openWindow:async href=>{opened=String(href)}}};
 vm.runInNewContext(source,{self,URL});
 return {listeners,get note(){return notification},get opened(){return opened}};
}
test('owner alert opens private applications, keeps stable notification tag, no contact fields',async()=>{
 const s=simulate();let wait;
 s.listeners.push({data:{json:()=>({notice,kind:'owner_inquiry',body:'New application'})},waitUntil:p=>wait=p});await wait;
 assert.equal(s.note.tag,'restart-'+notice);assert.equal(s.note.data.kind,'owner_inquiry');assert.equal(s.note.body,'New application');
 s.listeners.notificationclick({notification:{data:s.note.data,close(){}},waitUntil:p=>wait=p});await wait;
 assert.match(s.opened,/#guest-inquiry-admin$/);assert.match(s.opened,new RegExp('notice='+notice));
});
test('ordinary notification keeps current inbox link',async()=>{
 const s=simulate();let wait;
 s.listeners.push({data:{json:()=>({notice,body:'Ordinary notification'})},waitUntil:p=>wait=p});await wait;
 s.listeners.notificationclick({notification:{data:s.note.data,close(){}},waitUntil:p=>wait=p});await wait;
 assert.match(s.opened,/#notifications$/);
});
test('malformed notice cannot produce notification',()=>{const s=simulate();s.listeners.push({data:{json:()=>({notice:'invalid',kind:'owner_inquiry'})},waitUntil:()=>assert.fail('invalid')});assert.equal(s.note,undefined);});
