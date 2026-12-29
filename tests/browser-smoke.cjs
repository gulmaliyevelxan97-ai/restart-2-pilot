// Local integration smoke: real DOM/navigation, mocked network (no requests to customers).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://local');let file=path.resolve(root,'.'+u.pathname);
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}
 try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);}
 catch{res.writeHead(404);res.end('not found');}
});
const past={id:'22222222-2222-4222-8222-222222222222',title:'RESTART RETREAT — REBIRTH EXPERIENCE',arrives_at:'2026-12-26T14:00:00+04:00',starts_at:'2026-12-26T16:00:00+04:00',ends_at:'2026-12-27T12:00:00+04:00',preliminary:false,registration_open:false};
const upcoming={id:'33333333-3333-4333-8333-333333333333',title:'Future test retreat',arrives_at:'2030-01-03T14:00:00+04:00',starts_at:'2030-01-03T16:00:00+04:00',ends_at:'2030-01-04T12:00:00+04:00',preliminary:false,registration_open:true};
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 let calendar=[past], inquiryStatus='pending',submitPayload, errors=[];
 const ctx=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 await ctx.route('https://lpsudmemxqkywkpixgae.supabase.co/**',async r=>{
  const url=r.request().url(), cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:cors});
  let body=null;
  if(url.includes('restart_retreat_calendar_public'))body=calendar;
  else if(url.includes('restart_retreat_offers'))body=[{price_azn:99,capacity:8,whatsapp_url:null}];
  else if(url.includes('restart_submit_guest_phone_inquiry')){submitPayload=r.request().postDataJSON();body=true;}
  else if(url.includes('restart_guest_inquiry_access')){if(r.request().postDataJSON().p_cancel)inquiryStatus='cancelled';body=inquiryStatus;}
  else if(url.includes('restart-rebirth-guest-push'))body={subscribed:false};
  return r.fulfill({status:200,headers:{...cors,'content-type':'application/json'},body:JSON.stringify(body)});
 });
 await ctx.route('https://www.googletagmanager.com/**',r=>r.abort());
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 try{
 for(const lang of ['ru','az','en']){
  await page.goto(base+'/?lang='+lang);
  await page.locator('#public-inquiry form').waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'),lang);
  assert.equal(await page.locator('.review-media video').count(),5);
  assert.equal(await page.locator('.real-media:not(.review-media) video').count(),2);
  assert.equal(await page.locator('#hero-facts').isVisible(),false);
  assert.equal(await page.locator('#next-title').isVisible(),false);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'site overflow '+lang);
 }
 await page.goto(base+'/?lang=ru');await page.locator('#public-inquiry form').waitFor();
 await page.locator('[name=name]').fill('Smoke test');await page.locator('[name=phone]').fill('+1 202 555 0101');await page.locator('[name=consent]').check();
 await page.locator('[data-inquiry-form] button').click();await page.locator('[data-status-cancel]').waitFor();
 assert.equal(submitPayload.p_phone,'+12025550101');assert.ok(!('p_email' in submitPayload));assert.equal(submitPayload.p_event,null);assert.equal(submitPayload.p_consent,true);assert.match(submitPayload.p_receipt,/^[a-f0-9]{64}$/);
 await page.locator('[data-status-cancel]').click();await page.waitForFunction(()=>document.querySelector('[data-status-message]').textContent==='Отменена');
 await page.goto(base+'/app/?lang=az#retreat');await page.locator('.retreat-hero--between').waitFor();
 await page.waitForFunction(()=>document.querySelector('.retreat-next-status').textContent.includes('dəqiqləşdirilir'));
 assert.equal(await page.locator('html').getAttribute('lang'),'az');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'app overflow');
 await page.locator('a[href^="#practice/"]').first().click();await page.locator('#screen h1').waitFor();
 await page.goto(base+'/app/?retreat='+past.id+'&lang=ru#retreat');await page.locator('.retreat-hero--edition').waitFor();
 assert.ok((await page.locator('#screen').innerText()).includes('Ретрит завершён'));
 await page.locator('a[href="#retreat/after"]').first().click();await page.waitForFunction(()=>document.querySelector('#screen').innerText.includes('Это только начало'));
 await page.goto(base+'/app/#mentor');await page.getByText('Elxan Gülmalıyev',{exact:true}).waitFor();
 assert.equal(await page.locator('[data-app-language]').count(),3);
 assert.equal(await page.locator('[data-mentor-motion]').count(),2);
 assert.equal(await page.locator('.mentor-gallery img').count(),3);
 for(const language of ['az','en','ru']){
  await page.locator('[data-app-language='+language+']').click();
  await page.waitForFunction(lang=>document.documentElement.lang===lang,language);
  assert.equal(await page.locator('[data-app-language='+language+']').getAttribute('aria-pressed'),'true');
  assert.ok(await page.locator('#mentor-university').isVisible());
  for(const width of [320,360,390,768]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mentor overflow '+language+' '+width);
  }
 }
 await page.setViewportSize({width:390,height:844});
 await page.goto(base+'/app/#path');await page.getByText('Мой путь',{exact:true}).first().waitFor();
 calendar=[past,upcoming];await page.goto(base+'/?lang=en');await page.locator('#public-inquiry form').waitFor();assert.equal(await page.locator('#participate-hero').innerText(),'Join the retreat');assert.equal(await page.locator('#hero-facts').isVisible(),true);
 await page.goto(base+'/app/?lang=en#retreat');await page.locator('.retreat-hero--edition').waitFor();assert.ok((await page.locator('#screen').innerText()).includes('Future test retreat'));
 assert.deepEqual(errors,[]);
 console.log('PASS: 3 languages, mobile layout, 5 reviews, 2 practice clips, guest submit/cancel (mock), archive/deep links, practice, mentor, progress, upcoming event. No customer requests.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
