import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import webpush from "npm:web-push@3.6.7";

const project = Deno.env.get("SUPABASE_URL")!;
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const browserKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const admin = createClient(project, serviceKey, { auth: { persistSession: false } });
const origins = new Set([
  "https://restart-retreat-founder-staging.brawnymarch5.chatgpt.site",
  "https://gulmaliyevelxan97-ai.github.io",
]);
const headersFor = (request: Request) => {
  const headers = new Headers({
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  const origin = request.headers.get("origin");
  if (origin && origins.has(origin)) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "authorization,apikey,x-client-info,content-type");
  }
  return headers;
};

const notificationText: Record<string, string> = {
  ru: "Откройте RESTART, чтобы посмотреть уведомление.",
  az: "Bildirişə baxmaq üçün RESTART-ı açın.",
  en: "Open RESTART to view the notification.",
};
const pushHosts = new Set([
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  "push.services.mozilla.com",
  "push.apple.com",
]);
function validEndpoint(input: string) {
  const url = new URL(input);
  return url.protocol === "https:" && !url.username && !url.password && !url.port &&
    !url.hash && (pushHosts.has(url.hostname) || url.hostname.endsWith(".push.apple.com"));
}

async function rpc(client: typeof admin, name: string, parameters?: Record<string, unknown>) {
  const result = await client.rpc(name, parameters);
  if (result.error) throw new Error(name);
  return result.data;
}

async function authorize(request: Request) {
  const supplied = request.headers.get("x-restart-worker");
  if (supplied) {
    const valid = /^[a-f0-9]{64}$/.test(supplied) &&
      await rpc(admin, "restart_push_worker_authorized", { p_token: supplied }) === true;
    return valid ? { selfOnly: true, owner: null } : null;
  }
  const match = /^Bearer ([\w.-]+)$/.exec(request.headers.get("authorization") ?? "");
  if (!match) return null;
  const user = createClient(project, browserKey, {
    global: { headers: { Authorization: `Bearer ${match[1]}` } },
    auth: { persistSession: false },
  });
  const verified = await user.auth.getUser(match[1]);
  if (verified.error || await rpc(user, "restart_push_owner") !== true) return null;
  return { selfOnly: false, owner: verified.data.user.id };
}

async function keys() {
  const current = await rpc(admin, "restart_push_keys_internal");
  if (current.length) return current[0];
  const pair = webpush.generateVAPIDKeys();
  await rpc(admin, "restart_push_setup", { p_public: pair.publicKey, p_private: pair.privateKey });
  return (await rpc(admin, "restart_push_keys_internal"))[0];
}

type Delivery = { job_id: string; device_id: string; attempt: number; endpoint: string;
  p256dh: string; client_auth: string; lang: string };

async function send(delivery: Delivery, pair: { public_key: string; private_key: string }) {
  let outcome = "failed";
  try {
    if (validEndpoint(delivery.endpoint)) {
      const result = await webpush.sendNotification(
        { endpoint: delivery.endpoint, keys: { p256dh: delivery.p256dh, auth: delivery.client_auth } },
        JSON.stringify({
          title: "RESTART RETREAT",
          body: notificationText[delivery.lang] ?? notificationText.ru,
          notice: delivery.job_id,
        }),
        {
          vapidDetails: { subject: "https://gulmaliyevelxan97-ai.github.io/restart-2-pilot/participants/",
            publicKey: pair.public_key, privateKey: pair.private_key },
          TTL: 300, urgency: "normal", topic: delivery.job_id.replaceAll("-", ""), timeout: 8000,
        },
      );
      if (result.statusCode >= 200 && result.statusCode < 300) outcome = "accepted";
    }
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) outcome = "expired";
    else if (status === 429 || (status !== undefined && status >= 500)) outcome = "retry";
  }
  await rpc(admin, "restart_push_finish", {
    p_job: delivery.job_id, p_device: delivery.device_id, p_attempt: delivery.attempt, p_outcome: outcome,
  });
}

Deno.serve(async (request) => {
  const headers = headersFor(request);
  const response = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return response({ error: "Method not allowed" }, 405);
  try {
    const authority = await authorize(request);
    if (!authority) return response({ error: "Access denied" }, 403);
    const pair = await keys();
    const input = authority.selfOnly ? null : await request.json();
    if (input?.action === "setup") return response({ ready: Boolean(pair) });
    const job = input?.job;
    if (!authority.selfOnly && (typeof job !== "string" || !/^[0-9a-f-]{36}$/i.test(job))) {
      return response({ error: "Pass a confirmed job ID" }, 400);
    }
    const deliveries: Delivery[] = await rpc(admin, "restart_push_claim_scoped", {
      p_job: authority.selfOnly ? null : job, p_owner: authority.owner, p_self_only: authority.selfOnly,
    });
    await Promise.all(deliveries.map(delivery => send(delivery, pair)));
    return response({ processed: deliveries.length });
  } catch {
    return response({ error: "Dispatcher temporarily unavailable" }, 503);
  }
});
