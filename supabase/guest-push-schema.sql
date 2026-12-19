create table public.restart_rebirth_push_devices (
 id uuid primary key,
 token_hash text not null check (token_hash ~ '^[a-f0-9]{64}$'),
 endpoint text not null unique check (length(endpoint) between 20 and 2048),
 p256dh text not null check (length(p256dh) = 87),
 client_auth text not null check (length(client_auth) = 22),
 lang text not null check (lang in ('ru','az','en')),
 updated_at timestamptz not null default now()
);
alter table public.restart_rebirth_push_devices enable row level security;
revoke all on public.restart_rebirth_push_devices from public, anon, authenticated;
grant select, insert, update, delete on public.restart_rebirth_push_devices to service_role;
create table public.restart_rebirth_push_requests (
 id uuid primary key,
 created_at timestamptz not null default now(),
 owner_id uuid not null,
 accepted integer,
 failed integer,
 expired integer
);
alter table public.restart_rebirth_push_requests enable row level security;
revoke all on public.restart_rebirth_push_requests from public, anon, authenticated;
grant select, insert, update on public.restart_rebirth_push_requests to service_role;