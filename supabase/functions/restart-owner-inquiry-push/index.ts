import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import webpush from "npm:web-push@3.6.7";

const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const hosts=new Set(["fcm.googleapis.com","updates.push.services.mozilla.com","push.services.mozilla.com","push.apple.com"]);
const messages={
 ru:["Новая заявка на ретрит. Нажмите, чтобы открыть заявки.","Тест: персональные уведомления RESTART работают."],
 az:["Yeni retrit müraciəti. Müraciətləri açmaq üçün toxunun.","Sınaq: RESTART şəxsi bildirişləri işləyir."],
 en:["New retreat application. Tap to open applications.","Test: RESTART personal notifications are working."]
};
type Device={job_id:string;device_id:string;attempt:number;endpoint:string;p256dh:string;client_auth:string;lang:keyof typeof messages;is_test:boolean};
function validEndpoint(value:string){
 try{const u=new URL(value);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&(hosts.has(u.hostname)||u.hostname.endsWith(".push.apple.com"));}
 catch{return false;}
}
async function rpc(name:string,args:Record<string,unknown>={}){
 const response=await admin.rpc(name,args);
 if(response.error)throw Error(name);
 return response.data;
}
Deno.serve(async req=>{
 const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
 if(req.method!=="POST")return reply({error:"method"},405);
 const token=req.headers.get("x-restart-inquiry-worker")??"";
 if(!/^[a-f0-9]{64}$/.test(token))return reply({error:"access"},403);
 try{
  if(await rpc("restart_owner_inquiry_worker_authorized",{p_token:token})!==true)return reply({error:"access"},403);
  const [pair]=await rpc("restart_push_keys_internal");
  if(!pair)return reply({error:"unavailable"},503);
  const devices:Device[]=await rpc("restart_owner_inquiry_push_claim");
  const counts={accepted:0,failed:0,retry:0,expired:0};
  await Promise.all(devices.map(async d=>{
   let outcome:keyof typeof counts="failed";
   try{
    if(validEndpoint(d.endpoint)){
     const body=(messages[d.lang]??messages.ru)[d.is_test?1:0];
     const result=await webpush.sendNotification({endpoint:d.endpoint,keys:{p256dh:d.p256dh,auth:d.client_auth}},
      JSON.stringify({notice:d.job_id,kind:"owner_inquiry",body}),{
       vapidDetails:{subject:"https://gulmaliyevelxan97-ai.github.io/restart-2-pilot/participants/",publicKey:pair.public_key,privateKey:pair.private_key},
       TTL:86400,urgency:"high",topic:d.job_id.replaceAll("-",""),timeout:8000
      });
     if(result.statusCode>=200&&result.statusCode<300)outcome="accepted";
    }
   }catch(error){const status=(error as {statusCode?:number}).statusCode;
    outcome=status===404||status===410?"expired":status===undefined||status===429||status>=500?"retry":"failed";
   }
   await rpc("restart_push_finish",{p_job:d.job_id,p_device:d.device_id,p_attempt:d.attempt,p_outcome:outcome});
   counts[outcome]++;
  }));
  return reply({processed:devices.length,...counts});
 }catch{return reply({error:"unavailable"},503);}
});
