import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import webpush from "npm:web-push@3.6.7";
const url=Deno.env.get("SUPABASE_URL")!;
const secret=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const admin=createClient(url,secret,{auth:{persistSession:false}});
const devices=()=>admin.from("restart_rebirth_push_devices");
const requests=()=>admin.from("restart_rebirth_push_requests");
const origin="https://gulmaliyevelxan97-ai.github.io";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const tokenPattern=/^[a-f0-9]{64}$/;
const hostSet=new Set(["fcm.googleapis.com","updates.push.services.mozilla.com","push.services.mozilla.com","push.apple.com"]);
function validEndpoint(s:unknown) {
 if(typeof s!=="string"||s.length>2048) return false;
 try {const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash&&(hostSet.has(u.hostname)||u.hostname.endsWith(".push.apple.com"))&&u.pathname.length>1;}catch{return false;}
}
async function hash(s:string) {return [...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,"0")).join("");}
async function owner(req:Request) {
 const m=/^Bearer ([\w.-]+)$/.exec(req.headers.get("authorization")||"");if(!m)return null;
 const client=createClient(url,anon,{global:{headers:{Authorization:"Bearer "+m[1]}},auth:{persistSession:false}});
 const identity=await client.auth.getUser(m[1]);
 if(identity.error||!identity.data.user||identity.data.user.is_anonymous)return null;
 const allowed=await client.rpc("restart_push_owner");
 return !allowed.error&&allowed.data===true?identity.data.user.id:null;
}
async function keys(){const r=await admin.rpc("restart_push_keys_internal");if(r.error||!r.data?.[0])throw Error("keys");return r.data[0];}
Deno.serve(async(req)=>{
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization,apikey,content-type"};
 const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{headers,status});
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"origin"},403);
 if(req.method==="OPTIONS")return new Response(null,{headers,status:204});
 if(req.method!=="POST")return reply({error:"method"},405);
 try{
  const raw=await req.text();if(raw.length>8192)return reply({error:"size"},413);
  const d=JSON.parse(raw);
  if(d.action==="config"){const pair=await keys();return reply({publicKey:pair.public_key});}
  if(["subscribe","status","unsubscribe"].includes(d.action)){
   if(typeof d.id!=="string"||!uuid.test(d.id)||typeof d.token!=="string"||!tokenPattern.test(d.token))return reply({error:"device"},400);
   const digest=await hash(d.token);
   const prev=await devices().select("id,token_hash,endpoint").eq("id",d.id).maybeSingle();
   if(prev.error)throw Error("lookup");
   if(prev.data&&prev.data.token_hash!==digest)return reply({error:"device"},403);
   if(d.action==="status")return reply({subscribed:Boolean(prev.data&&prev.data.endpoint===d.endpoint)});
   if(d.action==="unsubscribe"){if(prev.data){const r=await devices().delete().eq("id",d.id).eq("token_hash",digest);if(r.error)throw Error("delete");}return reply({subscribed:false});}
   if(!validEndpoint(d.endpoint)||typeof d.p256dh!=="string"||!/^[A-Za-z0-9_-]{87}$/.test(d.p256dh)||typeof d.auth!=="string"||!/^[A-Za-z0-9_-]{22}$/.test(d.auth)||!["ru","az","en"].includes(d.lang))return reply({error:"subscription"},400);
   if(!prev.data){const count=await devices().select("id",{count:"exact",head:true});if(count.error)throw Error("count");if((count.count??100)>=100)return reply({error:"capacity"},429);}
   const value={id:d.id,token_hash:digest,endpoint:d.endpoint,p256dh:d.p256dh,client_auth:d.auth,lang:d.lang,updated_at:new Date().toISOString()};
   const saved=prev.data?await devices().update(value).eq("id",d.id).eq("token_hash",digest):await devices().insert(value);
   if(saved.error)return reply({error:"subscription"},409);
   return reply({subscribed:true});
  }
  if(!["preview","send"].includes(d.action))return reply({error:"action"},400);
  const who=await owner(req);if(!who)return reply({error:"owner"},403);
  const target=d.target==="all"?"all":typeof d.target==="string"&&uuid.test(d.target)?d.target:null;
  if(!target)return reply({error:"target"},400);
  const query=devices().select("id,endpoint,p256dh,client_auth").limit(101);
  const selected=await (target==="all"?query:query.eq("id",target));
  if(selected.error)throw Error("devices");
  const rows=selected.data??[];
  if(d.action==="preview")return reply({count:rows.length});
  if(!uuid.test(d.nonce||"")||!Number.isInteger(d.count)||d.count!==rows.length||rows.length<1||rows.length>100||typeof d.body!=="string"||!d.body.trim()||d.body.length>240)return reply({error:"confirmation"},409);
  const recent=await requests().select("id",{count:"exact",head:true}).eq("owner_id",who).gte("created_at",new Date(Date.now()-60000).toISOString());
  if(recent.error)throw Error("rate");
  if((recent.count??3)>=3)return reply({error:"rate"},429);
  const pair=await keys();
  const claim=await requests().insert({id:d.nonce,owner_id:who});if(claim.error)return reply({error:"duplicate"},409);
  const counts={accepted:0,failed:0,expired:0};
  for(let i=0;i<rows.length;i+=10)await Promise.all(rows.slice(i,i+10).map(async row=>{
   try{
    if(!validEndpoint(row.endpoint))throw Error("endpoint");
    await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.client_auth}},JSON.stringify({type:"rebirth",id:d.nonce,body:d.body.trim()}),{vapidDetails:{subject:origin+"/restart-2-pilot/app/",publicKey:pair.public_key,privateKey:pair.private_key},TTL:3600,urgency:"normal",timeout:6000,topic:d.nonce.replaceAll("-","")});
    counts.accepted++;
   }catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410){counts.expired++;await devices().delete().eq("id",row.id).eq("endpoint",row.endpoint);}else counts.failed++;}
  }));
  await requests().update(counts).eq("id",d.nonce);
  return reply(counts);
 }catch{return reply({error:"unavailable"},503);}
});