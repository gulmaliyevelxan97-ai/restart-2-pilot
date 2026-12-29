import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderMentorPage} from '../app/mentor-page.mjs';
import {mentorContent,strings} from '../app/content.mjs';
const languages=['ru','az','en'];
function render(i){return renderMentorPage({lang:languages[i],t:k=>strings[k]?.[i]??k,tr:arr=>arr[i],content:mentorContent});}
test('mentor presents original nunchaku, championship, yoga and workshop archive in all languages',()=>{
 for(let i=0;i<3;i++){
  const html=render(i);
  assert.match(html,/id="mentor-name">Elxan Gülmalıyev/);
  assert.match(html,/founder-portrait\.mp4/);
  assert.match(html,/founder-nunchaku-first-frame\.webp/);
  assert.match(html,/founder-championship\.webp/);
  assert.match(html,/founder-yoga\.mp4/);
  assert.equal((html.match(/founder-workshop-\w+\.webp" width=/g)||[]).length,3);
  assert.ok(html.includes(['Преподавание в университете','Universitetdə tədris fəaliyyəti','University teaching'][i]));
  assert.ok(html.includes(['Академии физической культуры','Bədən Tərbiyəsi Akademiyasının müəllimi','Physical Education Academy instructor'][i]));
  assert.equal((html.match(/data-mentor-video-toggle/g)||[]).length,2);
  assert.match(html,/muted playsinline loop preload="none"/);
  assert.doesNotMatch(html,/founder-university\.(?:webp|jpg)/);
 }
});
test('visible language flags offer all languages with accessible labels and active state',()=>{
 const html=readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
 for(const l of languages)assert.match(html,new RegExp('data-app-language="'+l+'" lang="'+l+'" aria-label="[^"]+" aria-pressed="(?:true|false)"'));
 assert.equal((html.match(/data-app-language=/g)||[]).length,3);
 assert.equal((html.match(/<svg viewBox="0 0 30 20"/g)||[]).length,3);
 assert.match(html,/id="language"/);
});
test('offline app caches new shell, mentor module and images but not videos',()=>{
 const html=readFileSync(new URL('../app/index.html',import.meta.url),'utf8');
 const sw=readFileSync(new URL('../app/sw.js',import.meta.url),'utf8');
 for(const path of html.matchAll(/\.\/(?:style\.css|ui\.mjs)\?v=[^"]+/g))assert.ok(sw.includes(path[0]));
 for(const asset of ['founder-nunchaku-first-frame.webp','founder-championship.webp','founder-yoga.webp','founder-workshop-group.webp','founder-workshop-talk.webp','founder-workshop-outdoors.webp'])assert.ok(sw.includes('./mentor-media/'+asset));
 assert.match(sw,/mentor-page\.mjs\?v=2026\.12\.30\.1/);
 assert.doesNotMatch(sw,/mentor-media\/[^']+\.mp4/);
});
