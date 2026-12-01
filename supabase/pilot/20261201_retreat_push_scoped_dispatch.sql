begin;

create function public.restart_push_claim_scoped(p_job uuid,p_owner uuid,p_self_only boolean)
returns table(job_id uuid,device_id uuid,attempt integer,endpoint text,p256dh text,client_auth text,lang text)
language plpgsql security definer set search_path='' as $$
begin
 update restart_private.push_deliveries d set status='cancelled'
 from restart_private.push_jobs j,restart_private.push_devices s
 where d.job_id=j.id and d.device_id=s.id and d.status in ('queued','sending')
 and ((p_self_only and j.audience='self') or (j.id=p_job and j.owner_id=p_owner)) and (
 j.cancelled or j.due_at<now()-interval '30 minutes' or not s.enabled or not j.category=any(s.categories)
 or (j.audience='cohort' and not exists (select 1 from public.restart_retreat_members m where m.cohort_id=j.cohort_id and m.user_id=d.recipient_id and m.role='participant'))
 or (j.audience in ('all','selected') and not exists (select 1 from public.restart_retreat_members m where m.user_id=d.recipient_id and m.role='participant'))
 );
 return query
 with pick as (
  select d.job_id,d.device_id from restart_private.push_deliveries d join restart_private.push_jobs j on j.id=d.job_id
  where d.next_attempt<=now() and d.status in ('queued','sending') and d.attempt<4 and not j.cancelled
  and ((p_self_only and j.audience='self') or (j.id=p_job and j.owner_id=p_owner))
  order by d.next_attempt limit 25 for update of d skip locked
 ), claimed as (
  update restart_private.push_deliveries d set status='sending',attempt=d.attempt+1,next_attempt=now()+interval '5 minutes'
  from pick p where d.job_id=p.job_id and d.device_id=p.device_id
  returning d.job_id,d.device_id,d.attempt
 )
 select c.job_id,c.device_id,c.attempt,s.endpoint,s.p256dh,s.client_auth,s.lang from claimed c
 join restart_private.push_devices s on s.id=c.device_id;
 update restart_private.push_deliveries d set status='failed'
  from restart_private.push_jobs j where j.id=d.job_id and d.status='sending' and d.attempt>=4 and d.next_attempt<=now()
  and ((p_self_only and j.audience='self') or (j.id=p_job and j.owner_id=p_owner));
end $$;

revoke all on function public.restart_push_claim_scoped(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.restart_push_claim_scoped(uuid,uuid,boolean) to service_role;
revoke execute on function public.restart_push_claim() from service_role;
commit;
